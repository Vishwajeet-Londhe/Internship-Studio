export interface User {
  id: number
  name: string
  email: string
  isOnline: boolean
  lastSeen?: string | null
  avatarColor?: string
}

export interface Group {
  id: number
  name: string
  memberCount: number
  createdAt?: string
}

export interface Message {
  id: string
  senderId: number
  receiverId: number
  groupId?: number
  senderName?: string
  chatType?: 'direct' | 'group'
  content: string
  attachmentName?: string | null
  attachmentUrl?: string | null
  attachmentMime?: string | null
  attachmentSize?: number | null
  createdAt: string
}

export interface SessionUser {
  id: number
  name: string
  email: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
}
