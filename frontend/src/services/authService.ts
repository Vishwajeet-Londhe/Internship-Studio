import { ApiError, apiRequest, canUseMockFallback } from './apiClient'
import {
  getMockPasswords,
  getMockUsers,
  getSessionUser,
  registerMockUser,
  setSessionUser,
} from './mockStore'
import type { LoginPayload, RegisterPayload, SessionUser } from '../types/chat'

interface AuthResponse {
  user: SessionUser
  token?: string
}

async function loginWithApi(payload: LoginPayload): Promise<SessionUser> {
  const data = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

  setSessionUser(data.user)
  return data.user
}

function loginWithMock(payload: LoginPayload): SessionUser {
  const users = getMockUsers()
  const passwords = getMockPasswords()

  const user = users.find(
    (item) => item.email.trim().toLowerCase() === payload.email.trim().toLowerCase(),
  )

  if (!user || passwords[user.id] !== payload.password) {
    throw new Error('Invalid email or password')
  }

  const session = { id: user.id, name: user.name, email: user.email }
  setSessionUser(session)
  return session
}

async function registerWithApi(payload: RegisterPayload): Promise<SessionUser> {
  const data = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

  setSessionUser(data.user)
  return data.user
}

export const authService = {
  async login(payload: LoginPayload): Promise<SessionUser> {
    try {
      return await loginWithApi(payload)
    } catch (error) {
      if (canUseMockFallback(error)) {
        return loginWithMock(payload)
      }

      throw error
    }
  },

  async restoreSession(): Promise<SessionUser | null> {
    const cachedUser = getSessionUser()
    if (!cachedUser) {
      return null
    }

    try {
      const data = await apiRequest<AuthResponse>('/auth/me')
      setSessionUser(data.user)
      return data.user
    } catch (error) {
      if (canUseMockFallback(error)) {
        return cachedUser
      }

      if (error instanceof ApiError && error.status === 401) {
        setSessionUser(null)
        return null
      }

      throw error
    }
  },

  async register(payload: RegisterPayload): Promise<SessionUser> {
    try {
      return await registerWithApi(payload)
    } catch (error) {
      if (canUseMockFallback(error)) {
        return registerMockUser(payload)
      }

      throw error
    }
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch {
      // Clear the local session even if the server-side logout request fails.
    }

    setSessionUser(null)
  },

  getCurrentUser(): SessionUser | null {
    return getSessionUser()
  },
}
