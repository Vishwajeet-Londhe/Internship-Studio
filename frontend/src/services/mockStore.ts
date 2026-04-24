import type { Message, RegisterPayload, SessionUser, User } from '../types/chat'

const USERS_KEY = 'chat_app_users'
const SESSION_KEY = 'chat_app_session_user'
const PASSWORDS_KEY = 'chat_app_passwords'
const MESSAGES_KEY = 'chat_app_messages'

const seededUsers: User[] = [
  { id: 1, name: 'Alex Johnson', email: 'alex@chat.com', isOnline: true, avatarColor: '#f97316' },
  { id: 2, name: 'Nina Shah', email: 'nina@chat.com', isOnline: true, avatarColor: '#10b981' },
  { id: 3, name: 'Rahul Patel', email: 'rahul@chat.com', isOnline: false, avatarColor: '#3b82f6' },
  { id: 4, name: 'Sana Khan', email: 'sana@chat.com', isOnline: true, avatarColor: '#ec4899' },
]

const seededPasswords: Record<number, string> = {
  1: '123456',
  2: '123456',
  3: '123456',
  4: '123456',
}

function readJson<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key)
  if (!raw) {
    return fallback
  }

  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data))
}

export function ensureMockSeed(): void {
  if (!localStorage.getItem(USERS_KEY)) {
    writeJson(USERS_KEY, seededUsers)
    writeJson(PASSWORDS_KEY, seededPasswords)
    writeJson(MESSAGES_KEY, {})
  }
}

export function getMockUsers(): User[] {
  ensureMockSeed()
  return readJson<User[]>(USERS_KEY, seededUsers)
}

export function saveMockUsers(users: User[]): void {
  writeJson(USERS_KEY, users)
}

export function getMockPasswords(): Record<number, string> {
  ensureMockSeed()
  return readJson<Record<number, string>>(PASSWORDS_KEY, seededPasswords)
}

export function saveMockPasswords(passwords: Record<number, string>): void {
  writeJson(PASSWORDS_KEY, passwords)
}

export function getSessionUser(): SessionUser | null {
  return readJson<SessionUser | null>(SESSION_KEY, null)
}

export function setSessionUser(user: SessionUser | null): void {
  if (!user) {
    localStorage.removeItem(SESSION_KEY)
    return
  }

  writeJson(SESSION_KEY, user)
}

function conversationKey(a: number, b: number): string {
  return [a, b].sort((x, y) => x - y).join('_')
}

export function getConversationMessages(userA: number, userB: number): Message[] {
  const all = readJson<Record<string, Message[]>>(MESSAGES_KEY, {})
  return all[conversationKey(userA, userB)] ?? []
}

export function addMessage(message: Message): void {
  const all = readJson<Record<string, Message[]>>(MESSAGES_KEY, {})
  const key = conversationKey(message.senderId, message.receiverId)
  const current = all[key] ?? []
  all[key] = [...current, message]
  writeJson(MESSAGES_KEY, all)
}

export function registerMockUser(payload: RegisterPayload): SessionUser {
  const users = getMockUsers()
  const passwords = getMockPasswords()

  const existing = users.find(
    (user) => user.email.trim().toLowerCase() === payload.email.trim().toLowerCase(),
  )

  if (existing) {
    throw new Error('Email already registered')
  }

  const nextId = users.reduce((max, item) => Math.max(max, item.id), 0) + 1

  const newUser: User = {
    id: nextId,
    name: payload.name,
    email: payload.email.trim().toLowerCase(),
    isOnline: true,
    avatarColor: '#f59e0b',
  }

  saveMockUsers([...users, newUser])
  passwords[nextId] = payload.password
  saveMockPasswords(passwords)

  const session: SessionUser = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
  }

  setSessionUser(session)
  return session
}
