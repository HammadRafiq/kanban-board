import { create } from 'zustand'
import type { Command } from '@/types'

interface UndoState {
  past: Command[]
  future: Command[]
  maxHistory: number

  // Execute a command and push it to history
  execute: (command: Command) => void

  // Undo the last command
  undo: () => void

  // Redo the last undone command
  redo: () => void

  // Check if undo/redo is available
  canUndo: () => boolean
  canRedo: () => boolean

  // Clear history
  clearHistory: () => void
}

export const useUndoStore = create<UndoState>()((set, get) => ({
  past: [],
  future: [],
  maxHistory: 50,

  execute: (command) => {
    command.execute()
    set((state) => ({
      past: [...state.past.slice(-(state.maxHistory - 1)), command],
      future: [], // Clear redo stack on new action
    }))
  },

  undo: () => {
    const { past } = get()
    if (past.length === 0) return

    const command = past[past.length - 1]
    command.undo()

    set((state) => ({
      past: state.past.slice(0, -1),
      future: [command, ...state.future],
    }))
  },

  redo: () => {
    const { future } = get()
    if (future.length === 0) return

    const command = future[0]
    command.execute()

    set((state) => ({
      past: [...state.past, command],
      future: state.future.slice(1),
    }))
  },

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,

  clearHistory: () => set({ past: [], future: [] }),
}))
