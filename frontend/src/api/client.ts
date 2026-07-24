import type { Job, Patient } from '../types'

function authHeader(): Record<string, string> {
  const token = localStorage.getItem('pharmcat_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...authHeader(), ...(init?.headers ?? {}) },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || data.error || `Request failed: ${res.status}`)
  return data as T
}

export const fetchPatients = (): Promise<Patient[]> =>
  apiFetch('/api/patients')

export const fetchJob = (jobId: string): Promise<Job> =>
  apiFetch(`/api/jobs/${jobId}`)

export async function submitJob(formData: FormData): Promise<{ job_id: string }> {
  // Don't set Content-Type — browser sets it with the correct multipart boundary.
  // Auth header is added by apiFetch via authHeader().
  return apiFetch('/api/jobs/submit', { method: 'POST', body: formData })
}
