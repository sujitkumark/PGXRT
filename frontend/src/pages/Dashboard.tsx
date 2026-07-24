import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { fetchPatients } from '../api/client'
import UserMenu from '../components/UserMenu'
import type { Patient, JobSummary } from '../types'

function StatusDot({ status }: { status: string }) {
  const color = {
    done: 'var(--accent)',
    running: 'var(--amber)',
    queued: 'var(--indigo)',
    error: 'var(--red)',
  }[status] ?? 'var(--muted)'

  return (
    <span
      className={`status-dot ${status === 'running' ? 'pulse' : ''}`}
      style={{ background: color }}
    />
  )
}

function JobRow({ job }: { job: JobSummary }) {
  return (
    <div className="job-row">
      <StatusDot status={job.status} />
      <span className="job-id-text" title={job.id}>{job.id.slice(0, 8)}…</span>
      <span className="job-vcf" title={job.vcf_filename}>{job.vcf_filename || '—'}</span>
      <span className={`status-badge sb-${job.status}`}>{job.status}</span>
      {job.status === 'done' && (
        <Link className="view-link" to={`/result/${job.id}`}>View</Link>
      )}
    </div>
  )
}

function PatientCard({ patient }: { patient: Patient }) {
  const hasDone = patient.jobs.some(j => j.status === 'done')
  const fullName = [patient.first_name, patient.last_name].filter(Boolean).join(' ')

  return (
    <div className={`patient-card ${hasDone ? 'analyzed' : 'pending-card'}`}>
      <div className="card-head">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <span className="patient-id-badge">{patient.patient_id}</span>
          </div>
          <div className={`patient-name ${!fullName ? 'anon' : ''}`}>
            {fullName || 'No name provided'}
          </div>
        </div>
        <Link className="add-job-link" to={`/upload?patient_id=${encodeURIComponent(patient.patient_id)}`}>
          + Add Job
        </Link>
      </div>

      <div className="meta-row">
        <span className={`meta-chip ${!patient.age ? 'empty' : ''}`}>
          {patient.age ? `${patient.age} yrs` : 'Age N/A'}
        </span>
        <span className={`meta-chip ${!patient.gender ? 'empty' : ''}`}>
          {patient.gender || 'Gender N/A'}
        </span>
        <span className="meta-chip" style={{ marginLeft: 'auto', color: 'var(--muted)' }}>
          {patient.jobs.length} job{patient.jobs.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="jobs-list">
        <div className="jobs-label">VCF Jobs</div>
        {patient.jobs.length > 0
          ? patient.jobs.map(j => <JobRow key={j.id} job={j} />)
          : <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)', padding: '0.25rem 0' }}>No jobs yet.</div>
        }
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data: patients = [], isLoading, isError } = useQuery({
    queryKey: ['patients'],
    queryFn: fetchPatients,
    refetchInterval: (query) => {
      const data = query.state.data
      if (!data) return false
      const hasPending = data.some(p =>
        p.jobs.some(j => j.status === 'queued' || j.status === 'running')
      )
      return hasPending ? 5000 : false
    },
  })

  const analyzed  = patients.filter(p => p.jobs.some(j => j.status === 'done'))
  const pending   = patients.filter(p => !p.jobs.some(j => j.status === 'done'))
  const totalJobs = patients.reduce((s, p) => s + p.jobs.length, 0)

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">Patient Dashboard</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/phenotypes" className="back-link" style={{ fontSize: '0.78rem' }}>Phenotypes</Link>
          <Link to="/genes" className="back-link" style={{ fontSize: '0.78rem' }}>Gene Definitions</Link>
          <Link to="/upload" className="new-btn">+ New Analysis</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="page">
        {isLoading && <div className="loading-center">Loading patients…</div>}
        {isError  && <div className="error-banner">Failed to load patients. Is the backend running?</div>}

        <div className="stats">
          <div className="stat-card">
            <div className="stat-value">{patients.length}</div>
            <div className="stat-label">Total Patients</div>
          </div>
          <div className="stat-card teal">
            <div className="stat-value">{analyzed.length}</div>
            <div className="stat-label">Already Analyzed</div>
          </div>
          <div className="stat-card amber">
            <div className="stat-value">{pending.length}</div>
            <div className="stat-label">Pending Analysis</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{totalJobs}</div>
            <div className="stat-label">Total Jobs</div>
          </div>
        </div>

        <div className="section">
          <div className="section-header">
            <span className="section-dot dot-teal" />
            <span className="section-title">Already Analyzed</span>
            <span className="section-count">{analyzed.length} patient{analyzed.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="patient-grid">
            {analyzed.length > 0
              ? analyzed.map(p => <PatientCard key={p.id} patient={p} />)
              : (
                <div className="empty-state">
                  <p>No analyzed patients yet. <Link to="/upload">Run your first analysis →</Link></p>
                </div>
              )
            }
          </div>
        </div>

        <div className="section">
          <div className="section-header">
            <span className="section-dot dot-amber" />
            <span className="section-title">Pending / In Progress</span>
            <span className="section-count">{pending.length} patient{pending.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="patient-grid">
            {pending.length > 0
              ? pending.map(p => <PatientCard key={p.id} patient={p} />)
              : (
                <div className="empty-state">
                  <p>No pending jobs. All analyses are complete.</p>
                </div>
              )
            }
          </div>
        </div>
      </div>
    </div>
  )
}
