import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import AuthCard from '../components/AuthCard'
import type { SessionUser } from '../types/chat'
import { authService } from '../services/authService'
import './LoginPage.css'

interface LoginPageProps {
  onAuthSuccess: (user: SessionUser) => void
}

const LoginPage = ({ onAuthSuccess }: LoginPageProps) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      setSubmitting(true)
      setError('')
      const user = await authService.login({ email, password })
      onAuthSuccess(user)
      toast.success(`Welcome, ${user.name}`)
      navigate('/chat')
    } catch (requestError) {
      const fallbackMessage = 'Unable to login. Check your credentials.'
      const message = requestError instanceof Error ? requestError.message : fallbackMessage
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page auth-page--login">
      <AuthCard
        title="Welcome"
        subtitle="Login to access real-time chats"
        footer={
          <p>
            New here? <Link to="/register">Create account</Link>
          </p>
        }
      >
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label>
            Password
            <div className="password-input-group">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </label>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="demo-section">
          <p className="demo-label">Try Demo Account</p>
          <button
            type="button"
            className="demo-button"
            onClick={() => {
              setEmail('alex@chat.com')
              setPassword('123456')
            }}
          >
            alex@chat.com / 123456
          </button>
        </div>
      </AuthCard>
    </main>
  )
}

export default LoginPage
