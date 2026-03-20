import {
  Undo2, Redo2, Users, BarChart3, Activity, Gauge, Play, Square,
} from 'lucide-react'
import { SearchFilter } from '@/components/Common/SearchFilter'
import { ThemeToggle } from '@/components/Common/ThemeToggle'
import { PresenceIndicators } from '@/components/Collaboration/PresenceIndicators'
import { useUndoStore } from '@/store/undoStore'
import { useUIStore } from '@/store/uiStore'

export function Header() {
  const undo = useUndoStore((s) => s.undo)
  const redo = useUndoStore((s) => s.redo)
  const canUndo = useUndoStore((s) => s.canUndo)
  const canRedo = useUndoStore((s) => s.canRedo)
  const sidePanel = useUIStore((s) => s.sidePanel)
  const setSidePanel = useUIStore((s) => s.setSidePanel)
  const isSimulationRunning = useUIStore((s) => s.isSimulationRunning)
  const setSimulationRunning = useUIStore((s) => s.setSimulationRunning)
  const isPerformanceMode = useUIStore((s) => s.isPerformanceMode)
  const setPerformanceMode = useUIStore((s) => s.setPerformanceMode)

  return (
    <header
      className="flex flex-wrap items-center gap-3 px-4 py-3 border-b"
      style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-card)' }}
    >
      {/* Skip link for accessibility */}
      <a href="#board-content" className="skip-link">
        Skip to board
      </a>

      {/* Title */}
      <h1 className="text-lg font-bold mr-2" style={{ color: 'var(--color-text-primary)' }}>
        Kanban Board
      </h1>

      {/* Presence */}
      <PresenceIndicators />

      {/* Spacer */}
      <div className="flex-1" />

      {/* Search & Filter */}
      <div className="order-last w-full lg:order-none lg:w-auto lg:flex-1 lg:max-w-md">
        <SearchFilter />
      </div>

      <div className="flex items-center gap-1">
        {/* Undo/Redo */}
        <button
          onClick={() => canUndo() && undo()}
          disabled={!canUndo()}
          className="p-2 rounded-lg transition-colors disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--color-text-secondary)' }}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 size={16} />
        </button>
        <button
          onClick={() => canRedo() && redo()}
          disabled={!canRedo()}
          className="p-2 rounded-lg transition-colors disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--color-text-secondary)' }}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <Redo2 size={16} />
        </button>

        <div className="w-px h-6 mx-1" style={{ backgroundColor: 'var(--color-border)' }} />

        {/* Simulate second user button */}
        <button
          onClick={() => setSimulationRunning(!isSimulationRunning)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
            isSimulationRunning ? 'ring-2' : ''
          }`}
          style={{
            borderColor: isSimulationRunning ? 'var(--color-success)' : 'var(--color-border)',
            color: isSimulationRunning ? 'var(--color-success)' : 'var(--color-text-secondary)',
            backgroundColor: isSimulationRunning ? 'rgba(34,197,94,0.1)' : 'transparent',
          }}
          title={isSimulationRunning ? 'Stop simulating users' : 'Simulate concurrent users'}
          aria-label={isSimulationRunning ? 'Stop simulation' : 'Start simulation'}
        >
          {isSimulationRunning ? <Square size={12} /> : <Play size={12} />}
          <Users size={14} />
          {isSimulationRunning ? 'Stop Sim' : 'Simulate Users'}
        </button>

        {/* Performance mode toggle */}
        <button
          onClick={() => setPerformanceMode(!isPerformanceMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
            isPerformanceMode ? 'ring-2' : ''
          }`}
          style={{
            borderColor: isPerformanceMode ? 'var(--color-warning)' : 'var(--color-border)',
            color: isPerformanceMode ? 'var(--color-warning)' : 'var(--color-text-secondary)',
            backgroundColor: isPerformanceMode ? 'rgba(245,158,11,0.1)' : 'transparent',
          }}
          title={isPerformanceMode ? 'Switch to minimal data' : 'Load 500+ cards (performance test)'}
          aria-label={isPerformanceMode ? 'Switch to minimal data' : 'Load performance test data'}
        >
          <Gauge size={14} />
          {isPerformanceMode ? '500+ Cards' : 'Perf Test'}
        </button>

        <div className="w-px h-6 mx-1" style={{ backgroundColor: 'var(--color-border)' }} />

        {/* Side panel toggles */}
        <button
          onClick={() => setSidePanel('activity')}
          className={`p-2 rounded-lg transition-colors ${sidePanel === 'activity' ? 'ring-2' : ''}`}
          style={{
            color: sidePanel === 'activity' ? 'var(--color-accent)' : 'var(--color-text-secondary)',

          }}
          title="Activity Feed"
          aria-label="Toggle activity feed"
          aria-pressed={sidePanel === 'activity'}
        >
          <Activity size={16} />
        </button>
        <button
          onClick={() => setSidePanel('analytics')}
          className={`p-2 rounded-lg transition-colors ${sidePanel === 'analytics' ? 'ring-2' : ''}`}
          style={{
            color: sidePanel === 'analytics' ? 'var(--color-accent)' : 'var(--color-text-secondary)',

          }}
          title="Analytics"
          aria-label="Toggle analytics"
          aria-pressed={sidePanel === 'analytics'}
        >
          <BarChart3 size={16} />
        </button>
        <button
          onClick={() => setSidePanel('performance')}
          className={`p-2 rounded-lg transition-colors ${sidePanel === 'performance' ? 'ring-2' : ''}`}
          style={{
            color: sidePanel === 'performance' ? 'var(--color-accent)' : 'var(--color-text-secondary)',

          }}
          title="Performance"
          aria-label="Toggle performance dashboard"
          aria-pressed={sidePanel === 'performance'}
        >
          <Gauge size={16} />
        </button>

        <div className="w-px h-6 mx-1" style={{ backgroundColor: 'var(--color-border)' }} />

        {/* Theme toggle */}
        <ThemeToggle />
      </div>
    </header>
  )
}
