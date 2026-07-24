import os
import subprocess
from datetime import datetime
from pathlib import Path

from .config import settings


def job_dir(job_id: str) -> str:
    return os.path.join(settings.jobs_dir, job_id)


def output_dir(job_id: str) -> str:
    return os.path.join(job_dir(job_id), "output")


def scan_output_files(job_id: str) -> list:
    out = output_dir(job_id)
    if not os.path.isdir(out):
        return []
    files = []
    for f in sorted(Path(out).iterdir()):
        if not f.is_file():
            continue
        n = f.name.lower()
        if n.endswith(".html"):
            ftype = "html"
        elif n.endswith(".json"):
            ftype = "json"
        elif n.endswith(".vcf"):
            ftype = "vcf"
        else:
            ftype = "other"
        files.append({"name": f.name, "size_kb": round(f.stat().st_size / 1024, 1), "type": ftype})
    return files


def _rebrand_report(out_dir: str, job_id: str) -> None:
    html_path = os.path.join(out_dir, f"{job_id}.report.html")
    if not os.path.isfile(html_path):
        return
    with open(html_path, "r", encoding="utf-8") as f:
        content = f.read()
    content = content.replace("PharmCAT Report", "PGXRT Report")
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(content)


def run_pharmcat_bg(job_id: str, vcf_path: str) -> None:
    # Runs in a background thread — creates its own DB session
    from .database import SessionLocal
    from .models.job import Job

    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            return

        job.status = "running"
        db.commit()

        out = output_dir(job_id)
        os.makedirs(out, exist_ok=True)

        try:
            proc = subprocess.run(
                ["java", "-jar", settings.pharmcat_jar, "-vcf", vcf_path, "-o", out, "-bf", job_id],
                capture_output=True,
                text=True,
                timeout=300,
            )
            log = (proc.stdout + "\n" + proc.stderr).strip()
            if proc.returncode != 0:
                job.status = "error"
                job.error = proc.stderr or "PharmCAT exited non-zero."
                job.log = log
            else:
                _rebrand_report(out, job_id)
                job.status = "done"
                job.error = None
                job.log = log
        except subprocess.TimeoutExpired:
            job.status = "error"
            job.error = "Timed out after 5 minutes."
            job.log = ""
        except Exception as exc:
            job.status = "error"
            job.error = str(exc)
            job.log = ""

        job.completed_at = datetime.utcnow()
        db.commit()
    finally:
        db.close()
