import type { Group } from '../types/chat'
import './GroupListPanel.css'

interface GroupListPanelProps {
  groups: Group[]
  activeGroupId: number | null
  onSelect: (groupId: number) => void
}

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const GroupListPanel = ({ groups, activeGroupId, onSelect }: GroupListPanelProps) => {
  return (
    <aside className="group-list-panel">
      <div className="group-list-panel__header">
        <div>
          <h2>Groups</h2>
          <p>Shared spaces for updates, tasks, and quick syncs.</p>
        </div>
        <span>{groups.length}</span>
      </div>
      {groups.length === 0 ? (
        <div className="group-list-panel__empty">No groups available yet.</div>
      ) : (
        <ul>
          {groups.map((group) => (
            <li key={group.id}>
              <button
                type="button"
                className={`group-list-item ${activeGroupId === group.id ? 'active' : ''}`}
                onClick={() => onSelect(group.id)}
              >
                <span className="group-avatar">{initials(group.name)}</span>
                <span className="group-meta">
                  <span className="group-name">{group.name}</span>
                  <span className="group-members">{group.memberCount} members</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}

export default GroupListPanel
