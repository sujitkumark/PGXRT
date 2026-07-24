import uuid
from datetime import datetime
from typing import List

from pydantic import BaseModel


class JobSummary(BaseModel):
    id: str
    status: str
    vcf_filename: str
    submitted_at: datetime

    model_config = {"from_attributes": True}


class PatientResponse(BaseModel):
    id: uuid.UUID
    patient_id: str
    first_name: str
    last_name: str
    age: str
    gender: str
    created_at: datetime
    jobs: List[JobSummary] = []

    model_config = {"from_attributes": True}
