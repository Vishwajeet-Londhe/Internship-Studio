import { API_BASE_URL, apiRequest, canUseMockFallback } from './apiClient'
import { addMessage, getConversationMessages, getMockUsers } from './mockStore'
import type { Group, Message, User } from '../types/chat'

const ENABLE_SSE = import.meta.env.VITE_ENABLE_SSE === 'true'

interface UsersResponse {
  users: User[]
}

interface MessagesResponse {
  messages: Message[]
}

interface GroupsResponse {
  groups: Group[]
}

interface TypingResponse {
  isTyping: boolean
}

interface UploadResponse {
  file: {
    name: string
    url: string
    mime: string
    size: number
  }
}

interface AttachmentPayload {
  attachmentName?: string
  attachmentUrl?: string
  attachmentMime?: string
  attachmentSize?: number
}

function makeMessage(senderId: number, receiverId: number, content: string): Message {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    senderId,
    receiverId,
    content,
    createdAt: new Date().toISOString(),
  }
}

async function listUsersWithApi(currentUserId: number): Promise<User[]> {
  const data = await apiRequest<UsersResponse>('/users')
  return data.users.filter((user) => user.id !== currentUserId)
}

function listUsersWithMock(currentUserId: number): User[] {
  return getMockUsers().filter((user) => user.id !== currentUserId)
}

async function getMessagesWithApi(otherUserId: number): Promise<Message[]> {
  const data = await apiRequest<MessagesResponse>(`/messages/${otherUserId}`)
  return data.messages
}

async function listGroupsWithApi(): Promise<Group[]> {
  const data = await apiRequest<GroupsResponse>('/groups')
  return data.groups
}

async function getGroupMessagesWithApi(groupId: number): Promise<Message[]> {
  const data = await apiRequest<MessagesResponse>(`/groups/${groupId}/messages`)
  return data.messages
}

function getMessagesWithMock(currentUserId: number, otherUserId: number): Message[] {
  return getConversationMessages(currentUserId, otherUserId)
}

async function sendMessageWithApi(
  receiverId: number,
  content: string,
  attachment?: AttachmentPayload,
): Promise<void> {
  await apiRequest('/messages', {
    method: 'POST',
    body: JSON.stringify({ receiverId, content, ...attachment }),
  })
}

async function sendGroupMessageWithApi(
  groupId: number,
  content: string,
  attachment?: AttachmentPayload,
): Promise<void> {
  await apiRequest(`/groups/${groupId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content, ...attachment }),
  })
}

async function uploadFileWithApi(file: File): Promise<AttachmentPayload> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_BASE_URL}/uploads`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  })

  const text = await response.text()
  const data = text ? (JSON.parse(text) as UploadResponse) : null

  if (!response.ok || !data?.file) {
    throw new Error('Upload failed')
  }

  return {
    attachmentName: data.file.name,
    attachmentUrl: data.file.url,
    attachmentMime: data.file.mime,
    attachmentSize: data.file.size,
  }
}

async function sendHeartbeatWithApi(): Promise<void> {
  await apiRequest('/presence/heartbeat', {
    method: 'POST',
  })
}

async function setTypingWithApi(receiverId: number, isTyping: boolean): Promise<void> {
  await apiRequest('/typing', {
    method: 'POST',
    body: JSON.stringify({ receiverId, isTyping }),
  })
}

async function getTypingWithApi(otherUserId: number): Promise<boolean> {
  const data = await apiRequest<TypingResponse>(`/typing/${otherUserId}`)
  return data.isTyping
}

async function requestDemoReplyWithApi(senderId: number, originalContent: string): Promise<void> {
  await apiRequest('/messages/demo-reply', {
    method: 'POST',
    body: JSON.stringify({ senderId, originalContent }),
  })
}

function sendMessageWithMock(senderId: number, receiverId: number, content: string): void {
  addMessage(makeMessage(senderId, receiverId, content))

  const otherUser = getMockUsers().find((user) => user.id === receiverId)
  if (!otherUser) {
    return
  }

  setTimeout(() => {
    addMessage(
      makeMessage(
        receiverId,
        senderId,
        `Auto reply from ${otherUser.name}: ${content.slice(0, 40)}`,
      ),
    )
  }, 1200)
}

