import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface Props {
  children: ReactNode
  adminOnly?: boolean
}

export default function ProtectedRoute({ children, adminOnly = false }: Props) {
  const { user, token, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="loading-center" style={{ height: '100vh' }}>
        Authenticating…
      </div>
    )
  }

  if (!token || !user) return <Navigate to="/login" replace />
  if (adminOnly && !user.is_admin) return <Navigate to="/" replace />

  return <>{children}</>
}
