import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#F5F6F8] flex flex-col items-center justify-center gap-3">
        <div className="w-7 h-7 border-[2.5px] border-slate-200 border-t-slate-900 rounded-full animate-spin" />
        <p className="text-xs font-medium text-slate-400">Loading Spendly…</p>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return children
}

export default ProtectedRoute
