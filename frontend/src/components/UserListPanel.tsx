import type { User } from '../types/chat'
import './UserListPanel.css'

interface UserListPanelProps {
  users: User[]
  activeUserId: number | null
  onSelect: (userId: number) => void
}

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const formatLastSeen = (lastSeen?: string | null): string => {
  if (!lastSeen) {
    return 'Offline'
  }

  const lastSeenDate = new Date(lastSeen)
  const diffMs = Date.now() - lastSeenDate.getTime()

  if (Number.isNaN(diffMs) || diffMs < 0) {
    return 'Offline'
  }

  const diffSec = Math.floor(diffMs / 1000)
  if (diffSec < 60) {
    return 'Last seen just now'
  }

  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) {
    return `Last seen ${diffMin}m ago`
  }

  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) {
    return `Last seen ${diffHour}h ago`
  }

  return `Last seen ${lastSeenDate.toLocaleDateString()}`
}

const UserListPanel = ({ users, activeUserId, onSelect }: UserListPanelProps) => {
  return (
    <aside className="user-list-panel">
      <div className="user-list-panel__header">
        <div>
          <h2>People</h2>
          <p>Choose a teammate and continue the conversation.</p>
        </div>
        <span>{users.length}</span>
      </div>
      {users.length === 0 ? (
        <div className="user-list-panel__empty">No users available yet.</div>
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                className={`user-list-item ${activeUserId === user.id ? 'active' : ''}`}
                onClick={() => onSelect(user.id)}
              >
                <span
                  className="avatar"
                  style={{ backgroundColor: user.avatarColor ?? '#6366f1' }}
                >
                  {initials(user.name)}
                </span>
                <span className="user-meta">
                  <span className="user-name-row">
                    <span className="user-name">{user.name}</span>
                    <span className={`user-dot ${user.isOnline ? 'online' : 'offline'}`} />
                  </span>
                  <span className={`user-status ${user.isOnline ? 'online' : 'offline'}`}>
                    {user.isOnline ? 'Active now' : formatLastSeen(user.lastSeen)}
                  </span>
                  <span className="user-email">{user.email}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}

export default UserListPanel
