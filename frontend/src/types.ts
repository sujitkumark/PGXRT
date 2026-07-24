export type JobStatus = 'queued' | 'running' | 'done' | 'error'
export type FileType = 'html' | 'json' | 'vcf' | 'other'

export interface OutputFile {
  name: string
  size_kb: number
  type: FileType
}

export interface JobSummary {
  id: string
  status: JobStatus
  vcf_filename: string
  submitted_at: string
}

export interface Job extends JobSummary {
  completed_at?: string
  log: string
  error?: string
  output_files: OutputFile[]
  patient_id?: string
}

export interface Patient {
  id: string
  patient_id: string
  first_name: string
  last_name: string
  age: string
  gender: string
  created_at: string
  jobs: JobSummary[]
}
