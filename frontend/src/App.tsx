import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster, toast } from 'react-hot-toast'
import ChatPage from './pages/ChatPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import { authService } from './services/authService'
import type { SessionUser } from './types/chat'

function App() {
  const [user, setUser] = useState<SessionUser | null>(() => authService.getCurrentUser())
  const [checkingSession, setCheckingSession] = useState(() => Boolean(authService.getCurrentUser()))

  useEffect(() => {
    let mounted = true
    const cachedUser = authService.getCurrentUser()

    const restoreSession = async () => {
      try {
        const restoredUser = await authService.restoreSession()
        if (mounted) {
          setUser(restoredUser)
        }
      } catch {
        if (mounted) {
          setUser(null)
        }
      } finally {
        if (mounted) {
          setCheckingSession(false)
        }
      }
    }

    if (!cachedUser) {
      return () => {
        mounted = false
      }
    }

    void restoreSession()

    return () => {
      mounted = false
    }
  }, [])

  const handleAuthSuccess = (nextUser: SessionUser) => {
    setUser(nextUser)
    setCheckingSession(false)
  }

  const handleLogout = async () => {
    await authService.logout()
    setUser(null)
    toast.success('Signed out successfully')
  }

  if (checkingSession) {
    return <main className="app-loading">Loading session...</main>
  }

  const isAuthenticated = Boolean(user)

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 2800,
          style: {
            borderRadius: '18px',
            background: '#0f172a',
            color: '#f8fafc',
            padding: '14px 16px',
            boxShadow: '0 20px 40px rgba(15, 23, 42, 0.2)',
          },
          success: {
            iconTheme: {
              primary: '#f97316',
              secondary: '#fff7ed',
            },
          },
          error: {
            iconTheme: {
              primary: '#fb7185',
              secondary: '#fff1f2',
            },
          },
        }}
      />

      <Routes>
        <Route
          path="/"
          element={<Navigate to={isAuthenticated ? '/chat' : '/login'} replace />}
        />

        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/chat" replace />
            ) : (
              <LoginPage onAuthSuccess={handleAuthSuccess} />
            )
          }
        />

        <Route
          path="/register"
          element={
            isAuthenticated ? (
              <Navigate to="/chat" replace />
            ) : (
              <RegisterPage onAuthSuccess={handleAuthSuccess} />
            )
          }
        />

        <Route
          path="/chat"
          element={
            user ? (
              <ChatPage currentUser={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
