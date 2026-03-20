import { useEffect, useRef } from 'react'
import { Board } from '@/components/Board/Board'
import { Header } from '@/components/Header/Header'
import { CardDetail } from '@/components/Card/CardDetail'
import { ActivityFeed } from '@/components/Collaboration/ActivityFeed'
import { AnalyticsDashboard } from '@/components/Analytics/AnalyticsDashboard'
import { PerformanceDashboard } from '@/components/Performance/PerformanceDashboard'
import { useBoardStore } from '@/store/boardStore'
import { useUIStore } from '@/store/uiStore'
import { useCollaborationStore } from '@/store/collaborationStore'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { useTheme } from '@/hooks/useTheme'
import { usePerformanceMetrics } from '@/hooks/usePerformanceMetrics'
import { generateSeedData, generateMinimalSeedData } from '@/services/seedData'
import simulatedUserService from '@/services/simulatedUsers'
import eventBus from '@/services/eventBus'

export default function App() {
  const initBoard = useBoardStore((s) => s.initBoard)
  const applyRemoteCardMove = useBoardStore((s) => s.applyRemoteCardMove)
  const applyRemoteCardCreate = useBoardStore((s) => s.applyRemoteCardCreate)
  const applyRemoteCardUpdate = useBoardStore((s) => s.applyRemoteCardUpdate)
  const sidePanel = useUIStore((s) => s.sidePanel)
  const isSimulationRunning = useUIStore((s) => s.isSimulationRunning)
  const isPerformanceMode = useUIStore((s) => s.isPerformanceMode)
  const initPresences = useCollaborationStore((s) => s.initPresences)
  const addActivity = useCollaborationStore((s) => s.addActivity)
  const updatePresence = useCollaborationStore((s) => s.updatePresence)
  const addConflict = useCollaborationStore((s) => s.addConflict)
  const { markLoadComplete, trackRender } = usePerformanceMetrics()
  const initializedRef = useRef(false)

  useTheme()
  useKeyboardShortcuts()

  // Track renders
  useEffect(() => {
    trackRender()
  })

  // Initialize board
  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true

    const board = isPerformanceMode ? generateSeedData() : generateMinimalSeedData()
    initBoard(board)
    initPresences()

    requestAnimationFrame(() => {
      markLoadComplete()
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Handle performance mode toggle
  useEffect(() => {
    if (!initializedRef.current) return
    const board = isPerformanceMode ? generateSeedData() : generateMinimalSeedData()
    initBoard(board)
    initPresences()
  }, [isPerformanceMode, initBoard, initPresences])

  // Handle simulation toggle
  useEffect(() => {
    if (isSimulationRunning) {
      const board = useBoardStore.getState().board
      simulatedUserService.start(board)
    } else {
      simulatedUserService.stop()
    }
    return () => { simulatedUserService.stop() }
  }, [isSimulationRunning])

  // Listen for real-time events from event bus
  useEffect(() => {
    const handleCardMoved = (data: import('@/services/eventBus').CardMovedPayload) => {
      if (data.userId === 'user-1') return

      const board = useBoardStore.getState().board
      const card = board.cards[data.cardId]
      if (!card) return

      const fromCol = board.columns[data.fromColumnId]
      const toCol = board.columns[data.toColumnId]

      applyRemoteCardMove(data.cardId, data.toColumnId, data.toPosition, data.userId)

      addActivity({
        userId: data.userId,
        action: 'card_moved',
        target: card.title,
        details: `moved from ${fromCol?.title || '?'} to ${toCol?.title || '?'}`,
      })
    }

    const handleCardCreated = (data: import('@/services/eventBus').CardCreatedPayload) => {
      if (data.userId === 'user-1') return
      applyRemoteCardCreate(data.card)

      addActivity({
        userId: data.userId,
        action: 'card_created',
        target: data.card.title,
        details: 'created a new card',
      })
    }

    const handleCardUpdated = (data: import('@/services/eventBus').CardUpdatedPayload) => {
      if (data.userId === 'user-1') return
      applyRemoteCardUpdate(data.card.id, data.card)

      addActivity({
        userId: data.userId,
        action: 'card_updated',
        target: data.card.title,
        details: 'updated card',
      })
    }

    const handlePresenceUpdate = (data: import('@/services/eventBus').PresenceUpdatePayload) => {
      updatePresence(data.presence.userId, data.presence)
    }

    const handleConflict = (data: import('@/services/eventBus').ConflictDetectedPayload) => {
      addConflict({
        cardId: data.conflict.cardId,
        cardTitle: data.conflict.cardTitle,
        localAction: data.conflict.localAction,
        remoteAction: data.conflict.remoteAction,
        remoteUserId: data.conflict.remoteUserId,
      })
    }

    eventBus.on('card_moved', handleCardMoved)
    eventBus.on('card_created', handleCardCreated)
    eventBus.on('card_updated', handleCardUpdated)
    eventBus.on('presence_update', handlePresenceUpdate)
    eventBus.on('conflict_detected', handleConflict)

    return () => {
      eventBus.off('card_moved', handleCardMoved)
      eventBus.off('card_created', handleCardCreated)
      eventBus.off('card_updated', handleCardUpdated)
      eventBus.off('presence_update', handlePresenceUpdate)
      eventBus.off('conflict_detected', handleConflict)
    }
  }, [applyRemoteCardMove, applyRemoteCardCreate, applyRemoteCardUpdate, addActivity, updatePresence, addConflict])

  return (
    <div className="h-screen flex flex-col" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      <Header />

      <div className="flex flex-1 overflow-hidden" id="board-content">
        {/* Main board area */}
        <div className="flex-1 overflow-hidden">
          <Board />
        </div>

        {/* Side panel */}
        {sidePanel && (
          <aside
            className="w-80 flex-shrink-0 border-l overflow-hidden"
            style={{
              borderColor: 'var(--color-border)',
              backgroundColor: 'var(--color-bg-card)',
            }}
            role="complementary"
            aria-label={`${sidePanel} panel`}
          >
            {sidePanel === 'activity' && <ActivityFeed />}
            {sidePanel === 'analytics' && <AnalyticsDashboard />}
            {sidePanel === 'performance' && <PerformanceDashboard />}
          </aside>
        )}
      </div>

      {/* Card detail modal */}
      <CardDetail />

      {/* ARIA live region for announcements */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        id="announcements"
      />
    </div>
  )
}
