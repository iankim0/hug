import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import AuthPage from './features/auth/AuthPage'
import AuthCallback from './features/auth/AuthCallback'
import AuthReset from './features/auth/AuthReset'
import OnboardingPage from './features/onboarding/OnboardingPage'
import RoomPage from './features/room/RoomPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return null
  if (!session) return <Navigate to="/auth" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/auth/reset" element={<AuthReset />} />
      <Route
        path="/onboarding"
        element={
          <RequireAuth>
            <OnboardingPage />
          </RequireAuth>
        }
      />
      <Route
        path="/room"
        element={
          <RequireAuth>
            <RoomPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/room" replace />} />
    </Routes>
  )
}
