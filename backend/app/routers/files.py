import os
import uuid as uuid_module
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from ..auth import SECRET_KEY, ALGORITHM
from ..database import get_db
from ..models.user import User
from ..pharmcat import output_dir

router = APIRouter(prefix="/api/jobs", tags=["files"])


def _get_file_user(
    request: Request,
    token: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> User:
    """Accept JWT from Authorization header or ?token= query param."""
    raw = token
    if not raw:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            raw = auth[7:]
    if not raw:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    try:
        payload = jwt.decode(raw, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: Optional[str] = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload.")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token.")
    user = db.query(User).filter(User.id == uuid_module.UUID(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    return user


def _resolve(job_id: str, filename: str) -> str:
    if ".." in filename or "/" in filename:
        raise HTTPException(status_code=400, detail="Invalid filename.")
    path = os.path.join(output_dir(job_id), filename)
    if not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="File not found.")
    return path


@router.get("/{job_id}/files/{filename}")
def download_file(job_id: str, filename: str, _: User = Depends(_get_file_user)):
    return FileResponse(_resolve(job_id, filename), filename=filename)


@router.get("/{job_id}/preview/{filename}")
def preview_file(job_id: str, filename: str, _: User = Depends(_get_file_user)):
    return FileResponse(_resolve(job_id, filename))
