// ─── Priority ────────────────────────────────────────────────────────────────
export type Priority = 'P0' | 'P1' | 'P2' | 'P3' | 'P4'

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; bgColor: string }> = {
  P0: { label: 'Critical', color: 'var(--color-priority-p0)', bgColor: '#fef2f2' },
  P1: { label: 'High', color: 'var(--color-priority-p1)', bgColor: '#fff7ed' },
  P2: { label: 'Medium', color: 'var(--color-priority-p2)', bgColor: '#fffbeb' },
  P3: { label: 'Low', color: 'var(--color-priority-p3)', bgColor: '#eff6ff' },
  P4: { label: 'None', color: 'var(--color-priority-p4)', bgColor: '#f8fafc' },
}

// ─── Label ───────────────────────────────────────────────────────────────────
export interface Label {
  id: string
  name: string
  color: string
}

export const DEFAULT_LABELS: Label[] = [
  { id: 'label-bug', name: 'Bug', color: '#ef4444' },
  { id: 'label-feature', name: 'Feature', color: '#3b82f6' },
  { id: 'label-improvement', name: 'Improvement', color: '#8b5cf6' },
  { id: 'label-docs', name: 'Docs', color: '#06b6d4' },
  { id: 'label-design', name: 'Design', color: '#ec4899' },
  { id: 'label-devops', name: 'DevOps', color: '#f97316' },
  { id: 'label-testing', name: 'Testing', color: '#22c55e' },
  { id: 'label-security', name: 'Security', color: '#dc2626' },
]

// ─── SubTask ─────────────────────────────────────────────────────────────────
export interface SubTask {
  id: string
  title: string
  completed: boolean
}

// ─── Card ────────────────────────────────────────────────────────────────────
export interface Card {
  id: string
  title: string
  description: string
  columnId: string
  position: number
  assignee: User | null
  labels: string[] // label IDs
  priority: Priority
  dueDate: string | null // ISO string
  subTasks: SubTask[]
  createdAt: string
  updatedAt: string
  version: number // for conflict resolution
}

export type CardSummary = Pick<Card, 'id' | 'title' | 'columnId' | 'position' | 'assignee' | 'labels' | 'priority' | 'dueDate' | 'subTasks'>

// ─── Column ──────────────────────────────────────────────────────────────────
export interface Column {
  id: string
  title: string
  position: number
  wipLimit: number // 0 = no limit
  cardIds: string[]
}

export const DEFAULT_COLUMNS = ['Backlog', 'To Do', 'In Progress', 'Review', 'Done'] as const

// ─── Board ───────────────────────────────────────────────────────────────────
export interface Board {
  id: string
  title: string
  columns: Record<string, Column>
  columnOrder: string[]
  cards: Record<string, Card>
}

// ─── User ────────────────────────────────────────────────────────────────────
export interface User {
  id: string
  name: string
  avatar: string
  color: string
}

export const SIMULATED_USERS: User[] = [
  { id: 'user-1', name: 'You', avatar: '👤', color: '#3b82f6' },
  { id: 'user-2', name: 'Alice Chen', avatar: '👩‍💻', color: '#ec4899' },
  { id: 'user-3', name: 'Bob Smith', avatar: '👨‍🔧', color: '#22c55e' },
  { id: 'user-4', name: 'Carol Davis', avatar: '👩‍🎨', color: '#f59e0b' },
  { id: 'user-5', name: 'Dave Wilson', avatar: '👨‍💼', color: '#8b5cf6' },
]

// ─── Activity ────────────────────────────────────────────────────────────────
export type ActivityAction =
  | 'card_created'
  | 'card_moved'
  | 'card_updated'
  | 'card_deleted'
  | 'column_created'
  | 'column_renamed'
  | 'column_deleted'
  | 'column_reordered'

export interface ActivityEntry {
  id: string
  userId: string
  action: ActivityAction
  target: string // card/column title
  details: string
  timestamp: string
}

// ─── Presence ────────────────────────────────────────────────────────────────
export interface UserPresence {
  userId: string
  isOnline: boolean
  lastSeen: string
  cursorPosition?: { x: number; y: number }
  viewingCardId?: string
}

// ─── Conflict ────────────────────────────────────────────────────────────────
export interface ConflictEvent {
  id: string
  cardId: string
  cardTitle: string
  localAction: string
  remoteAction: string
  remoteUserId: string
  timestamp: string
  resolved: boolean
}

// ─── Undo/Redo Command ──────────────────────────────────────────────────────
export type CommandType =
  | 'MOVE_CARD'
  | 'CREATE_CARD'
  | 'DELETE_CARD'
  | 'UPDATE_CARD'
  | 'CREATE_COLUMN'
  | 'DELETE_COLUMN'
  | 'RENAME_COLUMN'
  | 'REORDER_COLUMNS'

export interface Command {
  id: string
  type: CommandType
  timestamp: string
  description: string
  execute: () => void
  undo: () => void
}

// ─── Filter ──────────────────────────────────────────────────────────────────
export interface FilterState {
  searchText: string
  assigneeIds: string[]
  labelIds: string[]
  priorities: Priority[]
}

// ─── Performance Metrics ─────────────────────────────────────────────────────
export interface PerformanceMetrics {
  initialLoadTime: number
  lastInteractionTime: number
  memoryUsage: number
  renderCount: number
  fps: number
}

// ─── Analytics ───────────────────────────────────────────────────────────────
export interface ColumnMetric {
  columnId: string
  columnTitle: string
  cardCount: number
  timestamp: string
}

export interface CycleTimeEntry {
  cardId: string
  cardTitle: string
  startTime: string
  endTime: string
  durationHours: number
}

// ─── Theme ───────────────────────────────────────────────────────────────────
export type Theme = 'light' | 'dark' | 'system'

// ─── View ────────────────────────────────────────────────────────────────────
export type SidePanel = 'activity' | 'analytics' | 'performance' | null
