import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import UserMenu from '../components/UserMenu'
import { useTimezone } from '../context/TimezoneContext'
import { formatDateTime } from '../utils/datetime'

interface AdminUser {
  id: string
  username: string
  email: string
  is_admin: boolean
  is_active: boolean
  created_at: string
  last_login?: string
}

function getToken() { return localStorage.getItem('pharmcat_token') ?? '' }

async function fetchUsers(): Promise<AdminUser[]> {
  const res = await fetch('/api/admin/users', {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  if (!res.ok) throw new Error('Failed to fetch users.')
  return res.json()
}

async function toggleStatus(userId: string): Promise<{ id: string; username: string; is_active: boolean }> {
  const res = await fetch(`/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Failed to toggle status.')
  return data
}

async function createUser(body: {
  username: string; email: string; password: string; is_admin: boolean
}): Promise<AdminUser> {
  const res = await fetch('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Failed to create user.')
  return data
}

export default function Admin() {
  const qc = useQueryClient()
  const { timezone } = useTimezone()

  const { data: users = [], isLoading, isError } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchUsers,
  })

  const toggleMut = useMutation({
    mutationFn: toggleStatus,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  // Create user form
  const [showForm,  setShowForm]  = useState(false)
  const [newUser,   setNewUser]   = useState({ username: '', email: '', password: '', is_admin: false })
  const [formError, setFormError] = useState('')

  const createMut = useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      setShowForm(false)
      setNewUser({ username: '', email: '', password: '', is_admin: false })
      setFormError('')
    },
    onError: (err: Error) => setFormError(err.message),
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (!newUser.username.trim() || !newUser.email.trim() || !newUser.password) {
      setFormError('Username, email and password are required.')
      return
    }
    createMut.mutate(newUser)
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">Admin Panel</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/" className="back-link">← Dashboard</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="page">
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text)' }}>User Management</h1>
            <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.75rem', marginTop: '0.3rem' }}>
              {users.length} user{users.length !== 1 ? 's' : ''} registered
            </p>
          </div>
          <button
            className="new-btn"
            onClick={() => { setShowForm(v => !v); setFormError('') }}
          >
            {showForm ? '✕ Cancel' : '+ New User'}
          </button>
        </div>

        {/* Create user form */}
        {showForm && (
          <div className="card" style={{ marginBottom: '2rem', maxWidth: '560px' }}>
            <div className="card-title">Create New User</div>
            <form onSubmit={handleCreate}>
              <div className="field-row">
                <div className="field">
                  <label>Username <span className="req">*</span></label>
                  <input type="text" placeholder="username" value={newUser.username}
                    onChange={e => setNewUser(p => ({ ...p, username: e.target.value }))} />
                </div>
                <div className="field">
                  <label>Email <span className="req">*</span></label>
                  <input type="email" placeholder="user@example.com" value={newUser.email}
                    onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} />
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label>Password <span className="req">*</span></label>
                  <input type="password" placeholder="Min. 8 characters" value={newUser.password}
                    onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} />
                </div>
                <div className="field" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', textTransform: 'none', letterSpacing: 0 }}>
                    <input type="checkbox" checked={newUser.is_admin}
                      onChange={e => setNewUser(p => ({ ...p, is_admin: e.target.checked }))}
                      style={{ width: 'auto', accentColor: 'var(--accent)' }}
                    />
                    <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-m)', color: 'var(--text)' }}>Grant admin role</span>
                  </label>
                </div>
              </div>
              {formError && <div className="error-box visible" style={{ marginBottom: '0.75rem' }}>{formError}</div>}
              <button type="submit" className="submit-btn" disabled={createMut.isPending} style={{ marginTop: '0.5rem' }}>
                {createMut.isPending ? 'Creating…' : 'Create User'}
              </button>
            </form>
          </div>
        )}

        {/* User table */}
        {isLoading && <div className="loading-center">Loading users…</div>}
        {isError   && <div className="error-banner">Failed to load users.</div>}

        {!isLoading && users.length > 0 && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={{ fontFamily: 'var(--font-m)', fontWeight: 600, color: 'var(--text)' }}>{u.username}</td>
                    <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.78rem' }}>{u.email}</td>
                    <td>
                      <span className={`role-badge ${u.is_admin ? 'role-admin' : 'role-user'}`}>
                        {u.is_admin ? 'admin' : 'user'}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${u.is_active ? 'sb-done' : 'sb-error'}`}>
                        {u.is_active ? 'active' : 'disabled'}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                      {formatDateTime(u.last_login, timezone)}
                    </td>
                    <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                      {formatDateTime(u.created_at, timezone)}
                    </td>
                    <td>
                      <button
                        className={`toggle-btn ${u.is_active ? 'toggle-disable' : 'toggle-enable'}`}
                        onClick={() => toggleMut.mutate(u.id)}
                        disabled={toggleMut.isPending}
                      >
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
