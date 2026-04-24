import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import AuthCard from '../components/AuthCard'
import type { SessionUser } from '../types/chat'
import { authService } from '../services/authService'
import './RegisterPage.css'

interface RegisterPageProps {
  onAuthSuccess: (user: SessionUser) => void
}

const RegisterPage = ({ onAuthSuccess }: RegisterPageProps) => {
  const [name, setName] = useState('')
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
      const user = await authService.register({ name, email, password })
      onAuthSuccess(user)
      toast.success(`Account created for ${user.name}`)
      navigate('/chat')
    } catch (requestError) {
      const fallbackMessage = 'Unable to register. Try again.'
      const message = requestError instanceof Error ? requestError.message : fallbackMessage
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page auth-page--register">
      <AuthCard
        title="Create Account"
        subtitle="Start a secure one-to-one chat session"
        footer={
          <p>
            Already have account? <Link to="/login">Sign in</Link>
          </p>
        }
      >
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Full Name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              required
            />
          </label>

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
                minLength={6}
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
            {submitting ? 'Creating account...' : 'Register'}
          </button>
        </form>
      </AuthCard>
    </main>
  )
}

export default RegisterPage
