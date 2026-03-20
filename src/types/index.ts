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

export type Theme = 'light' | 'dark' | 'system'
export type SidePanel = 'activity' | 'analytics' | 'performance' | null
