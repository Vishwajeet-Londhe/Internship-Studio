import { useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import './MessageComposer.css'

interface MessageComposerProps {
  disabled?: boolean
  onSend: (value: string, file?: File | null) => Promise<void>
  onTypingChange?: (isTyping: boolean) => void
}

const MessageComposer = ({ disabled = false, onSend, onTypingChange }: MessageComposerProps) => {
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const submitMessage = async () => {
    const value = text.trim()
    if ((!value && !file) || disabled || submitting) {
      return
    }

    try {
      setSubmitting(true)
      await onSend(value, file)
      setText('')
      setFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      onTypingChange?.(false)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await submitMessage()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submitMessage()
    }
  }

  return (
    <form className="message-composer" onSubmit={handleSubmit}>
      <div className="message-composer__field">
        <textarea
          value={text}
          onChange={(event) => {
            const next = event.target.value
            setText(next)
            onTypingChange?.(next.trim().length > 0)
          }}
          onBlur={() => onTypingChange?.(false)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? 'Select a conversation to start typing' : 'Write your message...'}
          disabled={disabled}
          rows={1}
        />
        <div className="message-composer__footer">
          <label className="file-picker" aria-label="Attach file">
            <input
              ref={fileInputRef}
              type="file"
              disabled={disabled || submitting}
              onChange={(event) => {
                const nextFile = event.target.files?.[0] ?? null
                setFile(nextFile)
              }}
            />
            <span>{file ? 'Change file' : 'Attach file'}</span>
          </label>
          <span className="message-composer__hint">Enter to send, Shift+Enter for newline</span>
        </div>
        {file ? <p className="message-composer__file">{file.name}</p> : null}
      </div>
      <button type="submit" disabled={disabled || submitting || (!text.trim() && !file)}>
        {submitting ? 'Sending...' : 'Send'}
      </button>
    </form>
  )
}

export default MessageComposer
