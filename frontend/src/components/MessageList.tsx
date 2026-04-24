import { Fragment, useEffect, useMemo, useRef } from 'react'
import type { Message } from '../types/chat'
import './MessageList.css'

interface MessageListProps {
  messages: Message[]
  currentUserId: number
  activeLabel: string | null
  isGroup?: boolean
}

const timeFormat = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
})

const dayFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const MessageList = ({ messages, currentUserId, activeLabel, isGroup = false }: MessageListProps) => {
  const containerRef = useRef<HTMLUListElement | null>(null)
  const sorted = useMemo(
    () => [...messages].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
    [messages],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    })
  }, [sorted.length, activeLabel])

  if (!activeLabel) {
    return <div className="message-placeholder">Pick a chat to start messaging.</div>
  }

  if (sorted.length === 0) {
    return (
      <div className="message-placeholder">
        No messages yet in {activeLabel}. Say hello.
      </div>
    )
  }

  return (
    <ul ref={containerRef} className="message-list">
      {sorted.map((message, index) => {
        const own = message.senderId === currentUserId
        const currentDay = dayFormat.format(new Date(message.createdAt))
        const previousDay =
          index > 0 ? dayFormat.format(new Date(sorted[index - 1].createdAt)) : null

        return (
          <Fragment key={message.id}>
            {currentDay !== previousDay ? <li className="message-day">{currentDay}</li> : null}
            <li className={`message-row ${own ? 'mine' : 'theirs'}`}>
              <article className={`message-bubble ${own ? 'mine' : 'theirs'}`}>
                {isGroup && !own ? <span className="message-sender">{message.senderName ?? 'Member'}</span> : null}
                <p>{message.content}</p>
                {message.attachmentUrl ? (
                  <a className="message-attachment" href={message.attachmentUrl} target="_blank" rel="noreferrer">
                    {message.attachmentName ?? 'Download file'}
                  </a>
                ) : null}
                <time>{timeFormat.format(new Date(message.createdAt))}</time>
              </article>
            </li>
          </Fragment>
        )
      })}
    </ul>
  )
}

export default MessageList
