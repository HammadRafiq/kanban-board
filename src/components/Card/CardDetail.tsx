import { useState, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Calendar, Tag, User, AlertTriangle, Plus, Trash2, Check, X, Edit3,
} from 'lucide-react'
import { format } from 'date-fns'
import { Modal } from '@/components/Common/Modal'
import { useBoardStore } from '@/store/boardStore'
import { useUIStore } from '@/store/uiStore'
import { useCollaborationStore } from '@/store/collaborationStore'
import { useUndoStore } from '@/store/undoStore'
import type { Priority } from '@/types'
import { PRIORITY_CONFIG, DEFAULT_LABELS, SIMULATED_USERS } from '@/types'
import { nanoid } from 'nanoid'

export function CardDetail() {
  const selectedCardId = useUIStore((s) => s.selectedCardId)
  const closeCardDetail = useUIStore((s) => s.closeCardDetail)
  const card = useBoardStore((s) => (selectedCardId ? s.board.cards[selectedCardId] : undefined))
  const updateCard = useBoardStore((s) => s.updateCard)
  const deleteCard = useBoardStore((s) => s.deleteCard)
  const addSubTask = useBoardStore((s) => s.addSubTask)
  const toggleSubTask = useBoardStore((s) => s.toggleSubTask)
  const deleteSubTask = useBoardStore((s) => s.deleteSubTask)
  const columns = useBoardStore((s) => s.board.columns)
  const moveCard = useBoardStore((s) => s.moveCard)
  const execute = useUndoStore((s) => s.execute)
  const addActivity = useCollaborationStore((s) => s.addActivity)

  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [isEditingDesc, setIsEditingDesc] = useState(false)
  const [editDesc, setEditDesc] = useState('')
  const [newSubTask, setNewSubTask] = useState('')

  const handleSaveTitle = useCallback(() => {
    if (!card || !editTitle.trim()) return
    const oldTitle = card.title
    const cardId = card.id
    execute({
      id: nanoid(),
      type: 'UPDATE_CARD',
      timestamp: new Date().toISOString(),
      description: `Rename card "${oldTitle}" to "${editTitle.trim()}"`,
      execute: () => updateCard(cardId, { title: editTitle.trim() }),
      undo: () => updateCard(cardId, { title: oldTitle }),
    })
    addActivity({ userId: 'user-1', action: 'card_updated', target: editTitle.trim(), details: 'updated title' })
    setIsEditingTitle(false)
  }, [card, editTitle, updateCard, execute, addActivity])

  const handleSaveDesc = useCallback(() => {
    if (!card) return
    const oldDesc = card.description
    const cardId = card.id
    const newDesc = editDesc
    execute({
      id: nanoid(),
      type: 'UPDATE_CARD',
      timestamp: new Date().toISOString(),
      description: `Update description of "${card.title}"`,
      execute: () => updateCard(cardId, { description: newDesc }),
      undo: () => updateCard(cardId, { description: oldDesc }),
    })
    setIsEditingDesc(false)
  }, [card, editDesc, updateCard, execute])

  const handlePriorityChange = useCallback((priority: Priority) => {
    if (!card) return
    const oldPriority = card.priority
    const cardId = card.id
    execute({
      id: nanoid(),
      type: 'UPDATE_CARD',
      timestamp: new Date().toISOString(),
      description: `Change priority of "${card.title}" to ${priority}`,
      execute: () => updateCard(cardId, { priority }),
      undo: () => updateCard(cardId, { priority: oldPriority }),
    })
  }, [card, updateCard, execute])

  const handleLabelToggle = useCallback((labelId: string) => {
    if (!card) return
    const oldLabels = [...card.labels]
    const cardId = card.id
    const newLabels = card.labels.includes(labelId)
      ? card.labels.filter((id) => id !== labelId)
      : [...card.labels, labelId]
    execute({
      id: nanoid(),
      type: 'UPDATE_CARD',
      timestamp: new Date().toISOString(),
      description: `Update labels on "${card.title}"`,
      execute: () => updateCard(cardId, { labels: newLabels }),
      undo: () => updateCard(cardId, { labels: oldLabels }),
    })
  }, [card, updateCard, execute])

  const handleAssigneeChange = useCallback((userId: string | null) => {
    if (!card) return
    const oldAssignee = card.assignee
    const cardId = card.id
    const newAssignee = userId ? SIMULATED_USERS.find((u) => u.id === userId) || null : null
    execute({
      id: nanoid(),
      type: 'UPDATE_CARD',
      timestamp: new Date().toISOString(),
      description: `Assign "${card.title}" to ${newAssignee?.name || 'nobody'}`,
      execute: () => updateCard(cardId, { assignee: newAssignee }),
      undo: () => updateCard(cardId, { assignee: oldAssignee }),
    })
  }, [card, updateCard, execute])

  const handleDueDateChange = useCallback((date: string) => {
    if (!card) return
    const oldDate = card.dueDate
    const cardId = card.id
    execute({
      id: nanoid(),
      type: 'UPDATE_CARD',
      timestamp: new Date().toISOString(),
      description: `Change due date of "${card.title}"`,
      execute: () => updateCard(cardId, { dueDate: date || null }),
      undo: () => updateCard(cardId, { dueDate: oldDate }),
    })
  }, [card, updateCard, execute])

  const handleMoveToColumn = useCallback((columnId: string) => {
    if (!card || card.columnId === columnId) return
    const oldColumnId = card.columnId
    const cardId = card.id
    execute({
      id: nanoid(),
      type: 'MOVE_CARD',
      timestamp: new Date().toISOString(),
      description: `Move "${card.title}" to ${columns[columnId]?.title}`,
      execute: () => moveCard(cardId, columnId, 0),
      undo: () => moveCard(cardId, oldColumnId, 0),
    })
    addActivity({
      userId: 'user-1',
      action: 'card_moved',
      target: card.title,
      details: `moved to ${columns[columnId]?.title}`,
    })
  }, [card, columns, moveCard, execute, addActivity])

  const handleDelete = useCallback(() => {
    if (!card) return
    const deletedCard = { ...card }
    execute({
      id: nanoid(),
      type: 'DELETE_CARD',
      timestamp: new Date().toISOString(),
      description: `Delete "${card.title}"`,
      execute: () => {
        deleteCard(card.id)
        closeCardDetail()
      },
      undo: () => {
        const { addCard } = useBoardStore.getState()
        addCard(deletedCard.columnId, deletedCard)
      },
    })
    addActivity({ userId: 'user-1', action: 'card_deleted', target: card.title, details: 'deleted card' })
  }, [card, deleteCard, closeCardDetail, execute, addActivity])

  const handleAddSubTask = useCallback(() => {
    if (!card || !newSubTask.trim()) return
    addSubTask(card.id, newSubTask.trim())
    setNewSubTask('')
  }, [card, newSubTask, addSubTask])

  if (!card) return null

  const subTaskProgress = card.subTasks.length > 0
    ? Math.round((card.subTasks.filter((st) => st.completed).length / card.subTasks.length) * 100)
    : 0

  return (
    <Modal isOpen={!!selectedCardId} onClose={closeCardDetail} title={undefined} size="xl">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          {isEditingTitle ? (
            <div className="flex items-center gap-2 mb-4">
              <input
                autoFocus
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle()
                  if (e.key === 'Escape') setIsEditingTitle(false)
                }}
                className="flex-1 text-xl font-semibold px-2 py-1 border rounded-lg"
                style={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
              />
              <button onClick={handleSaveTitle} className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10">
                <Check size={18} style={{ color: 'var(--color-success)' }} />
              </button>
              <button onClick={() => setIsEditingTitle(false)} className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10">
                <X size={18} style={{ color: 'var(--color-danger)' }} />
              </button>
            </div>
          ) : (
            <h2
              className="text-xl font-semibold mb-4 cursor-pointer hover:underline decoration-dashed underline-offset-4"
              style={{ color: 'var(--color-text-primary)' }}
              onClick={() => { setEditTitle(card.title); setIsEditingTitle(true) }}
            >
              {card.title}
              <Edit3 size={14} className="inline ml-2 opacity-50" />
            </h2>
          )}

          {/* Column badge */}
          <div className="flex items-center gap-2 mb-4 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            <span>in</span>
            <select
              value={card.columnId}
              onChange={(e) => handleMoveToColumn(e.target.value)}
              className="px-2 py-1 rounded-lg border text-sm"
              style={{
                backgroundColor: 'var(--color-bg-secondary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
              aria-label="Move card to column"
            >
              {Object.values(columns).sort((a, b) => a.position - b.position).map((col) => (
                <option key={col.id} value={col.id}>{col.title}</option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text-secondary)' }}>
              Description
            </h3>
            {isEditingDesc ? (
              <div>
                <textarea
                  autoFocus
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={8}
                  className="w-full px-3 py-2 border rounded-lg text-sm font-mono resize-y"
                  style={{
                    backgroundColor: 'var(--color-bg-secondary)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                  placeholder="Write in Markdown..."
                />
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={handleSaveDesc}
                    className="px-3 py-1.5 text-sm rounded-lg text-white"
                    style={{ backgroundColor: 'var(--color-accent)' }}
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsEditingDesc(false)}
                    className="px-3 py-1.5 text-sm rounded-lg border"
                    style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="markdown-content text-sm cursor-pointer rounded-lg p-3 min-h-[60px] border border-dashed"
                style={{
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
                onClick={() => { setEditDesc(card.description); setIsEditingDesc(true) }}
              >
                {card.description ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{card.description}</ReactMarkdown>
                ) : (
                  <span style={{ color: 'var(--color-text-muted)' }}>Click to add a description...</span>
                )}
              </div>
            )}
          </div>

          {/* Sub-tasks */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                Sub-tasks {card.subTasks.length > 0 && `(${subTaskProgress}%)`}
              </h3>
            </div>

            {card.subTasks.length > 0 && (
              <div className="mb-3">
                <div className="h-2 rounded-full" style={{ backgroundColor: 'var(--color-border)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${subTaskProgress}%`,
                      backgroundColor: subTaskProgress === 100 ? 'var(--color-success)' : 'var(--color-accent)',
                    }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {card.subTasks.map((st) => (
                <div key={st.id} className="flex items-center gap-2 group">
                  <button
                    onClick={() => toggleSubTask(card.id, st.id)}
                    className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                      st.completed ? 'border-green-500 bg-green-500' : ''
                    }`}
                    style={{ borderColor: st.completed ? undefined : 'var(--color-border)' }}
                    aria-label={st.completed ? `Mark "${st.title}" as incomplete` : `Mark "${st.title}" as complete`}
                  >
                    {st.completed && <Check size={10} className="text-white" />}
                  </button>
                  <span
                    className={`text-sm flex-1 ${st.completed ? 'line-through' : ''}`}
                    style={{ color: st.completed ? 'var(--color-text-muted)' : 'var(--color-text-primary)' }}
                  >
                    {st.title}
                  </span>
                  <button
                    onClick={() => deleteSubTask(card.id, st.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                    aria-label={`Delete sub-task "${st.title}"`}
                  >
                    <Trash2 size={12} style={{ color: 'var(--color-danger)' }} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 mt-2">
              <input
                value={newSubTask}
                onChange={(e) => setNewSubTask(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddSubTask() }}
                placeholder="Add a sub-task..."
                className="flex-1 text-sm px-2 py-1.5 border rounded-lg"
                style={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
              />
              <button
                onClick={handleAddSubTask}
                disabled={!newSubTask.trim()}
                className="p-1.5 rounded-lg transition-colors disabled:opacity-40"
                style={{ color: 'var(--color-accent)' }}
                aria-label="Add sub-task"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Meta info */}
          <div className="text-xs space-y-1" style={{ color: 'var(--color-text-muted)' }}>
            <div>Created: {format(new Date(card.createdAt), 'MMM d, yyyy HH:mm')}</div>
            <div>Updated: {format(new Date(card.updatedAt), 'MMM d, yyyy HH:mm')}</div>
            <div>Version: {card.version}</div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:w-56 space-y-4 flex-shrink-0">
          {/* Priority */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <AlertTriangle size={12} /> Priority
            </h4>
            <div className="grid grid-cols-5 gap-1">
              {(Object.keys(PRIORITY_CONFIG) as Priority[]).map((p) => (
                <button
                  key={p}
                  onClick={() => handlePriorityChange(p)}
                  className={`text-xs py-1.5 rounded-md border transition-colors font-medium ${
                    card.priority === p ? 'ring-2' : ''
                  }`}
                  style={{
                    borderColor: PRIORITY_CONFIG[p].color,
                    color: PRIORITY_CONFIG[p].color,
                    backgroundColor: card.priority === p ? `${PRIORITY_CONFIG[p].color}20` : 'transparent',
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Labels */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <Tag size={12} /> Labels
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_LABELS.map((label) => (
                <button
                  key={label.id}
                  onClick={() => handleLabelToggle(label.id)}
                  className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                    card.labels.includes(label.id) ? 'ring-1' : 'opacity-60'
                  }`}
                  style={{
                    borderColor: label.color,
                    color: label.color,
                    backgroundColor: card.labels.includes(label.id) ? `${label.color}20` : 'transparent',
                  }}
                >
                  {label.name}
                </button>
              ))}
            </div>
          </div>

          {/* Assignee */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <User size={12} /> Assignee
            </h4>
            <select
              value={card.assignee?.id || ''}
              onChange={(e) => handleAssigneeChange(e.target.value || null)}
              className="w-full text-sm px-2 py-1.5 border rounded-lg"
              style={{
                backgroundColor: 'var(--color-bg-secondary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
              aria-label="Assign user"
            >
              <option value="">Unassigned</option>
              {SIMULATED_USERS.map((user) => (
                <option key={user.id} value={user.id}>{user.avatar} {user.name}</option>
              ))}
            </select>
          </div>

          {/* Due date */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <Calendar size={12} /> Due Date
            </h4>
            <input
              type="date"
              value={card.dueDate ? format(new Date(card.dueDate), 'yyyy-MM-dd') : ''}
              onChange={(e) => handleDueDateChange(e.target.value ? new Date(e.target.value).toISOString() : '')}
              className="w-full text-sm px-2 py-1.5 border rounded-lg"
              style={{
                backgroundColor: 'var(--color-bg-secondary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
              aria-label="Set due date"
            />
          </div>

          {/* Delete button */}
          <button
            onClick={handleDelete}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg border transition-colors hover:bg-red-50 dark:hover:bg-red-950"
            style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}
          >
            <Trash2 size={14} />
            Delete Card
          </button>
        </div>
      </div>
    </Modal>
  )
}
