import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { TimezoneProvider } from './context/TimezoneContext'
import { ThemeProvider } from './context/ThemeContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import Result from './pages/Result'
import Admin from './pages/Admin'
import Genes from './pages/Genes'
import Phenotypes from './pages/Phenotypes'
import PhenotypeResult from './pages/PhenotypeResult'
import MatchResult from './pages/MatchResult'

export default function App() {
  return (
    <ThemeProvider>
    <TimezoneProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login"            element={<Login />} />
          <Route path="/forgot-password"  element={<ForgotPassword />} />
          <Route path="/reset-password"   element={<ResetPassword />} />

          {/* Protected routes */}
          <Route path="/" element={
            <ProtectedRoute><Dashboard /></ProtectedRoute>
          } />
          <Route path="/upload" element={
            <ProtectedRoute><Upload /></ProtectedRoute>
          } />
          <Route path="/result/:jobId" element={
            <ProtectedRoute><Result /></ProtectedRoute>
          } />
          <Route path="/result/:jobId/phenotype" element={
            <ProtectedRoute><PhenotypeResult /></ProtectedRoute>
          } />
          <Route path="/result/:jobId/match" element={
            <ProtectedRoute><MatchResult /></ProtectedRoute>
          } />
          <Route path="/admin" element={
            <ProtectedRoute adminOnly><Admin /></ProtectedRoute>
          } />
          <Route path="/genes" element={
            <ProtectedRoute><Genes /></ProtectedRoute>
          } />
          <Route path="/phenotypes" element={
            <ProtectedRoute><Phenotypes /></ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </TimezoneProvider>
    </ThemeProvider>
  )
}