export const chatService = {
  async listUsers(currentUserId: number): Promise<User[]> {
    try {
      return await listUsersWithApi(currentUserId)
    } catch (error) {
      if (canUseMockFallback(error)) {
        return listUsersWithMock(currentUserId)
      }

      throw error
    }
  },

  async getMessages(currentUserId: number, otherUserId: number): Promise<Message[]> {
    try {
      return await getMessagesWithApi(otherUserId)
    } catch (error) {
      if (canUseMockFallback(error)) {
        return getMessagesWithMock(currentUserId, otherUserId)
      }

      throw error
    }
  },

  async sendMessage(
    senderId: number,
    receiverId: number,
    content: string,
    file?: File | null,
  ): Promise<void> {
    try {
      const attachment = file ? await uploadFileWithApi(file) : undefined
      await sendMessageWithApi(receiverId, content, attachment)
    } catch (error) {
      if (canUseMockFallback(error)) {
        sendMessageWithMock(senderId, receiverId, content)
        return
      }

      throw error
    }
  },

  async listGroups(): Promise<Group[]> {
    try {
      return await listGroupsWithApi()
    } catch (error) {
      if (canUseMockFallback(error)) {
        return []
      }

      throw error
    }
  },

  async getGroupMessages(groupId: number): Promise<Message[]> {
    try {
      return await getGroupMessagesWithApi(groupId)
    } catch (error) {
      if (canUseMockFallback(error)) {
        return []
      }

      throw error
    }
  },

  async sendGroupMessage(groupId: number, content: string, file?: File | null): Promise<void> {
    const attachment = file ? await uploadFileWithApi(file) : undefined
    await sendGroupMessageWithApi(groupId, content, attachment)
  },

  subscribeMessages(
    currentUserId: number,
    otherUserId: number,
    onMessage: (message: Message) => void,
  ): () => void {
    if (!ENABLE_SSE) {
      const intervalId = window.setInterval(async () => {
        try {
          const next = await getMessagesWithApi(otherUserId)
          const latest = next[next.length - 1]
          if (!latest) {
            return
          }

          const belongsToConversation =
            (latest.senderId === currentUserId && latest.receiverId === otherUserId) ||
            (latest.senderId === otherUserId && latest.receiverId === currentUserId)

          if (belongsToConversation) {
            onMessage(latest)
          }
        } catch {
          // Ignore transient failures; next tick will retry.
        }
      }, 1500)

      return () => {
        window.clearInterval(intervalId)
      }
    }

    try {
      const eventSource = new EventSource(
        `${API_BASE_URL}/messages/stream/${otherUserId}`,
        { withCredentials: true },
      )

      eventSource.addEventListener('message', (event) => {
        const payload = JSON.parse((event as MessageEvent).data) as { message?: Message }
        if (!payload.message) {
          return
        }

        const message = payload.message
        const belongsToConversation =
          (message.senderId === currentUserId && message.receiverId === otherUserId) ||
          (message.senderId === otherUserId && message.receiverId === currentUserId)

        if (belongsToConversation) {
          onMessage(message)
        }
      })

      eventSource.onerror = () => {
        eventSource.close()
      }

      return () => {
        eventSource.close()
      }
    } catch {
      // Fallback for environments that do not support EventSource.
      const intervalId = window.setInterval(async () => {
        try {
          const next = await getMessagesWithApi(otherUserId)
          const latest = next[next.length - 1]
          if (latest) {
            onMessage(latest)
          }
        } catch {
          // Ignore transient failures; next tick will retry.
        }
      }, 1500)

      return () => {
        window.clearInterval(intervalId)
      }
    }
  },

  async heartbeat(): Promise<void> {
    try {
      await sendHeartbeatWithApi()
    } catch {
      // Ignore heartbeat failures in offline/mock mode.
    }
  },

  async setTyping(receiverId: number, isTyping: boolean): Promise<void> {
    try {
      await setTypingWithApi(receiverId, isTyping)
    } catch {
      // Ignore typing failures in offline/mock mode.
    }
  },

  async getTyping(otherUserId: number): Promise<boolean> {
    try {
      return await getTypingWithApi(otherUserId)
    } catch {
      return false
    }
  },

  async requestDemoReply(senderId: number, originalContent: string): Promise<void> {
    try {
      await requestDemoReplyWithApi(senderId, originalContent)
    } catch {
      // Demo reply is a best-effort enhancement for sample users.
    }
  },
}
