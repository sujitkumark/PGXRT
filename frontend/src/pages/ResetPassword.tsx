import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export default function ResetPassword() {
  const navigate = useNavigate()

  const [token,    setToken]    = useState('')
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [loading,  setLoading]  = useState(false)
  const [success,  setSuccess]  = useState(false)
  const [error,    setError]    = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token.trim() || !password) return
    if (password !== confirm) { setError('Passwords do not match.'); return }
    if (password.length < 8)  { setError('Password must be at least 8 characters.'); return }

    setError('')
    setLoading(true)
    try {
      const res  = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim(), new_password: password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Reset failed.')
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2500)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Reset failed.')
    } finally {
      setLoading(false)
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
            New <span style={{ color: 'var(--accent)' }}>Password</span>
          </h1>
          <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.78rem', marginTop: '0.5rem' }}>
            Paste your reset token and choose a new password.
          </p>
        </div>

        <div className="card">
          {success ? (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>✓</div>
              <div style={{ color: 'var(--accent)', fontFamily: 'var(--font-m)', fontSize: '0.85rem' }}>
                Password reset successfully!
              </div>
              <div style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.72rem', marginTop: '0.5rem' }}>
                Redirecting to Sign In…
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label>Reset Token</label>
                <input
                  type="text"
                  placeholder="Paste the token from the previous step"
                  value={token}
                  onChange={e => setToken(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="field" style={{ marginBottom: '1rem' }}>
                <label>New Password</label>
                <input
                  type="password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>

              <div className="field" style={{ marginBottom: '1.25rem' }}>
                <label>Confirm Password</label>
                <input
                  type="password"
                  placeholder="Repeat new password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                />
              </div>

              {error && <div className="error-box visible" style={{ marginBottom: '1rem' }}>{error}</div>}

              <button
                type="submit"
                className="submit-btn"
                disabled={loading || !token.trim() || !password || !confirm}
                style={{ marginTop: 0 }}
              >
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
            </form>
          )}
        </div>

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
