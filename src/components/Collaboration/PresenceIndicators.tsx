import { memo } from 'react'
import { useCollaborationStore } from '@/store/collaborationStore'
import { SIMULATED_USERS } from '@/types'

export const PresenceIndicators = memo(function PresenceIndicators() {
  const presences = useCollaborationStore((s) => s.presences)

  const onlineUsers = Object.values(presences)
    .filter((p) => p.isOnline)
    .map((p) => ({
      ...p,
      user: SIMULATED_USERS.find((u) => u.id === p.userId),
    }))
    .filter((p) => p.user)

  return (
    <div className="flex items-center gap-1" role="status" aria-label={`${onlineUsers.length} users online`}>
      <div className="flex -space-x-2">
        {onlineUsers.map(({ userId, user }) => (
          <div
            key={userId}
            className="relative w-8 h-8 rounded-full flex items-center justify-center text-sm border-2 transition-transform hover:scale-110 hover:z-10"
            style={{
              backgroundColor: `${user!.color}30`,
              borderColor: 'var(--color-bg-primary)',
            }}
            title={`${user!.name} (online)`}
            aria-label={`${user!.name} is online`}
          >
            <span>{user!.avatar}</span>
            {/* Online indicator dot */}
            <span
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
              style={{
                backgroundColor: 'var(--color-success)',
                borderColor: 'var(--color-bg-primary)',
              }}
            />
          </div>
        ))}
      </div>
      <span className="text-xs ml-1" style={{ color: 'var(--color-text-muted)' }}>
        {onlineUsers.length} online
      </span>
    </div>
  )
})
