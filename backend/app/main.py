from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse

from .database import Base, SessionLocal, engine, wait_for_db
from .routers import auth, admin, files, genes, jobs, patients, phenotypes


def _seed_users() -> None:
    from .models.user import User
    from .auth import hash_password

    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            db.add_all([
                User(
                    username="admin",
                    email="admin@pgxrt.local",
                    hashed_password=hash_password("Admin@PGXRT1"),
                    is_active=True,
                    is_admin=True,
                ),
                User(
                    username="demo",
                    email="demo@pgxrt.local",
                    hashed_password=hash_password("Demo@PGXRT1"),
                    is_active=True,
                    is_admin=False,
                ),
            ])
            db.commit()
    finally:
        db.close()


def _migrate_default_passwords() -> None:
    """
    One-time migration: if default accounts still carry the old PharmCAT
    passwords, replace them with the new PGXRT equivalents.
    Accounts where the user already changed their password are left alone.
    """
    from .models.user import User
    from .auth import hash_password, verify_password

    db = SessionLocal()
    try:
        updates = [
            ("admin", "Admin@PharmCAT1", "Admin@PGXRT1"),
            ("demo",  "Demo@PharmCAT1",  "Demo@PGXRT1"),
        ]
        for username, old_pw, new_pw in updates:
            user = db.query(User).filter(User.username == username).first()
            if user and verify_password(old_pw, user.hashed_password):
                user.hashed_password = hash_password(new_pw)
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    wait_for_db()
    Base.metadata.create_all(bind=engine)
    _seed_users()
    _migrate_default_passwords()
    yield


app = FastAPI(
    title="PGXRT API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url=None,          # served manually below with a pinned JS version
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(patients.router)
app.include_router(jobs.router)
app.include_router(files.router)
app.include_router(genes.router)
app.include_router(phenotypes.router)


@app.get("/api/redoc", include_in_schema=False)
def redoc():
    html = """<!DOCTYPE html>
<html>
  <head>
    <title>PGXRT API - ReDoc</title>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>body { margin: 0; padding: 0; }</style>
  </head>
  <body>
    <redoc spec-url="/api/openapi.json"></redoc>
    <script src="https://cdn.jsdelivr.net/npm/redoc@2.1.3/bundles/redoc.standalone.js"></script>
  </body>
</html>"""
    return HTMLResponse(content=html)


@app.get("/api/health")
def health():
    return {"status": "ok"}
