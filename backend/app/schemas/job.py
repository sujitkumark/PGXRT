from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class OutputFile(BaseModel):
    name: str
    size_kb: float
    type: str


class JobResponse(BaseModel):
    id: str
    status: str
    vcf_filename: str
    submitted_at: datetime
    completed_at: Optional[datetime] = None
    log: str = ""
    error: Optional[str] = None
    output_files: List[OutputFile] = []
    patient_id: Optional[str] = None
