import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTimezone, allTimezones } from '../context/TimezoneContext'
import { useTheme } from '../context/ThemeContext'

export default function UserMenu() {
  const { user, logout } = useAuth()
  const { timezone, setTimezone } = useTimezone()
  const { theme, toggleTheme } = useTheme()
  if (!user) return null

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      {user.is_admin && (
        <Link
          to="/admin"
          style={{
            fontFamily: 'var(--font-m)', fontSize: '0.7rem',
            color: 'var(--accent)', textDecoration: 'none',
            border: '1px solid rgba(0,212,170,0.3)', borderRadius: '3px',
            padding: '0.18rem 0.55rem', letterSpacing: '0.08em',
          }}
        >
          Admin
        </Link>
      )}
      <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
        {user.username}
        {user.is_admin && (
          <span style={{ color: 'var(--accent)', marginLeft: '0.3rem', fontSize: '0.62rem' }}>
            [admin]
          </span>
        )}
      </span>
      <button
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        style={{
          background: 'none', border: '1px solid var(--border)', borderRadius: '4px',
          color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.68rem',
          padding: '0.22rem 0.6rem', cursor: 'pointer', transition: 'all 0.15s',
          whiteSpace: 'nowrap',
        }}
        onMouseOver={e => { (e.currentTarget).style.borderColor = 'var(--accent)'; (e.currentTarget).style.color = 'var(--accent)' }}
        onMouseOut={e =>  { (e.currentTarget).style.borderColor = 'var(--border)';  (e.currentTarget).style.color = 'var(--muted)' }}
      >
        {theme === 'dark' ? 'Light' : 'Dark'}
      </button>
      <select
        value={timezone}
        onChange={e => setTimezone(e.target.value)}
        title="Display timezone"
        style={{
          background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '4px',
          color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.68rem',
          padding: '0.22rem 0.4rem', cursor: 'pointer', maxWidth: '180px',
        }}
      >
        {allTimezones().map(tz => (
          <option key={tz} value={tz}>{tz}</option>
        ))}
      </select>
      <button
        onClick={logout}
        style={{
          background: 'none', border: '1px solid var(--border)', borderRadius: '4px',
          color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.68rem',
          padding: '0.22rem 0.6rem', cursor: 'pointer', transition: 'all 0.15s',
        }}
        onMouseOver={e => { (e.target as HTMLButtonElement).style.borderColor = 'var(--red)'; (e.target as HTMLButtonElement).style.color = 'var(--red)' }}
        onMouseOut={e =>  { (e.target as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.target as HTMLButtonElement).style.color = 'var(--muted)' }}
      >
        Logout
      </button>
    </div>
  )
}
