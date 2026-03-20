import { create } from 'zustand'
import type { FilterState, Priority, SidePanel, Theme } from '@/types'

interface UIState {
  // Theme
  theme: Theme
  resolvedTheme: 'light' | 'dark'
  setTheme: (theme: Theme) => void

  // Modal
  selectedCardId: string | null
  openCardDetail: (cardId: string) => void
  closeCardDetail: () => void

  // Side panel
  sidePanel: SidePanel
  setSidePanel: (panel: SidePanel) => void

  // Filters
  filters: FilterState
  setSearchText: (text: string) => void
  toggleAssigneeFilter: (userId: string) => void
  toggleLabelFilter: (labelId: string) => void
  togglePriorityFilter: (priority: Priority) => void
  clearFilters: () => void
  hasActiveFilters: () => boolean

  // Column creation
  isCreatingColumn: boolean
  setIsCreatingColumn: (creating: boolean) => void

  // Card creation
  creatingCardInColumn: string | null
  setCreatingCardInColumn: (columnId: string | null) => void

  // Simulation toggle
  isSimulationRunning: boolean
  setSimulationRunning: (running: boolean) => void

  // Performance seed data mode
  isPerformanceMode: boolean
  setPerformanceMode: (mode: boolean) => void
}

const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const getStoredTheme = (): Theme => {
  if (typeof window === 'undefined') return 'system'
  return (localStorage.getItem('kanban-theme') as Theme) || 'system'
}

const resolveTheme = (theme: Theme): 'light' | 'dark' => {
  if (theme === 'system') return getSystemTheme()
  return theme
}

const initialTheme = getStoredTheme()

export const useUIStore = create<UIState>()((set, get) => ({
  // Theme
  theme: initialTheme,
  resolvedTheme: resolveTheme(initialTheme),
  setTheme: (theme) => {
    localStorage.setItem('kanban-theme', theme)
    const resolved = resolveTheme(theme)
    document.documentElement.classList.toggle('dark', resolved === 'dark')
    set({ theme, resolvedTheme: resolved })
  },

  // Modal
  selectedCardId: null,
  openCardDetail: (cardId) => set({ selectedCardId: cardId }),
  closeCardDetail: () => set({ selectedCardId: null }),

  // Side panel
  sidePanel: null,
  setSidePanel: (panel) => set((state) => ({
    sidePanel: state.sidePanel === panel ? null : panel,
  })),

  // Filters
  filters: {
    searchText: '',
    assigneeIds: [],
    labelIds: [],
    priorities: [],
  },
  setSearchText: (text) =>
    set((state) => ({
      filters: { ...state.filters, searchText: text },
    })),
  toggleAssigneeFilter: (userId) =>
    set((state) => {
      const current = state.filters.assigneeIds
      const next = current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId]
      return { filters: { ...state.filters, assigneeIds: next } }
    }),
  toggleLabelFilter: (labelId) =>
    set((state) => {
      const current = state.filters.labelIds
      const next = current.includes(labelId)
        ? current.filter((id) => id !== labelId)
        : [...current, labelId]
      return { filters: { ...state.filters, labelIds: next } }
    }),
  togglePriorityFilter: (priority) =>
    set((state) => {
      const current = state.filters.priorities
      const next = current.includes(priority)
        ? current.filter((p) => p !== priority)
        : [...current, priority]
      return { filters: { ...state.filters, priorities: next } }
    }),
  clearFilters: () =>
    set({
      filters: { searchText: '', assigneeIds: [], labelIds: [], priorities: [] },
    }),
  hasActiveFilters: () => {
    const { filters } = get()
    return (
      filters.searchText !== '' ||
      filters.assigneeIds.length > 0 ||
      filters.labelIds.length > 0 ||
      filters.priorities.length > 0
    )
  },

  // Column creation
  isCreatingColumn: false,
  setIsCreatingColumn: (creating) => set({ isCreatingColumn: creating }),

  // Card creation
  creatingCardInColumn: null,
  setCreatingCardInColumn: (columnId) => set({ creatingCardInColumn: columnId }),

  // Simulation
  isSimulationRunning: false,
  setSimulationRunning: (running) => set({ isSimulationRunning: running }),

  // Performance mode
  isPerformanceMode: false,
  setPerformanceMode: (mode) => set({ isPerformanceMode: mode }),
}))
