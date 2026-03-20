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
  labels: string[]
  priority: Priority
  dueDate: string | null
  subTasks: SubTask[]
  createdAt: string
  updatedAt: string
  version: number
}

export type CardSummary = Pick<Card, 'id' | 'title' | 'columnId' | 'position' | 'assignee' | 'labels' | 'priority' | 'dueDate' | 'subTasks'>

// ─── Column ──────────────────────────────────────────────────────────────────
export interface Column {
  id: string
  title: string
  position: number
  wipLimit: number
  cardIds: string[]
}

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

// Forward declarations for priority (will be expanded)
export type Priority = 'P0' | 'P1' | 'P2' | 'P3' | 'P4'
export type Theme = 'light' | 'dark' | 'system'
export type SidePanel = 'activity' | 'analytics' | 'performance' | null
