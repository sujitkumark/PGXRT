import os
import uuid
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models.job import Job
from ..models.patient import Patient
from ..models.user import User
from ..pharmcat import job_dir, run_pharmcat_bg, scan_output_files
from ..schemas.job import JobResponse

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


@router.post("/submit")
async def submit(
    background_tasks: BackgroundTasks,
    vcf: UploadFile = File(...),
    patient_id: str = Form(...),
    first_name: str = Form(""),
    last_name: str = Form(""),
    age: str = Form(""),
    gender: str = Form(""),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if not vcf.filename or not vcf.filename.lower().endswith(".vcf"):
        raise HTTPException(status_code=400, detail="Only .vcf files are accepted.")
    pid = patient_id.strip()
    if not pid:
        raise HTTPException(status_code=400, detail="Patient ID is required.")

    patient = db.query(Patient).filter(Patient.patient_id == pid).first()
    if not patient:
        patient = Patient(
            patient_id=pid,
            first_name=first_name,
            last_name=last_name,
            age=age,
            gender=gender,
        )
        db.add(patient)
    else:
        if first_name:
            patient.first_name = first_name
        if last_name:
            patient.last_name = last_name
        if age:
            patient.age = age
        if gender:
            patient.gender = gender
        patient.updated_at = datetime.utcnow()
    db.flush()

    job_id = uuid.uuid4().hex
    jdir = job_dir(job_id)
    os.makedirs(jdir, exist_ok=True)

    vcf_path = os.path.join(jdir, "input.vcf")
    content = await vcf.read()
    with open(vcf_path, "wb") as f:
        f.write(content)

    job = Job(
        id=job_id,
        patient_db_id=patient.id,
        vcf_filename=vcf.filename or "input.vcf",
    )
    db.add(job)
    db.commit()

    background_tasks.add_task(run_pharmcat_bg, job_id, vcf_path)
    return {"job_id": job_id}


@router.get("/{job_id}", response_model=JobResponse)
def get_job(job_id: str, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    return JobResponse(
        id=job.id,
        status=job.status,
        vcf_filename=job.vcf_filename,
        submitted_at=job.submitted_at,
        completed_at=job.completed_at,
        log=job.log or "",
        error=job.error,
        patient_id=job.patient.patient_id if job.patient else None,
        output_files=scan_output_files(job_id) if job.status in ("done", "error") else [],
    )
