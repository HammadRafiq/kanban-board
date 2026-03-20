import { memo } from 'react'
import { Activity, Cpu, HardDrive, Zap, Timer } from 'lucide-react'
import { usePerformanceStore } from '@/store/performanceStore'
import { useBoardStore } from '@/store/boardStore'

export const PerformanceDashboard = memo(function PerformanceDashboard() {
  const metrics = usePerformanceStore((s) => s.metrics)
  const board = useBoardStore((s) => s.board)

  const totalCards = Object.keys(board.cards).length
  const totalColumns = board.columnOrder.length

  // Scoring thresholds — tuned for 500+ card scenarios
  const fpsScore = metrics.fps >= 50 ? 'good' : metrics.fps >= 30 ? 'warning' : 'bad'
  const loadScore = metrics.initialLoadTime < 2000 ? 'good' : metrics.initialLoadTime < 4000 ? 'warning' : 'bad'
  const memoryScore = metrics.memoryUsage < 150 ? 'good' : metrics.memoryUsage < 300 ? 'warning' : 'bad'

  const scoreColors = {
    good: 'var(--color-success)',
    warning: 'var(--color-warning)',
    bad: 'var(--color-danger)',
  }

  const overallScore = [fpsScore, loadScore, memoryScore].filter((s) => s === 'good').length

  return (
    <div className="h-full flex flex-col overflow-y-auto">
      <h3
        className="text-sm font-semibold px-4 py-3 border-b sticky top-0 z-10"
        style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', backgroundColor: 'var(--color-bg-card)' }}
      >
        Performance Dashboard
      </h3>

      <div className="p-4 space-y-5">
        {/* Overall score */}
        <div className="text-center p-4 rounded-xl" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
          <div
            className="text-4xl font-bold"
            style={{ color: overallScore >= 2 ? 'var(--color-success)' : overallScore >= 1 ? 'var(--color-warning)' : 'var(--color-danger)' }}
          >
            {overallScore}/3
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Performance Score
          </div>
        </div>

        {/* Board scale */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
            <div className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{totalCards}</div>
            <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>Cards Rendered</div>
          </div>
          <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
            <div className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{totalColumns}</div>
            <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>Columns</div>
          </div>
        </div>

        {/* FPS */}
        <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Activity size={14} style={{ color: scoreColors[fpsScore] }} />
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>FPS</span>
            </div>
            <span className="text-lg font-bold" style={{ color: scoreColors[fpsScore] }}>{metrics.fps}</span>
          </div>
          <div className="h-2 rounded-full" style={{ backgroundColor: 'var(--color-border)' }}>
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min((metrics.fps / 60) * 100, 100)}%`,
                backgroundColor: scoreColors[fpsScore],
              }}
            />
          </div>
          <div className="text-[10px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Target: 60fps | {fpsScore === 'good' ? 'Smooth' : fpsScore === 'warning' ? 'Acceptable' : 'Needs optimization'}
          </div>
        </div>

        {/* Initial Load Time */}
        <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Zap size={14} style={{ color: scoreColors[loadScore] }} />
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>Initial Load</span>
            </div>
            <span className="text-lg font-bold" style={{ color: scoreColors[loadScore] }}>{metrics.initialLoadTime}ms</span>
          </div>
          <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
            Target: {'<'}2000ms | {loadScore === 'good' ? 'Fast' : loadScore === 'warning' ? 'Acceptable' : 'Slow'}
          </div>
        </div>

        {/* Interaction time */}
        <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Timer size={14} style={{ color: 'var(--color-accent)' }} />
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>Last Interaction</span>
            </div>
            <span className="text-lg font-bold" style={{ color: 'var(--color-accent)' }}>{metrics.lastInteractionTime}ms</span>
          </div>
          <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
            Interaction-to-paint time
          </div>
        </div>

        {/* Memory */}
        <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <HardDrive size={14} style={{ color: scoreColors[memoryScore] }} />
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>Memory Usage</span>
            </div>
            <span className="text-lg font-bold" style={{ color: scoreColors[memoryScore] }}>{metrics.memoryUsage}MB</span>
          </div>
          <div className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
            JS Heap Size | {memoryScore === 'good' ? 'Efficient' : memoryScore === 'warning' ? 'Moderate' : 'High'}
          </div>
        </div>

        {/* Render count */}
        <div className="p-3 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu size={14} style={{ color: 'var(--color-text-muted)' }} />
              <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>Render Count</span>
            </div>
            <span className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>{metrics.renderCount}</span>
          </div>
        </div>

        {/* Optimizations info */}
        <div className="p-3 rounded-lg" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
          <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--color-text-secondary)' }}>
            Active Optimizations
          </h4>
          <ul className="text-[11px] space-y-1" style={{ color: 'var(--color-text-muted)' }}>
            <li>• Virtual scrolling for columns with 15+ cards</li>
            <li>• React.memo on Card and Column components</li>
            <li>• Zustand selector subscriptions (render isolation)</li>
            <li>• Metrics tracked in separate store (zero App re-renders)</li>
            <li>• Debounced search filtering</li>
            <li>• CSS transforms for drag performance</li>
          </ul>
        </div>
      </div>
    </div>
  )
})
