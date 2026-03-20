import { memo, useMemo } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Calendar, MessageSquare, CheckSquare, GripVertical } from 'lucide-react'
import { format, isPast, isToday } from 'date-fns'
import type { Card } from '@/types'
import { PRIORITY_CONFIG, DEFAULT_LABELS } from '@/types'
import { useUIStore } from '@/store/uiStore'
import { useCollaborationStore } from '@/store/collaborationStore'
import { SIMULATED_USERS } from '@/types'

interface CardComponentProps {
  card: Card
  isDragOverlay?: boolean
}

export const CardComponent = memo(function CardComponent({ card, isDragOverlay }: CardComponentProps) {
  const openCardDetail = useUIStore((s) => s.openCardDetail)
  const presences = useCollaborationStore((s) => s.presences)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: 'card', card },
    disabled: isDragOverlay,
  })

  const priorityConfig = PRIORITY_CONFIG[card.priority]

  const cardLabels = useMemo(
    () => DEFAULT_LABELS.filter((l) => card.labels.includes(l.id)),
    [card.labels]
  )

  const subTaskProgress = useMemo(() => {
    if (card.subTasks.length === 0) return null
    const completed = card.subTasks.filter((st) => st.completed).length
    return { completed, total: card.subTasks.length, percent: Math.round((completed / card.subTasks.length) * 100) }
  }, [card.subTasks])

  const dueStatus = useMemo(() => {
    if (!card.dueDate) return null
    const date = new Date(card.dueDate)
    if (isToday(date)) return 'today'
    if (isPast(date)) return 'overdue'
    return 'upcoming'
  }, [card.dueDate])

  // Check if any remote user is viewing this card
  const viewingUsers = useMemo(() => {
    return Object.values(presences)
      .filter((p) => p.viewingCardId === card.id && p.userId !== 'user-1')
      .map((p) => SIMULATED_USERS.find((u) => u.id === p.userId))
      .filter(Boolean)
  }, [presences, card.id])

  return (
    <div
      ref={setNodeRef}
      className={`group relative rounded-lg border p-3 cursor-pointer transition-shadow hover:shadow-md ${
        isDragOverlay ? 'drag-overlay' : ''
      } ${isDragging ? 'z-50' : ''}`}
      {...attributes}
      onClick={() => !isDragging && openCardDetail(card.id)}
      role="article"
      aria-label={`Card: ${card.title}, Priority: ${card.priority}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openCardDetail(card.id)
        }
      }}
      data-card-id={card.id}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        backgroundColor: 'var(--color-bg-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Drag handle */}
      <div
        {...listeners}
        className="absolute top-2 right-2 p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
        aria-label="Drag to reorder card"
        role="button"
        tabIndex={0}
      >
        <GripVertical size={14} style={{ color: 'var(--color-text-muted)' }} />
      </div>

      {/* Viewing users indicator */}
      {viewingUsers.length > 0 && (
        <div className="absolute -top-2 -right-2 flex -space-x-1">
          {viewingUsers.map((user) => (
            <div
              key={user!.id}
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] border-2"
              style={{ backgroundColor: user!.color, borderColor: 'var(--color-bg-card)' }}
              title={`${user!.name} is viewing`}
            >
              {user!.avatar}
            </div>
          ))}
        </div>
      )}

      {/* Priority indicator */}
      <div className="flex items-center gap-2 mb-1.5">
        <span
          className="text-[10px] font-bold px-1.5 py-0.5 rounded"
          style={{ color: priorityConfig.color, backgroundColor: `${priorityConfig.color}15` }}
        >
          {card.priority}
        </span>
        {/* Labels */}
        {cardLabels.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {cardLabels.map((label) => (
              <span
                key={label.id}
                className="w-6 h-1.5 rounded-full"
                style={{ backgroundColor: label.color }}
                title={label.name}
              />
            ))}
          </div>
        )}
      </div>

      {/* Title */}
      <h3 className="text-sm font-medium leading-snug pr-6" style={{ color: 'var(--color-text-primary)' }}>
        {card.title}
      </h3>

      {/* Description preview */}
      {card.description && (
        <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--color-text-muted)' }}>
          {card.description.replace(/[#*_`]/g, '').slice(0, 80)}
        </p>
      )}

      {/* Sub-task progress */}
      {subTaskProgress && (
        <div className="mt-2">
          <div className="flex items-center gap-1.5">
            <CheckSquare size={12} style={{ color: 'var(--color-text-muted)' }} />
            <div className="flex-1 h-1.5 rounded-full" style={{ backgroundColor: 'var(--color-border)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${subTaskProgress.percent}%`,
                  backgroundColor: subTaskProgress.percent === 100 ? 'var(--color-success)' : 'var(--color-accent)',
                }}
              />
            </div>
            <span className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
              {subTaskProgress.completed}/{subTaskProgress.total}
            </span>
          </div>
        </div>
      )}

      {/* Footer: assignee, due date, comments */}
      <div className="flex items-center justify-between mt-2.5 pt-2" style={{ borderTop: `1px solid var(--color-border)` }}>
        <div className="flex items-center gap-2">
          {/* Due date */}
          {card.dueDate && (
            <span
              className={`flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded ${
                dueStatus === 'overdue' ? 'font-semibold' : ''
              }`}
              style={{
                color: dueStatus === 'overdue' ? 'var(--color-danger)' : dueStatus === 'today' ? 'var(--color-warning)' : 'var(--color-text-muted)',
                backgroundColor: dueStatus === 'overdue' ? 'rgba(239,68,68,0.1)' : dueStatus === 'today' ? 'rgba(245,158,11,0.1)' : 'transparent',
              }}
            >
              <Calendar size={10} />
              {format(new Date(card.dueDate), 'MMM d')}
            </span>
          )}

          {/* Description indicator */}
          {card.description && (
            <MessageSquare size={12} style={{ color: 'var(--color-text-muted)' }} />
          )}
        </div>

        {/* Assignee */}
        {card.assignee && (
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center text-xs border"
            style={{ backgroundColor: `${card.assignee.color}20`, borderColor: card.assignee.color }}
            title={card.assignee.name}
          >
            {card.assignee.avatar}
          </div>
        )}
      </div>
    </div>
  )
})
