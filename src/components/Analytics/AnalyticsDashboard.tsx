import { memo, useMemo } from 'react'
import { BarChart3, Clock, AlertTriangle, Users } from 'lucide-react'
import { useBoardStore } from '@/store/boardStore'
import { SIMULATED_USERS, DEFAULT_LABELS } from '@/types'

export const AnalyticsDashboard = memo(function AnalyticsDashboard() {
  const board = useBoardStore((s) => s.board)

  // Cards per column
  const cardsPerColumn = useMemo(() => {
    return board.columnOrder.map((colId) => {
      const col = board.columns[colId]
      return { id: colId, title: col?.title || '', count: col?.cardIds.length || 0 }
    })
  }, [board])

  const maxCards = Math.max(...cardsPerColumn.map((c) => c.count), 1)

  // WIP violations
  const wipViolations = useMemo(() => {
    return board.columnOrder
      .map((colId) => board.columns[colId])
      .filter((col) => col && col.wipLimit > 0 && col.cardIds.length > col.wipLimit)
      .map((col) => ({
        title: col.title,
        count: col.cardIds.length,
        limit: col.wipLimit,
        excess: col.cardIds.length - col.wipLimit,
      }))
  }, [board])

  // Assignee workload
  const assigneeWorkload = useMemo(() => {
    const workload: Record<string, number> = {}
    Object.values(board.cards).forEach((card) => {
      if (card.assignee) {
        workload[card.assignee.id] = (workload[card.assignee.id] || 0) + 1
      }
    })
    return SIMULATED_USERS.map((user) => ({
      user,
      count: workload[user.id] || 0,
    })).sort((a, b) => b.count - a.count)
  }, [board.cards])

  const maxWorkload = Math.max(...assigneeWorkload.map((w) => w.count), 1)

  // Priority distribution
  const priorityDist = useMemo(() => {
    const dist: Record<string, number> = { P0: 0, P1: 0, P2: 0, P3: 0, P4: 0 }
    Object.values(board.cards).forEach((card) => {
      dist[card.priority] = (dist[card.priority] || 0) + 1
    })
    return dist
  }, [board.cards])

  // Label distribution
  const labelDist = useMemo(() => {
    const dist: Record<string, number> = {}
    Object.values(board.cards).forEach((card) => {
      card.labels.forEach((labelId) => {
        dist[labelId] = (dist[labelId] || 0) + 1
      })
    })
    return DEFAULT_LABELS.map((label) => ({
      label,
      count: dist[label.id] || 0,
    })).sort((a, b) => b.count - a.count)
  }, [board.cards])

  // Cycle time estimation (cards in "Done" column)
  const cycleTimeStats = useMemo(() => {
    const doneColumn = Object.values(board.columns).find((col) =>
      col.title.toLowerCase() === 'done'
    )
    if (!doneColumn) return null

    const doneTimes = doneColumn.cardIds
      .map((id) => board.cards[id])
      .filter(Boolean)
      .map((card) => {
        const created = new Date(card.createdAt).getTime()
        const updated = new Date(card.updatedAt).getTime()
        return (updated - created) / (1000 * 60 * 60) // hours
      })

    if (doneTimes.length === 0) return null

    const avg = doneTimes.reduce((a, b) => a + b, 0) / doneTimes.length
    const min = Math.min(...doneTimes)
    const max = Math.max(...doneTimes)

    return { avg: avg.toFixed(1), min: min.toFixed(1), max: max.toFixed(1), count: doneTimes.length }
  }, [board])

  const totalCards = Object.keys(board.cards).length

  return (
    <div className="h-full flex flex-col overflow-y-auto">
      <h3
        className="text-sm font-semibold px-4 py-3 border-b sticky top-0 z-10"
        style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', backgroundColor: 'var(--color-bg-card)' }}
      >
        Board Analytics
      </h3>

      <div className="p-4 space-y-6">
        {/* Summary stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
            <div className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{totalCards}</div>
            <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Total Cards</div>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
            <div className="text-2xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{board.columnOrder.length}</div>
            <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Columns</div>
          </div>
        </div>

        {/* Cards per column chart */}
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
            <BarChart3 size={12} /> Cards per Column
          </h4>
          <div className="space-y-2">
            {cardsPerColumn.map(({ id, title, count }) => (
              <div key={id} className="flex items-center gap-2">
                <span className="text-xs w-20 truncate text-right" style={{ color: 'var(--color-text-secondary)' }}>{title}</span>
                <div className="flex-1 h-5 rounded" style={{ backgroundColor: 'var(--color-border)' }}>
                  <div
                    className="h-full rounded transition-all flex items-center justify-end pr-1"
                    style={{
                      width: `${Math.max((count / maxCards) * 100, 2)}%`,
                      backgroundColor: 'var(--color-accent)',
                    }}
                  >
                    <span className="text-[10px] text-white font-medium">{count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assignee workload heatmap */}
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
            <Users size={12} /> Assignee Workload
          </h4>
          <div className="space-y-2">
            {assigneeWorkload.map(({ user, count }) => (
              <div key={user.id} className="flex items-center gap-2">
                <span className="text-xs w-20 truncate text-right flex items-center justify-end gap-1" style={{ color: 'var(--color-text-secondary)' }}>
                  <span>{user.avatar}</span>
                  <span>{user.name.split(' ')[0]}</span>
                </span>
                <div className="flex-1 h-5 rounded" style={{ backgroundColor: 'var(--color-border)' }}>
                  <div
                    className="h-full rounded transition-all flex items-center justify-end pr-1"
                    style={{
                      width: `${Math.max((count / maxWorkload) * 100, 2)}%`,
                      backgroundColor: user.color,
                    }}
                  >
                    <span className="text-[10px] text-white font-medium">{count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority distribution */}
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
            <AlertTriangle size={12} /> Priority Distribution
          </h4>
          <div className="flex gap-2">
            {Object.entries(priorityDist).map(([priority, count]) => {
              const colors: Record<string, string> = {
                P0: '#dc2626', P1: '#ea580c', P2: '#f59e0b', P3: '#3b82f6', P4: '#94a3b8'
              }
              return (
                <div key={priority} className="flex-1 text-center p-2 rounded-lg" style={{ backgroundColor: `${colors[priority]}15` }}>
                  <div className="text-lg font-bold" style={{ color: colors[priority] }}>{count}</div>
                  <div className="text-[10px] font-medium" style={{ color: colors[priority] }}>{priority}</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Label usage */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
            Label Usage
          </h4>
          <div className="flex flex-wrap gap-2">
            {labelDist.map(({ label, count }) => (
              <div
                key={label.id}
                className="flex items-center gap-1 px-2 py-1 rounded-full text-xs"
                style={{ backgroundColor: `${label.color}15`, color: label.color }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: label.color }} />
                {label.name}: {count}
              </div>
            ))}
          </div>
        </div>

        {/* WIP violations */}
        {wipViolations.length > 0 && (
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-danger)' }}>
              <AlertTriangle size={12} /> WIP Violations
            </h4>
            <div className="space-y-2">
              {wipViolations.map((v) => (
                <div
                  key={v.title}
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-xs"
                  style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: 'var(--color-danger)' }}
                >
                  <span className="font-medium">{v.title}</span>
                  <span>{v.count}/{v.limit} (+{v.excess})</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cycle time */}
        {cycleTimeStats && (
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-text-muted)' }}>
              <Clock size={12} /> Cycle Time (To Do → Done)
            </h4>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded-lg text-center" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
                <div className="text-sm font-bold" style={{ color: 'var(--color-success)' }}>{cycleTimeStats.min}h</div>
                <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>Min</div>
              </div>
              <div className="p-2 rounded-lg text-center" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
                <div className="text-sm font-bold" style={{ color: 'var(--color-accent)' }}>{cycleTimeStats.avg}h</div>
                <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>Avg</div>
              </div>
              <div className="p-2 rounded-lg text-center" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
                <div className="text-sm font-bold" style={{ color: 'var(--color-warning)' }}>{cycleTimeStats.max}h</div>
                <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>Max</div>
              </div>
            </div>
            <p className="text-[10px] mt-1 text-center" style={{ color: 'var(--color-text-muted)' }}>
              Based on {cycleTimeStats.count} completed cards
            </p>
          </div>
        )}
      </div>
    </div>
  )
})
