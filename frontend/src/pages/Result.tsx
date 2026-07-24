import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { fetchJob } from '../api/client'
import UserMenu from '../components/UserMenu'
import type { OutputFile } from '../types'

function getToken() { return localStorage.getItem('pharmcat_token') ?? '' }
function fileUrl(jobId: string, type: 'files' | 'preview', name: string) {
  return `/api/jobs/${jobId}/${type}/${encodeURIComponent(name)}?token=${getToken()}`
}

export default function Result() {
  const { jobId } = useParams<{ jobId: string }>()
  const [selected,    setSelected]    = useState<OutputFile | null>(null)
  const [textContent, setTextContent] = useState('')
  const [showLog,     setShowLog]     = useState(false)

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn:  () => fetchJob(jobId!),
    enabled:  !!jobId,
    refetchInterval: (query) => {
      const s = query.state.data?.status
      return s === 'queued' || s === 'running' ? 2000 : false
    },
  })

  // Auto-select first HTML file once output arrives
  useEffect(() => {
    if (job?.output_files?.length && !selected) {
      const first = job.output_files.find(f => f.type === 'html') ?? job.output_files[0]
      selectFile(first)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.output_files])

  const selectFile = async (f: OutputFile) => {
    setSelected(f)
    if (f.type !== 'html') {
      try {
        const res  = await fetch(fileUrl(jobId!, 'preview', f.name))
        const text = await res.text()
        setTextContent(f.type === 'json' ? prettify(text) : text)
      } catch {
        setTextContent('Failed to load file.')
      }
    }
  }

  if (isLoading) {
    return (
      <Scaffold>
        <div className="loading-center">Loading…</div>
      </Scaffold>
    )
  }

  if (!job) return null

  if (job.status === 'queued' || job.status === 'running') {
    return (
      <Scaffold subtitle="Analysis Running">
        <div className="loading-center">
          <div style={{ color: 'var(--accent)' }}>⟳ Analysis in progress — auto-refreshing…</div>
          <div>Status: {job.status}</div>
        </div>
      </Scaffold>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', position: 'relative' }}>
      {/* Topbar */}
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">Analysis Results</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {job.patient_id && (
            <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
              Patient: <span style={{ color: 'var(--text)' }}>{job.patient_id}</span>
            </span>
          )}
          <span className="result-badge">Analysis complete</span>
          <Link to="/" className="new-analysis-btn">← Dashboard</Link>
          <UserMenu />
        </div>
      </nav>

      {job.error && (
        <div className="error-banner">
          <strong>Analysis error:</strong> {job.error}
        </div>
      )}

      {/* Two-pane layout */}
      <div className="result-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          {/* Structured views */}
          {job.output_files.some(f => f.name.endsWith('.phenotype.json')) && (
            <div style={{ marginBottom: '0.75rem' }}>
              <div className="sidebar-section-label">Structured Views</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', padding: '0 0.5rem' }}>
                <Link
                  to={`/result/${jobId}/phenotype`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    fontFamily: 'var(--font-m)', fontSize: '0.73rem', fontWeight: 600,
                    color: 'var(--accent)', background: 'rgba(0,212,170,0.08)',
                    border: '1px solid rgba(0,212,170,0.2)', borderRadius: '5px',
                    padding: '0.45rem 0.75rem', textDecoration: 'none',
                    transition: 'background 0.15s',
                  }}
                >
                  <span>◈</span> Phenotype Results
                </Link>
                <Link
                  to={`/result/${jobId}/match`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    fontFamily: 'var(--font-m)', fontSize: '0.73rem', fontWeight: 600,
                    color: 'var(--indigo)', background: 'rgba(129,140,248,0.08)',
                    border: '1px solid rgba(129,140,248,0.2)', borderRadius: '5px',
                    padding: '0.45rem 0.75rem', textDecoration: 'none',
                    transition: 'background 0.15s',
                  }}
                >
                  <span>⛭</span> Allele Matching
                </Link>
              </div>
            </div>
          )}
          <div className="sidebar-section-label">Output Files</div>
          <ul className="file-list">
            {job.output_files.length > 0
              ? job.output_files.map(f => (
                  <li
                    key={f.name}
                    className={`file-item ${selected?.name === f.name ? 'active' : ''}`}
                    onClick={() => selectFile(f)}
                  >
                    <span className={`file-type-badge badge-${f.type}`}>{f.type}</span>
                    <span className="file-item-name" title={f.name}>{f.name}</span>
                    <span className="file-item-size">{f.size_kb}k</span>
                    <a
                      href={fileUrl(jobId!, 'files', f.name)}
                      download={f.name}
                      className="download-link"
                      title="Download"
                      onClick={e => e.stopPropagation()}
                    >↓</a>
                  </li>
                ))
              : <li style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)', padding: '0.5rem' }}>No output files found.</li>
            }
          </ul>

          {job.log && (
            <div className="log-toggle">
              <button className="log-toggle-btn" onClick={() => setShowLog(v => !v)}>
                {showLog ? '▾ Hide run log' : '▸ Show run log'}
              </button>
              {showLog && <pre className="log-content">{job.log}</pre>}
            </div>
          )}
        </aside>

        {/* Preview */}
        <section className="preview-area">
          {selected ? (
            <>
              <div className="preview-header">
                <span className="preview-filename">{selected.name}</span>
                <div className="preview-actions">
                  <a
                    href={fileUrl(jobId!, 'files', selected.name)}
                    download={selected.name}
                    className="action-btn btn-secondary"
                  >Download</a>
                  <a
                    href={fileUrl(jobId!, 'preview', selected.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn btn-primary"
                  >Open in new tab</a>
                </div>
              </div>

              {selected.type === 'html'
                ? <iframe
                    className="preview-frame"
                    src={fileUrl(jobId!, 'preview', selected.name)}
                    title={selected.name}
                  />
                : <pre className="text-preview">{textContent}</pre>
              }
            </>
          ) : (
            <div className="empty-preview">Select a file to preview</div>
          )}
        </section>
      </div>
    </div>
  )
}

function Scaffold({ children, subtitle = 'Analysis Results' }: { children: React.ReactNode; subtitle?: string }) {
  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">{subtitle}</span>
        </Link>
        <Link to="/" className="new-analysis-btn">← Dashboard</Link>
      </nav>
      {children}
    </div>
  )
}

function prettify(text: string): string {
  try { return JSON.stringify(JSON.parse(text), null, 2) }
  catch { return text }
}
