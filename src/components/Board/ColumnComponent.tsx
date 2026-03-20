import { memo, useState, useRef, useCallback, useMemo } from 'react'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Plus, MoreHorizontal, Trash2, Edit3, GripVertical, AlertTriangle } from 'lucide-react'
import { useBoardStore } from '@/store/boardStore'
import { useUIStore } from '@/store/uiStore'
import { useUndoStore } from '@/store/undoStore'
import { useCollaborationStore } from '@/store/collaborationStore'
import { CardComponent } from '@/components/Card/CardComponent'
import type { Card, Column } from '@/types'
import { nanoid } from 'nanoid'

interface ColumnComponentProps {
  column: Column
  cards: Card[]
  isDragOverlay?: boolean
}

const CARD_HEIGHT = 140
const CARD_GAP = 8
const VIRTUALIZATION_THRESHOLD = 15

export const ColumnComponent = memo(function ColumnComponent({
  column,
  cards,
  isDragOverlay,
}: ColumnComponentProps) {
  const addCard = useBoardStore((s) => s.addCard)
  const renameColumn = useBoardStore((s) => s.renameColumn)
  const deleteColumn = useBoardStore((s) => s.deleteColumn)
  const setColumnWipLimit = useBoardStore((s) => s.setColumnWipLimit)
  const creatingCardInColumn = useUIStore((s) => s.creatingCardInColumn)
  const setCreatingCardInColumn = useUIStore((s) => s.setCreatingCardInColumn)
  const execute = useUndoStore((s) => s.execute)
  const addActivity = useCollaborationStore((s) => s.addActivity)
  const filters = useUIStore((s) => s.filters)

  const [showMenu, setShowMenu] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [newCardTitle, setNewCardTitle] = useState('')
  const [isEditingWip, setIsEditingWip] = useState(false)
  const [wipValue, setWipValue] = useState('')
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: { type: 'column', column },
    disabled: isDragOverlay,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  // Filter cards based on active filters
  const filteredCards = useMemo(() => {
    let result = cards
    if (filters.searchText) {
      const search = filters.searchText.toLowerCase()
      result = result.filter(
        (c) => c.title.toLowerCase().includes(search) || c.description.toLowerCase().includes(search)
      )
    }
    if (filters.assigneeIds.length > 0) {
      result = result.filter((c) => c.assignee && filters.assigneeIds.includes(c.assignee.id))
    }
    if (filters.labelIds.length > 0) {
      result = result.filter((c) => c.labels.some((l) => filters.labelIds.includes(l)))
    }
    if (filters.priorities.length > 0) {
      result = result.filter((c) => filters.priorities.includes(c.priority))
    }
    return result
  }, [cards, filters])

  const isWipExceeded = column.wipLimit > 0 && cards.length > column.wipLimit

  // Virtualization for large lists
  const useVirtualization = filteredCards.length > VIRTUALIZATION_THRESHOLD
  const virtualizer = useVirtualizer({
    count: filteredCards.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => CARD_HEIGHT + CARD_GAP,
    overscan: 5,
    enabled: useVirtualization,
  })

  const handleRename = useCallback(() => {
    if (!editTitle.trim()) return
    const oldTitle = column.title
    const colId = column.id
    execute({
      id: nanoid(),
      type: 'RENAME_COLUMN',
      timestamp: new Date().toISOString(),
      description: `Rename column "${oldTitle}" to "${editTitle.trim()}"`,
      execute: () => renameColumn(colId, editTitle.trim()),
      undo: () => renameColumn(colId, oldTitle),
    })
    addActivity({ userId: 'user-1', action: 'column_renamed', target: editTitle.trim(), details: `renamed from "${oldTitle}"` })
    setIsEditing(false)
  }, [column, editTitle, renameColumn, execute, addActivity])

  const handleDelete = useCallback(() => {
    const colData = { ...column }
    const colCards = [...cards]
    execute({
      id: nanoid(),
      type: 'DELETE_COLUMN',
      timestamp: new Date().toISOString(),
      description: `Delete column "${column.title}"`,
      execute: () => deleteColumn(column.id),
      undo: () => {
        const store = useBoardStore.getState()
        const restored = store.addColumn(colData.title, colData.wipLimit)
        colCards.forEach((card) => store.addCard(restored.id, card))
      },
    })
    addActivity({ userId: 'user-1', action: 'column_deleted', target: column.title, details: 'deleted column' })
    setShowMenu(false)
  }, [column, cards, deleteColumn, execute, addActivity])

  const handleCreateCard = useCallback(() => {
    if (!newCardTitle.trim()) return
    const title = newCardTitle.trim()
    const colId = column.id
    let createdCardId = ''

    execute({
      id: nanoid(),
      type: 'CREATE_CARD',
      timestamp: new Date().toISOString(),
      description: `Create card "${title}" in ${column.title}`,
      execute: () => {
        const card = addCard(colId, { title })
        createdCardId = card.id
      },
      undo: () => {
        if (createdCardId) useBoardStore.getState().deleteCard(createdCardId)
      },
    })
    addActivity({ userId: 'user-1', action: 'card_created', target: title, details: `in ${column.title}` })
    setNewCardTitle('')
    setCreatingCardInColumn(null)
  }, [newCardTitle, column, addCard, execute, addActivity, setCreatingCardInColumn])

  const handleWipSave = useCallback(() => {
    const limit = parseInt(wipValue) || 0
    setColumnWipLimit(column.id, limit)
    setIsEditingWip(false)
    setShowMenu(false)
  }, [wipValue, column.id, setColumnWipLimit])

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col rounded-xl w-72 flex-shrink-0 ${isDragOverlay ? 'drag-overlay' : ''}`}
      {...attributes}
      role="region"
      aria-label={`Column: ${column.title}, ${cards.length} cards`}
      data-column-id={column.id}
    >
      {/* Column header */}
      <div
        className="flex items-center justify-between px-3 py-2.5 rounded-t-xl"
        style={{ backgroundColor: 'var(--color-bg-column)' }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
            aria-label="Drag to reorder column"
            role="button"
            tabIndex={0}
          >
            <GripVertical size={14} style={{ color: 'var(--color-text-muted)' }} />
          </div>

          {isEditing ? (
            <input
              autoFocus
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename()
                if (e.key === 'Escape') setIsEditing(false)
              }}
              onBlur={handleRename}
              className="flex-1 text-sm font-semibold px-1 py-0.5 rounded border"
              style={{
                backgroundColor: 'var(--color-bg-secondary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
            />
          ) : (
            <h3
              className="text-sm font-semibold truncate cursor-pointer"
              style={{ color: 'var(--color-text-primary)' }}
              onDoubleClick={() => { setEditTitle(column.title); setIsEditing(true) }}
            >
              {column.title}
            </h3>
          )}

          <span
            className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${isWipExceeded ? 'font-bold' : ''}`}
            style={{
              backgroundColor: isWipExceeded ? 'rgba(239,68,68,0.15)' : 'var(--color-bg-secondary)',
              color: isWipExceeded ? 'var(--color-danger)' : 'var(--color-text-muted)',
            }}
          >
            {cards.length}
            {column.wipLimit > 0 && `/${column.wipLimit}`}
          </span>

          {isWipExceeded && (
            <AlertTriangle size={14} style={{ color: 'var(--color-danger)' }} aria-label="WIP limit exceeded" />
          )}
        </div>

        {/* Column menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
            aria-label="Column options"
            aria-expanded={showMenu}
          >
            <MoreHorizontal size={16} style={{ color: 'var(--color-text-muted)' }} />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)} />
              <div
                className="absolute right-0 top-full mt-1 w-48 rounded-lg border shadow-lg py-1 z-40"
                style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}
              >
                <button
                  onClick={() => { setEditTitle(column.title); setIsEditing(true); setShowMenu(false) }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  <Edit3 size={14} /> Rename
                </button>
                <button
                  onClick={() => { setWipValue(String(column.wipLimit)); setIsEditingWip(true) }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  <AlertTriangle size={14} /> Set WIP Limit
                </button>
                {isEditingWip && (
                  <div className="px-3 py-2 flex items-center gap-2">
                    <input
                      autoFocus
                      type="number"
                      min="0"
                      value={wipValue}
                      onChange={(e) => setWipValue(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleWipSave() }}
                      className="w-16 text-sm px-2 py-1 border rounded"
                      style={{
                        backgroundColor: 'var(--color-bg-secondary)',
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-text-primary)',
                      }}
                      placeholder="0"
                    />
                    <button
                      onClick={handleWipSave}
                      className="text-xs px-2 py-1 rounded text-white"
                      style={{ backgroundColor: 'var(--color-accent)' }}
                    >
                      Set
                    </button>
                  </div>
                )}
                <div className="border-t my-1" style={{ borderColor: 'var(--color-border)' }} />
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-950"
                  style={{ color: 'var(--color-danger)' }}
                >
                  <Trash2 size={14} /> Delete Column
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Cards list */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-2 py-2 space-y-2 min-h-[100px]"
        style={{
          backgroundColor: 'var(--color-bg-column)',
          maxHeight: 'calc(100vh - 200px)',
        }}
      >
        <SortableContext items={filteredCards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          {useVirtualization ? (
            <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map((virtualItem) => {
                const card = filteredCards[virtualItem.index]
                return (
                  <div
                    key={card.id}
                    style={{
                      position: 'absolute',
                      top: virtualItem.start,
                      left: 0,
                      right: 0,
                      height: virtualItem.size,
                      padding: '0 0 8px 0',
                    }}
                  >
                    <CardComponent card={card} />
                  </div>
                )
              })}
            </div>
          ) : (
            filteredCards.map((card) => (
              <CardComponent key={card.id} card={card} />
            ))
          )}
        </SortableContext>

        {filteredCards.length === 0 && (
          <div
            className="text-center py-8 text-sm"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {cards.length > 0 ? 'No cards match filters' : 'No cards yet'}
          </div>
        )}
      </div>

      {/* Add card button */}
      <div
        className="px-2 pb-2 rounded-b-xl"
        style={{ backgroundColor: 'var(--color-bg-column)' }}
      >
        {creatingCardInColumn === column.id ? (
          <div className="space-y-2">
            <input
              autoFocus
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateCard()
                if (e.key === 'Escape') setCreatingCardInColumn(null)
              }}
              placeholder="Card title..."
              className="w-full text-sm px-3 py-2 border rounded-lg"
              style={{
                backgroundColor: 'var(--color-bg-card)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
              aria-label="New card title"
            />
            <div className="flex gap-2">
              <button
                onClick={handleCreateCard}
                disabled={!newCardTitle.trim()}
                className="flex-1 text-sm py-1.5 rounded-lg text-white disabled:opacity-40"
                style={{ backgroundColor: 'var(--color-accent)' }}
              >
                Add
              </button>
              <button
                onClick={() => setCreatingCardInColumn(null)}
                className="px-3 text-sm py-1.5 rounded-lg border"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setCreatingCardInColumn(column.id)}
            className="w-full flex items-center justify-center gap-1 py-2 text-sm rounded-lg transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--color-text-muted)' }}
            data-add-card-btn
            aria-label={`Add card to ${column.title}`}
          >
            <Plus size={16} />
            Add Card
          </button>
        )}
      </div>
    </div>
  )
})
