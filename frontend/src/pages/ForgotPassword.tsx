import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function ForgotPassword() {
  const [username,   setUsername]   = useState('')
  const [loading,    setLoading]    = useState(false)
  const [resetToken, setResetToken] = useState<string | null>(null)
  const [message,    setMessage]    = useState('')
  const [error,      setError]      = useState('')
  const [copied,     setCopied]     = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return
    setError('')
    setLoading(true)

    try {
      const res  = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Request failed.')
      setMessage(data.message)
      setResetToken(data.reset_token ?? null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed.')
    } finally {
      setLoading(false)
    }
  }

  const copyToken = () => {
    if (resetToken) {
      navigator.clipboard.writeText(resetToken)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
            <span className="pill">PGXRT</span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.03em' }}>
            Reset <span style={{ color: 'var(--accent)' }}>Password</span>
          </h1>
          <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.78rem', marginTop: '0.5rem' }}>
            Enter your username or email to generate a reset token.
          </p>
        </div>

        {resetToken ? (
          /* ── Token revealed ── */
          <div className="card">
            <div style={{ marginBottom: '1rem', fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)' }}>
              {message}
            </div>

            <div className="token-box">
              <span className="token-value">{resetToken}</span>
              <button className="copy-btn" onClick={copyToken}>
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            </div>

            <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.68rem', color: 'var(--muted)', marginTop: '0.75rem', lineHeight: 1.6 }}>
              This token expires in 1 hour. Paste it on the reset password page.
            </div>

            <Link
              to="/reset-password"
              style={{
                display: 'block', marginTop: '1.25rem', textAlign: 'center',
                background: 'var(--accent)', color: '#000', borderRadius: '6px',
                padding: '0.75rem', fontWeight: 700, fontSize: '0.9rem',
                textDecoration: 'none', fontFamily: 'var(--font-d)',
              }}
            >
              Go to Reset Password →
            </Link>
          </div>
        ) : (
          /* ── Request form ── */
          <div className="card">
            <form onSubmit={handleSubmit}>
              <div className="field" style={{ marginBottom: '1.25rem' }}>
                <label>Username or Email</label>
                <input
                  type="text"
                  placeholder="Enter your username or email"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  autoFocus
                />
              </div>

              {error && <div className="error-box visible" style={{ marginBottom: '1rem' }}>{error}</div>}

              <button
                type="submit"
                className="submit-btn"
                disabled={loading || !username.trim()}
                style={{ marginTop: 0 }}
              >
                {loading ? 'Generating token…' : 'Generate Reset Token'}
              </button>
            </form>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
          <Link
            to="/login"
            style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)', textDecoration: 'none' }}
            onMouseOver={e => ((e.target as HTMLAnchorElement).style.color = 'var(--accent)')}
            onMouseOut={e =>  ((e.target as HTMLAnchorElement).style.color = 'var(--muted)')}
          >
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}
