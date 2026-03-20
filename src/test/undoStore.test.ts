import { describe, it, expect, beforeEach, vi } from 'vitest'
import { useUndoStore } from '@/store/undoStore'

describe('Undo Store', () => {
  beforeEach(() => {
    useUndoStore.getState().clearHistory()
  })

  it('should execute a command and add to history', () => {
    const executeFn = vi.fn()
    const undoFn = vi.fn()

    useUndoStore.getState().execute({
      id: 'cmd-1',
      type: 'CREATE_CARD',
      timestamp: new Date().toISOString(),
      description: 'Create card',
      execute: executeFn,
      undo: undoFn,
    })

    expect(executeFn).toHaveBeenCalledOnce()
    expect(useUndoStore.getState().canUndo()).toBe(true)
    expect(useUndoStore.getState().canRedo()).toBe(false)
  })

  it('should undo the last command', () => {
    const executeFn = vi.fn()
    const undoFn = vi.fn()

    useUndoStore.getState().execute({
      id: 'cmd-1',
      type: 'CREATE_CARD',
      timestamp: new Date().toISOString(),
      description: 'Create card',
      execute: executeFn,
      undo: undoFn,
    })

    useUndoStore.getState().undo()

    expect(undoFn).toHaveBeenCalledOnce()
    expect(useUndoStore.getState().canUndo()).toBe(false)
    expect(useUndoStore.getState().canRedo()).toBe(true)
  })

  it('should redo after undo', () => {
    const executeFn = vi.fn()
    const undoFn = vi.fn()

    useUndoStore.getState().execute({
      id: 'cmd-1',
      type: 'CREATE_CARD',
      timestamp: new Date().toISOString(),
      description: 'Create card',
      execute: executeFn,
      undo: undoFn,
    })

    useUndoStore.getState().undo()
    useUndoStore.getState().redo()

    expect(executeFn).toHaveBeenCalledTimes(2) // initial + redo
    expect(useUndoStore.getState().canUndo()).toBe(true)
    expect(useUndoStore.getState().canRedo()).toBe(false)
  })

  it('should clear redo stack on new action', () => {
    const exec1 = vi.fn()
    const undo1 = vi.fn()
    const exec2 = vi.fn()
    const undo2 = vi.fn()

    useUndoStore.getState().execute({
      id: 'cmd-1', type: 'CREATE_CARD', timestamp: '', description: '',
      execute: exec1, undo: undo1,
    })

    useUndoStore.getState().undo()
    expect(useUndoStore.getState().canRedo()).toBe(true)

    // New action should clear redo
    useUndoStore.getState().execute({
      id: 'cmd-2', type: 'MOVE_CARD', timestamp: '', description: '',
      execute: exec2, undo: undo2,
    })

    expect(useUndoStore.getState().canRedo()).toBe(false)
  })

  it('should respect max history limit', () => {
    const store = useUndoStore.getState()

    for (let i = 0; i < 60; i++) {
      store.execute({
        id: `cmd-${i}`, type: 'UPDATE_CARD', timestamp: '', description: '',
        execute: vi.fn(), undo: vi.fn(),
      })
    }

    expect(useUndoStore.getState().past.length).toBeLessThanOrEqual(50)
  })
})
