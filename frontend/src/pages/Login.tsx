import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password) return
    setError('')
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate('/', { replace: true })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.5rem' }}>
            <span className="pill">PGXRT</span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.03em' }}>
            Sign <span style={{ color: 'var(--accent)' }}>In</span>
          </h1>
          <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.78rem', marginTop: '0.5rem' }}>
            Pharmacogenomics Reporting Tool
          </p>
        </div>

        {/* Temp credentials notice */}
        <div className="creds-notice">
          <div className="creds-notice-title">Default credentials</div>
          <div className="creds-row">
            <span className="creds-label">Admin</span>
            <span className="creds-value">admin</span>
            <span className="creds-sep">/</span>
            <span className="creds-value">Admin@PGXRT1</span>
          </div>
          <div className="creds-row">
            <span className="creds-label">Demo</span>
            <span className="creds-value">demo</span>
            <span className="creds-sep">/</span>
            <span className="creds-value">Demo@PGXRT1</span>
          </div>
        </div>

        {/* Login form */}
        <div className="card" style={{ marginTop: '1.25rem' }}>
          <form onSubmit={handleSubmit}>
            <div className="field" style={{ marginBottom: '1rem' }}>
              <label>Username</label>
              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
              />
            </div>

            <div className="field" style={{ marginBottom: '1.25rem' }}>
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            {error && <div className="error-box visible" style={{ marginBottom: '1rem' }}>{error}</div>}

            <button
              type="submit"
              className="submit-btn"
              disabled={loading || !username.trim() || !password}
              style={{ marginTop: 0 }}
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>

        <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
          <Link
            to="/forgot-password"
            style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)', textDecoration: 'none' }}
            onMouseOver={e => ((e.target as HTMLAnchorElement).style.color = 'var(--accent)')}
            onMouseOut={e =>  ((e.target as HTMLAnchorElement).style.color = 'var(--muted)')}
          >
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  )
}
