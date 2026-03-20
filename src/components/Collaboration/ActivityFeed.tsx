import { memo } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { ArrowRight, Plus, Trash2, Edit3, Columns } from 'lucide-react'
import { useCollaborationStore } from '@/store/collaborationStore'
import { SIMULATED_USERS, type ActivityAction } from '@/types'

const actionIcons: Record<ActivityAction, typeof ArrowRight> = {
  card_moved: ArrowRight,
  card_created: Plus,
  card_updated: Edit3,
  card_deleted: Trash2,
  column_created: Plus,
  column_renamed: Edit3,
  column_deleted: Trash2,
  column_reordered: Columns,
}

const actionColors: Record<ActivityAction, string> = {
  card_moved: 'var(--color-accent)',
  card_created: 'var(--color-success)',
  card_updated: 'var(--color-warning)',
  card_deleted: 'var(--color-danger)',
  column_created: 'var(--color-success)',
  column_renamed: 'var(--color-warning)',
  column_deleted: 'var(--color-danger)',
  column_reordered: 'var(--color-accent)',
}

export const ActivityFeed = memo(function ActivityFeed() {
  const activities = useCollaborationStore((s) => s.activities)

  return (
    <div className="h-full flex flex-col">
      <h3
        className="text-sm font-semibold px-4 py-3 border-b"
        style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
      >
        Activity Feed
      </h3>

      <div
        className="flex-1 overflow-y-auto"
        role="log"
        aria-label="Activity feed"
        aria-live="polite"
      >
        {activities.length === 0 ? (
          <div className="text-center py-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>
            No activity yet
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
            {activities.map((activity) => {
              const user = SIMULATED_USERS.find((u) => u.id === activity.userId)
              const Icon = actionIcons[activity.action]
              const color = actionColors[activity.action]

              return (
                <div key={activity.id} className="px-4 py-3 flex gap-3">
                  <div
                    className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-0.5"
                    style={{ backgroundColor: `${color}15` }}
                  >
                    <Icon size={12} style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-primary)' }}>
                      <span className="font-semibold" style={{ color: user?.color }}>
                        {user?.name || 'Unknown'}
                      </span>
                      {' '}{activity.details}
                    </p>
                    <p className="text-[11px] font-medium truncate" style={{ color: 'var(--color-text-secondary)' }}>
                      {activity.target}
                    </p>
                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                      {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
})
