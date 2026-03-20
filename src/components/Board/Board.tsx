import { useCallback, useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { useBoardStore } from '@/store/boardStore'
import { useUIStore } from '@/store/uiStore'
import { useUndoStore } from '@/store/undoStore'
import { useCollaborationStore } from '@/store/collaborationStore'
import { ColumnComponent } from './ColumnComponent'
import { CardComponent } from '@/components/Card/CardComponent'
import type { Card, Column } from '@/types'
import { nanoid } from 'nanoid'

export function Board() {
  const board = useBoardStore((s) => s.board)
  const moveCard = useBoardStore((s) => s.moveCard)
  const reorderColumns = useBoardStore((s) => s.reorderColumns)
  const addColumn = useBoardStore((s) => s.addColumn)
  const isCreatingColumn = useUIStore((s) => s.isCreatingColumn)
  const setIsCreatingColumn = useUIStore((s) => s.setIsCreatingColumn)
  const execute = useUndoStore((s) => s.execute)
  const addActivity = useCollaborationStore((s) => s.addActivity)

  const [activeItem, setActiveItem] = useState<{ type: 'card' | 'column'; data: Card | Column } | null>(null)
  const [newColumnTitle, setNewColumnTitle] = useState('')

  // Configure sensors for both pointer and keyboard
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Memoize columns with their cards
  const columnsWithCards = useMemo(() => {
    return board.columnOrder.map((colId) => {
      const column = board.columns[colId]
      if (!column) return null
      const cards = column.cardIds
        .map((cardId) => board.cards[cardId])
        .filter(Boolean)
        .sort((a, b) => a.position - b.position)
      return { column, cards }
    }).filter(Boolean) as { column: Column; cards: Card[] }[]
  }, [board])

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event
    const data = active.data.current

    if (data?.type === 'card') {
      setActiveItem({ type: 'card', data: data.card })
    } else if (data?.type === 'column') {
      setActiveItem({ type: 'column', data: data.column })
    }
  }, [])

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return

    const activeData = active.data.current
    const overData = over.data.current

    // Only handle card-over-column scenarios for cross-column moves
    if (activeData?.type === 'card' && overData?.type === 'column') {
      const activeCard = activeData.card as Card
      const overColumn = overData.column as Column

      if (activeCard.columnId !== overColumn.id) {
        moveCard(activeCard.id, overColumn.id, overColumn.cardIds.length)
      }
    }
  }, [moveCard])

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    setActiveItem(null)

    if (!over) return

    const activeData = active.data.current
    const overData = over.data.current

    // Column reordering
    if (activeData?.type === 'column' && overData?.type === 'column') {
      const oldOrder = [...board.columnOrder]
      const activeIndex = oldOrder.indexOf(active.id as string)
      const overIndex = oldOrder.indexOf(over.id as string)

      if (activeIndex !== overIndex) {
        const newOrder = [...oldOrder]
        newOrder.splice(activeIndex, 1)
        newOrder.splice(overIndex, 0, active.id as string)

        execute({
          id: nanoid(),
          type: 'REORDER_COLUMNS',
          timestamp: new Date().toISOString(),
          description: 'Reorder columns',
          execute: () => reorderColumns(newOrder),
          undo: () => reorderColumns(oldOrder),
        })
        addActivity({ userId: 'user-1', action: 'column_reordered', target: 'columns', details: 'reordered columns' })
      }
      return
    }

    // Card moved to another card (within same or different column)
    if (activeData?.type === 'card') {
      const activeCard = activeData.card as Card

      if (overData?.type === 'card') {
        const overCard = overData.card as Card
        const overColumn = board.columns[overCard.columnId]
        if (!overColumn) return

        const overIndex = overColumn.cardIds.indexOf(overCard.id)
        if (overIndex === -1) return

        const fromColumnId = activeCard.columnId
        const fromColumnTitle = board.columns[fromColumnId]?.title || fromColumnId

        // Only execute if actually moved
        if (activeCard.columnId !== overCard.columnId || activeCard.position !== overIndex) {
          const oldColumnId = activeCard.columnId
          const oldPosition = activeCard.position

          execute({
            id: nanoid(),
            type: 'MOVE_CARD',
            timestamp: new Date().toISOString(),
            description: `Move "${activeCard.title}" to ${overColumn.title}`,
            execute: () => moveCard(activeCard.id, overCard.columnId, overIndex),
            undo: () => moveCard(activeCard.id, oldColumnId, oldPosition),
          })

          if (fromColumnId !== overCard.columnId) {
            addActivity({
              userId: 'user-1',
              action: 'card_moved',
              target: activeCard.title,
              details: `moved from ${fromColumnTitle} to ${overColumn.title}`,
            })
          }
        }
      } else if (overData?.type === 'column') {
        // Card dropped on empty area of column - already handled in dragOver
        const overColumn = overData.column as Column
        const fromColumnId = activeCard.columnId
        if (fromColumnId !== overColumn.id) {
          const fromColumnTitle = board.columns[fromColumnId]?.title || fromColumnId
          addActivity({
            userId: 'user-1',
            action: 'card_moved',
            target: activeCard.title,
            details: `moved from ${fromColumnTitle} to ${overColumn.title}`,
          })
        }
      }
    }
  }, [board, moveCard, reorderColumns, execute, addActivity])

  const handleAddColumn = useCallback(() => {
    if (!newColumnTitle.trim()) return
    const title = newColumnTitle.trim()
    let createdColId = ''

    execute({
      id: nanoid(),
      type: 'CREATE_COLUMN',
      timestamp: new Date().toISOString(),
      description: `Create column "${title}"`,
      execute: () => {
        const col = addColumn(title)
        createdColId = col.id
      },
      undo: () => {
        if (createdColId) useBoardStore.getState().deleteColumn(createdColId)
      },
    })
    addActivity({ userId: 'user-1', action: 'column_created', target: title, details: 'created new column' })
    setNewColumnTitle('')
    setIsCreatingColumn(false)
  }, [newColumnTitle, addColumn, execute, addActivity, setIsCreatingColumn])

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div
        className="flex gap-4 p-4 overflow-x-auto h-full"
        role="main"
        aria-label="Kanban board"
      >
        <SortableContext
          items={board.columnOrder}
          strategy={horizontalListSortingStrategy}
        >
          {columnsWithCards.map(({ column, cards }) => (
            <ColumnComponent key={column.id} column={column} cards={cards} />
          ))}
        </SortableContext>

        {/* Add column button */}
        {isCreatingColumn ? (
          <div
            className="flex flex-col w-72 flex-shrink-0 rounded-xl p-3 space-y-2"
            style={{ backgroundColor: 'var(--color-bg-column)' }}
          >
            <input
              autoFocus
              value={newColumnTitle}
              onChange={(e) => setNewColumnTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddColumn()
                if (e.key === 'Escape') setIsCreatingColumn(false)
              }}
              placeholder="Column title..."
              className="w-full text-sm px-3 py-2 border rounded-lg"
              style={{
                backgroundColor: 'var(--color-bg-card)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
              aria-label="New column title"
            />
            <div className="flex gap-2">
              <button
                onClick={handleAddColumn}
                disabled={!newColumnTitle.trim()}
                className="flex-1 text-sm py-1.5 rounded-lg text-white disabled:opacity-40"
                style={{ backgroundColor: 'var(--color-accent)' }}
              >
                Add Column
              </button>
              <button
                onClick={() => setIsCreatingColumn(false)}
                className="px-3 text-sm py-1.5 rounded-lg border"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsCreatingColumn(true)}
            className="flex items-center gap-2 w-72 flex-shrink-0 px-4 py-3 rounded-xl text-sm transition-colors hover:bg-black/5 dark:hover:bg-white/5 border border-dashed"
            style={{
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
            aria-label="Add new column"
          >
            <Plus size={16} />
            Add Column
          </button>
        )}
      </div>

      {/* Drag overlay */}
      <DragOverlay dropAnimation={null}>
        {activeItem?.type === 'card' && (
          <CardComponent card={activeItem.data as Card} isDragOverlay />
        )}
        {activeItem?.type === 'column' && (
          <div className="drag-overlay">
            <ColumnComponent
              column={activeItem.data as Column}
              cards={[]}
              isDragOverlay
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
