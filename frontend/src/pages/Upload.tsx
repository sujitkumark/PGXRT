import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { submitJob, fetchJob } from '../api/client'
import UserMenu from '../components/UserMenu'

export default function Upload() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [patientId, setPatientId] = useState(searchParams.get('patient_id') ?? '')
  const [firstName, setFirstName] = useState('')
  const [lastName,  setLastName]  = useState('')
  const [age,       setAge]       = useState('')
  const [gender,    setGender]    = useState('')

  const [file,     setFile]     = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)

  const [submitting,     setSubmitting]     = useState(false)
  const [progress,       setProgress]       = useState(0)
  const [progressLabel,  setProgressLabel]  = useState('')
  const [statusMsg,      setStatusMsg]      = useState('')
  const [error,          setError]          = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const pollRef      = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current) }, [])

  const canSubmit = !!file && !!patientId.trim() && !submitting

  const handleFile = (f: File) => {
    if (!f.name.toLowerCase().endsWith('.vcf')) {
      setError('Please select a .vcf file.')
      return
    }
    setFile(f)
    setError('')
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleSubmit = async () => {
    if (!file || !patientId.trim()) return

    setSubmitting(true)
    setError('')
    setProgress(10)
    setProgressLabel('Uploading…')
    setStatusMsg('Sending to server…')

    const fd = new FormData()
    fd.append('vcf',        file)
    fd.append('patient_id', patientId.trim())
    fd.append('first_name', firstName)
    fd.append('last_name',  lastName)
    fd.append('age',        age)
    fd.append('gender',     gender)

    let jobId: string
    try {
      const result = await submitJob(fd)
      jobId = result.job_id
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submit failed.')
      setSubmitting(false)
      setProgress(0)
      return
    }

    setProgress(35)
    setProgressLabel('Running analysis…')
    setStatusMsg('Analysis running — this may take a minute…')

    pollRef.current = setInterval(async () => {
      try {
        const job = await fetchJob(jobId)
        if (job.status === 'running') {
          setProgress(65)
          setProgressLabel('Processing variants…')
          setStatusMsg('Annotating pharmacogenomic variants…')
        } else if (job.status === 'done') {
          clearInterval(pollRef.current!)
          setProgress(100)
          setProgressLabel('Complete!')
          setStatusMsg('Redirecting to results…')
          setTimeout(() => navigate(`/result/${jobId}`), 600)
        } else if (job.status === 'error') {
          clearInterval(pollRef.current!)
          setError(`Analysis failed: ${job.error ?? 'Unknown error.'}`)
          setSubmitting(false)
          setProgress(0)
        }
      } catch {
        clearInterval(pollRef.current!)
        setError('Lost connection to server.')
        setSubmitting(false)
      }
    }, 2000)
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">New Analysis</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/" className="back-link">← Dashboard</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="container" style={{ paddingTop: '3rem' }}>
        <div className="page-header">
          <h1>New <span className="accent">Analysis</span></h1>
          <p>Patient ID is required. All other fields are optional.</p>
        </div>

        {/* Patient Info */}
        <div className="card">
          <div className="card-title">Patient Information</div>

          <div className="field-row single">
            <div className="field">
              <label>Patient ID <span className="req">*</span></label>
              <input
                type="text"
                placeholder="e.g. PT-001, MRN-12345"
                value={patientId}
                onChange={e => setPatientId(e.target.value)}
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label>First Name</label>
              <input type="text" placeholder="Optional" value={firstName} onChange={e => setFirstName(e.target.value)} />
            </div>
            <div className="field">
              <label>Last Name</label>
              <input type="text" placeholder="Optional" value={lastName}  onChange={e => setLastName(e.target.value)} />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label>Age</label>
              <input type="number" placeholder="Optional" min="0" max="150" value={age} onChange={e => setAge(e.target.value)} />
            </div>
            <div className="field">
              <label>Gender</label>
              <select value={gender} onChange={e => setGender(e.target.value)}>
                <option value="">— Optional —</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>
        </div>

        {/* VCF Upload */}
        <div className="card">
          <div className="card-title">VCF File</div>

          <div
            className={`drop-zone ${dragging ? 'dragover' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".vcf"
              style={{ display: 'none' }}
              onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]) }}
            />
            <div className="drop-icon">↑</div>
            <div className="drop-text">Drop your VCF file here</div>
            <div className="drop-sub">or click to browse — .vcf only</div>
          </div>

          {file && (
            <div className="file-selected visible">
              <div className="file-info">
                <div className="file-name">{file.name}</div>
                <div className="file-size">{(file.size / 1024).toFixed(1)} KB</div>
              </div>
              <button className="remove-btn" onClick={e => { e.stopPropagation(); setFile(null) }}>✕</button>
            </div>
          )}

          {error && <div className="error-box visible">{error}</div>}

          {submitting && (
            <div className="progress-section visible">
              <div className="progress-label">
                <span>{progressLabel}</span>
                <span>{progress}%</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${progress}%` }} />
              </div>
              <div className="status-msg">{statusMsg}</div>
            </div>
          )}

          <button className="submit-btn" disabled={!canSubmit} onClick={handleSubmit}>
            Run Analysis
          </button>
        </div>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontFamily: 'var(--font-m)', fontSize: '0.68rem', color: 'var(--muted)' }}>
          Files are processed server-side and not stored permanently.
        </div>
      </div>
    </div>
  )
}
