import { useEffect } from 'react'
import { useUndoStore } from '@/store/undoStore'
import { useUIStore } from '@/store/uiStore'

export function useKeyboardShortcuts() {
  const undo = useUndoStore((s) => s.undo)
  const redo = useUndoStore((s) => s.redo)
  const canUndo = useUndoStore((s) => s.canUndo)
  const canRedo = useUndoStore((s) => s.canRedo)
  const closeCardDetail = useUIStore((s) => s.closeCardDetail)
  const selectedCardId = useUIStore((s) => s.selectedCardId)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isCtrlOrMeta = e.ctrlKey || e.metaKey

      // Undo: Ctrl+Z
      if (isCtrlOrMeta && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        if (canUndo()) undo()
        return
      }

      // Redo: Ctrl+Y or Ctrl+Shift+Z
      if (isCtrlOrMeta && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault()
        if (canRedo()) redo()
        return
      }

      // Close modal: Escape
      if (e.key === 'Escape' && selectedCardId) {
        e.preventDefault()
        closeCardDetail()
        return
      }

      // Search focus: Ctrl+K or /
      if ((isCtrlOrMeta && e.key === 'k') || (e.key === '/' && !isInputFocused())) {
        e.preventDefault()
        const searchInput = document.querySelector<HTMLInputElement>('[data-search-input]')
        searchInput?.focus()
        return
      }

      // New card: N (when not in input)
      if (e.key === 'n' && !isInputFocused() && !isCtrlOrMeta) {
        e.preventDefault()
        // Focus first column's add card button
        const addBtn = document.querySelector<HTMLButtonElement>('[data-add-card-btn]')
        addBtn?.click()
        return
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [undo, redo, canUndo, canRedo, closeCardDetail, selectedCardId])
}

function isInputFocused(): boolean {
  const el = document.activeElement
  if (!el) return false
  const tag = el.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || (el as HTMLElement).isContentEditable
}
