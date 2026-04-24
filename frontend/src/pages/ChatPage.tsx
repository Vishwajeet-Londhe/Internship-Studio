import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import GroupListPanel from '../components/GroupListPanel'
import MessageComposer from '../components/MessageComposer'
import MessageList from '../components/MessageList'
import UserListPanel from '../components/UserListPanel'
import { chatService } from '../services/chatService'
import type { Group, Message, SessionUser, User } from '../types/chat'
import './ChatPage.css'

interface ChatPageProps {
  currentUser: SessionUser
  onLogout: () => Promise<void>
}

const initials = (value: string | undefined): string =>
  (value ?? '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const ChatPage = ({ currentUser, onLogout }: ChatPageProps) => {
  const [chatMode, setChatMode] = useState<'direct' | 'group'>('direct')
  const [users, setUsers] = useState<User[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [activeUserId, setActiveUserId] = useState<number | null>(null)
  const [activeGroupId, setActiveGroupId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [loadedChatKey, setLoadedChatKey] = useState('')
  const [isPeerTyping, setIsPeerTyping] = useState(false)
  const [typingUserId, setTypingUserId] = useState<number | null>(null)
  const typingSentRef = useRef(false)
  const navigate = useNavigate()

  const activeUser = useMemo(
    () => users.find((user) => user.id === activeUserId) ?? null,
    [activeUserId, users],
  )

  const activeGroup = useMemo(
    () => groups.find((group) => group.id === activeGroupId) ?? null,
    [activeGroupId, groups],
  )
  const onlineUsers = useMemo(() => users.filter((user) => user.isOnline).length, [users])
  const shouldTriggerDemoReply =
    chatMode === 'direct' &&
    activeUser !== null &&
    activeUser.id <= 4 &&
    activeUser.email.endsWith('@chat.com')

  const activeChatKey =
    chatMode === 'direct'
      ? (activeUserId ? `direct:${activeUserId}` : '')
      : (activeGroupId ? `group:${activeGroupId}` : '')

  const visibleMessages = loadedChatKey === activeChatKey ? messages : []
  const showPeerTyping =
    chatMode === 'direct' && activeUserId !== null && typingUserId === activeUserId && isPeerTyping

  useEffect(() => {
    let mounted = true

    const loadUsers = async (initial = false) => {
      if (initial) {
        setLoading(true)
      }

      try {
        const [nextUsers, nextGroups] = await Promise.all([
          chatService.listUsers(currentUser.id),
          chatService.listGroups(),
        ])

        if (!mounted) {
          return
        }

        setPageError('')
        setUsers(nextUsers)
        setGroups(nextGroups)
        setActiveUserId((previous) => {
          if (previous && nextUsers.some((user) => user.id === previous)) {
            return previous
          }

          return nextUsers[0]?.id ?? null
        })

        setActiveGroupId((previous) => {
          if (previous && nextGroups.some((group) => group.id === previous)) {
            return previous
          }

          return nextGroups[0]?.id ?? null
        })
      } catch (error) {
        if (!mounted) {
          return
        }

        setPageError(error instanceof Error ? error.message : 'Unable to load chats.')
      } finally {
        if (initial && mounted) {
          setLoading(false)
        }
      }
    }

    void chatService.heartbeat()
    void loadUsers(true)

    const heartbeatId = window.setInterval(() => {
      void chatService.heartbeat()
    }, 20000)

    const refreshUsersId = window.setInterval(() => {
      void loadUsers()
    }, 7000)

    return () => {
      mounted = false
      window.clearInterval(heartbeatId)
      window.clearInterval(refreshUsersId)
    }
  }, [currentUser.id])

  useEffect(() => {
    if (chatMode !== 'direct' || !activeUserId) {
      return
    }

    let mounted = true
    let unsubscribe: (() => void) | null = null

    const loadMessages = async () => {
      try {
        const next = await chatService.getMessages(currentUser.id, activeUserId)
        if (mounted) {
          setMessages(next)
          setLoadedChatKey(`direct:${activeUserId}`)
          setPageError('')
        }
      } catch (error) {
        if (mounted) {
          setPageError(error instanceof Error ? error.message : 'Unable to load messages.')
        }
      }
    }

    const startRealtime = async () => {
      await loadMessages()

      if (!mounted) {
        return
      }

      unsubscribe = chatService.subscribeMessages(
        currentUser.id,
        activeUserId,
        (incoming) => {
          if (!mounted) {
            return
          }

          setMessages((previous) => {
            if (previous.some((message) => message.id === incoming.id)) {
              return previous
            }

            return [...previous, incoming]
          })
          setLoadedChatKey(`direct:${activeUserId}`)
        },
      )
    }

    void startRealtime()

    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [activeUserId, chatMode, currentUser.id])

  useEffect(() => {
    if (chatMode !== 'group' || !activeGroupId) {
      return
    }

    let mounted = true

    const loadMessages = async () => {
      try {
        const next = await chatService.getGroupMessages(activeGroupId)
        if (mounted) {
          setMessages(next)
          setLoadedChatKey(`group:${activeGroupId}`)
          setPageError('')
        }
      } catch (error) {
        if (mounted) {
          setPageError(error instanceof Error ? error.message : 'Unable to load messages.')
        }
      }
    }

    void loadMessages()
    const intervalId = window.setInterval(loadMessages, 1500)

    return () => {
      mounted = false
      window.clearInterval(intervalId)
    }
  }, [activeGroupId, chatMode])

  useEffect(() => {
    if (chatMode !== 'direct' || !activeUserId) {
      return
    }

    let mounted = true

    const checkTyping = async () => {
      try {
        const typing = await chatService.getTyping(activeUserId)
        if (mounted) {
          setTypingUserId(activeUserId)
          setIsPeerTyping(typing)
        }
      } catch {
        if (mounted) {
          setTypingUserId(activeUserId)
          setIsPeerTyping(false)
        }
      }
    }

    void checkTyping()
    const intervalId = window.setInterval(checkTyping, 1200)

    return () => {
      mounted = false
      window.clearInterval(intervalId)
    }
  }, [activeUserId, chatMode])

  const handleTypingChange = async (isTyping: boolean) => {
    if (chatMode !== 'direct' || !activeUserId || typingSentRef.current === isTyping) {
      return
    }

    typingSentRef.current = isTyping
    await chatService.setTyping(activeUserId, isTyping)
  }

  const handleSend = async (content: string, file?: File | null) => {
    try {
      if (chatMode === 'group') {
        if (!activeGroupId) {
          return
        }

        await chatService.sendGroupMessage(activeGroupId, content, file)
        const next = await chatService.getGroupMessages(activeGroupId)
        setMessages(next)
        setLoadedChatKey(`group:${activeGroupId}`)
        setPageError('')
        return
      }

      if (!activeUserId) {
        return
      }

      typingSentRef.current = false
      await chatService.setTyping(activeUserId, false)
      await chatService.sendMessage(currentUser.id, activeUserId, content, file)
      const next = await chatService.getMessages(currentUser.id, activeUserId)
      setMessages(next)
      setLoadedChatKey(`direct:${activeUserId}`)
      setPageError('')
      if (shouldTriggerDemoReply) {
        void chatService.requestDemoReply(activeUserId, content)
      }
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Unable to send message.')
      throw error
    }
  }

  const handleLogout = async () => {
    await onLogout()
    navigate('/login')
  }

  return (
    <main className="chat-page">
      <header className="chat-page__top">
        <div className="chat-page__hero">
          <p className="eyebrow">Internship Studio</p>
          <h1>Real-Time Chat</h1>
          <p className="chat-page__subtitle">
            A polished workspace for direct messages, quick team rooms, and assignment updates.
          </p>
          <div className="chat-page__pills">
            <span>Instant updates</span>
            <span>One-to-one chat</span>
            <span>File ready</span>
          </div>
        </div>
        <div className="chat-page__summary">
          <div className="chat-stat-card">
            <strong>{users.length}</strong>
            <span>people</span>
          </div>
          <div className="chat-stat-card">
            <strong>{onlineUsers}</strong>
            <span>online now</span>
          </div>
          <div className="chat-page__actions">
            <span className="logged-user__avatar">{initials(currentUser.name)}</span>
            <div className="logged-user">
              <strong>{currentUser.name}</strong>
              <span>{currentUser.email}</span>
            </div>
          </div>
          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <section className="chat-layout">
        <div className="chat-sidebar">
          <div className="chat-mode-toggle">
            <button
              type="button"
              className={chatMode === 'direct' ? 'active' : ''}
              onClick={() => setChatMode('direct')}
            >
              People
            </button>
            <button
              type="button"
              className={chatMode === 'group' ? 'active' : ''}
              onClick={() => setChatMode('group')}
            >
              Groups
            </button>
          </div>

          {chatMode === 'direct' ? (
            <UserListPanel
              users={users}
              activeUserId={activeUserId}
              onSelect={setActiveUserId}
            />
          ) : (
            <GroupListPanel
              groups={groups}
              activeGroupId={activeGroupId}
              onSelect={setActiveGroupId}
            />
          )}
        </div>

        <div className="chat-panel">
          <div className="chat-panel__header">
            <div className="chat-panel__identity">
              <span className={`chat-panel__avatar chat-panel__avatar--${chatMode}`}>
                {initials(chatMode === 'direct' ? activeUser?.name : activeGroup?.name)}
              </span>
              <div>
                <h2>
                  {chatMode === 'direct'
                    ? activeUser?.name ?? 'Select a user'
                    : activeGroup?.name ?? 'Select a group'}
                </h2>
                <p className={showPeerTyping ? 'typing' : ''}>
                  {chatMode === 'group'
                    ? `${activeGroup?.memberCount ?? 0} members in this room`
                    : showPeerTyping
                      ? `${activeUser?.name ?? 'User'} is typing...`
                      : activeUser?.isOnline
                        ? 'Online now'
                        : activeUser?.lastSeen
                          ? `Last seen ${new Date(activeUser.lastSeen).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : 'Offline'}
                </p>
              </div>
            </div>
            <div className="chat-panel__badges">
              <span>{chatMode === 'group' ? 'Group conversation' : 'Direct conversation'}</span>
              <span>{messages.length} messages</span>
            </div>
          </div>

          {pageError ? <div className="chat-error-banner">{pageError}</div> : null}

          {loading ? (
            <div className="chat-loading">Loading chats...</div>
          ) : (
            <MessageList
              messages={visibleMessages}
              currentUserId={currentUser.id}
              activeLabel={chatMode === 'direct' ? (activeUser?.name ?? null) : (activeGroup?.name ?? null)}
              isGroup={chatMode === 'group'}
            />
          )}

          <MessageComposer
            disabled={chatMode === 'direct' ? !activeUser : !activeGroup}
            onSend={handleSend}
            onTypingChange={(isTyping) => {
              void handleTypingChange(isTyping)
            }}
          />
        </div>
      </section>
    </main>
  )
}

export default ChatPage
