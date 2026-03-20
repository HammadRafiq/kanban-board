import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type { Board, Card, Column, SubTask } from '@/types'
import { nanoid } from 'nanoid'

interface BoardState {
  board: Board
  isLoading: boolean
  error: string | null

  // Board initialization
  initBoard: (board: Board) => void

  // Column operations
  addColumn: (title: string, wipLimit?: number) => Column
  renameColumn: (columnId: string, title: string) => void
  deleteColumn: (columnId: string) => void
  reorderColumns: (newOrder: string[]) => void
  setColumnWipLimit: (columnId: string, limit: number) => void

  // Card operations
  addCard: (columnId: string, card: Partial<Card>) => Card
  updateCard: (cardId: string, updates: Partial<Card>) => void
  deleteCard: (cardId: string) => void
  moveCard: (cardId: string, toColumnId: string, toPosition: number) => void
  reorderCardInColumn: (columnId: string, fromIndex: number, toIndex: number) => void

  // SubTask operations
  addSubTask: (cardId: string, title: string) => void
  toggleSubTask: (cardId: string, subTaskId: string) => void
  deleteSubTask: (cardId: string, subTaskId: string) => void

  // Conflict resolution - apply remote changes
  applyRemoteCardMove: (cardId: string, toColumnId: string, toPosition: number, userId: string) => void
  applyRemoteCardCreate: (card: Card) => void
  applyRemoteCardUpdate: (cardId: string, updates: Partial<Card>) => void

  // Helpers
  getCard: (cardId: string) => Card | undefined
  getColumn: (columnId: string) => Column | undefined
  getColumnCards: (columnId: string) => Card[]
  isWipLimitExceeded: (columnId: string) => boolean

  // State management
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

export const useBoardStore = create<BoardState>()(
  subscribeWithSelector((set, get) => ({
    board: {
      id: '',
      title: 'Kanban Board',
      columns: {},
      columnOrder: [],
      cards: {},
    },
    isLoading: false,
    error: null,

    initBoard: (board) => set({ board, isLoading: false, error: null }),

    // ─── Column Operations ─────────────────────────────────────────────
    addColumn: (title, wipLimit = 0) => {
      const column: Column = {
        id: `col-${nanoid(8)}`,
        title,
        position: get().board.columnOrder.length,
        wipLimit,
        cardIds: [],
      }
      set((state) => ({
        board: {
          ...state.board,
          columns: { ...state.board.columns, [column.id]: column },
          columnOrder: [...state.board.columnOrder, column.id],
        },
      }))
      return column
    },

    renameColumn: (columnId, title) =>
      set((state) => ({
        board: {
          ...state.board,
          columns: {
            ...state.board.columns,
            [columnId]: { ...state.board.columns[columnId], title },
          },
        },
      })),

    deleteColumn: (columnId) =>
      set((state) => {
        const column = state.board.columns[columnId]
        if (!column) return state

        // Remove all cards in the column
        const newCards = { ...state.board.cards }
        column.cardIds.forEach((cardId) => {
          delete newCards[cardId]
        })

        // Remove column
        const newColumns = { ...state.board.columns }
        delete newColumns[columnId]

        return {
          board: {
            ...state.board,
            columns: newColumns,
            columnOrder: state.board.columnOrder.filter((id) => id !== columnId),
            cards: newCards,
          },
        }
      }),

    reorderColumns: (newOrder) =>
      set((state) => {
        const newColumns = { ...state.board.columns }
        newOrder.forEach((colId, index) => {
          if (newColumns[colId]) {
            newColumns[colId] = { ...newColumns[colId], position: index }
          }
        })
        return {
          board: {
            ...state.board,
            columns: newColumns,
            columnOrder: newOrder,
          },
        }
      }),

    setColumnWipLimit: (columnId, limit) =>
      set((state) => ({
        board: {
          ...state.board,
          columns: {
            ...state.board.columns,
            [columnId]: { ...state.board.columns[columnId], wipLimit: limit },
          },
        },
      })),

    // ─── Card Operations ───────────────────────────────────────────────
    addCard: (columnId, cardData) => {
      const column = get().board.columns[columnId]
      if (!column) throw new Error(`Column ${columnId} not found`)

      const now = new Date().toISOString()
      const card: Card = {
        id: `card-${nanoid(8)}`,
        title: cardData.title || 'Untitled Card',
        description: cardData.description || '',
        columnId,
        position: column.cardIds.length,
        assignee: cardData.assignee || null,
        labels: cardData.labels || [],
        priority: cardData.priority || 'P4',
        dueDate: cardData.dueDate || null,
        subTasks: cardData.subTasks || [],
        createdAt: now,
        updatedAt: now,
        version: 1,
      }

      set((state) => ({
        board: {
          ...state.board,
          cards: { ...state.board.cards, [card.id]: card },
          columns: {
            ...state.board.columns,
            [columnId]: {
              ...state.board.columns[columnId],
              cardIds: [...state.board.columns[columnId].cardIds, card.id],
            },
          },
        },
      }))
      return card
    },

    updateCard: (cardId, updates) =>
      set((state) => {
        const card = state.board.cards[cardId]
        if (!card) return state
        return {
          board: {
            ...state.board,
            cards: {
              ...state.board.cards,
              [cardId]: {
                ...card,
                ...updates,
                updatedAt: new Date().toISOString(),
                version: card.version + 1,
              },
            },
          },
        }
      }),

    deleteCard: (cardId) =>
      set((state) => {
        const card = state.board.cards[cardId]
        if (!card) return state

        const newCards = { ...state.board.cards }
        delete newCards[cardId]

        const column = state.board.columns[card.columnId]
        const newCardIds = column.cardIds.filter((id) => id !== cardId)

        return {
          board: {
            ...state.board,
            cards: newCards,
            columns: {
              ...state.board.columns,
              [card.columnId]: { ...column, cardIds: newCardIds },
            },
          },
        }
      }),

    moveCard: (cardId, toColumnId, toPosition) =>
      set((state) => {
        const card = state.board.cards[cardId]
        if (!card) return state

        const fromColumnId = card.columnId
        const fromColumn = state.board.columns[fromColumnId]
        const toColumn = state.board.columns[toColumnId]
        if (!fromColumn || !toColumn) return state

        // Remove from source column
        const newFromCardIds = fromColumn.cardIds.filter((id) => id !== cardId)

        // Insert into target column
        let newToCardIds: string[]
        if (fromColumnId === toColumnId) {
          newToCardIds = [...newFromCardIds]
        } else {
          newToCardIds = [...toColumn.cardIds]
        }

        // Clamp position
        const clampedPosition = Math.max(0, Math.min(toPosition, newToCardIds.length))
        newToCardIds.splice(clampedPosition, 0, cardId)

        // Update positions for all cards in affected columns
        const newCards = { ...state.board.cards }
        newCards[cardId] = {
          ...card,
          columnId: toColumnId,
          position: clampedPosition,
          updatedAt: new Date().toISOString(),
          version: card.version + 1,
        }

        // Update positions of other cards in target column
        newToCardIds.forEach((id, index) => {
          if (newCards[id]) {
            newCards[id] = { ...newCards[id], position: index }
          }
        })

        // Update positions of cards in source column (if different)
        if (fromColumnId !== toColumnId) {
          newFromCardIds.forEach((id, index) => {
            if (newCards[id]) {
              newCards[id] = { ...newCards[id], position: index }
            }
          })
        }

        const newColumns = {
          ...state.board.columns,
          [toColumnId]: { ...toColumn, cardIds: newToCardIds },
        }
        if (fromColumnId !== toColumnId) {
          newColumns[fromColumnId] = { ...fromColumn, cardIds: newFromCardIds }
        }

        return {
          board: {
            ...state.board,
            cards: newCards,
            columns: newColumns,
          },
        }
      }),

    reorderCardInColumn: (columnId, fromIndex, toIndex) => {
      const state = get()
      const column = state.board.columns[columnId]
      if (!column) return

      const newCardIds = [...column.cardIds]
      const [movedId] = newCardIds.splice(fromIndex, 1)
      newCardIds.splice(toIndex, 0, movedId)

      const newCards = { ...state.board.cards }
      newCardIds.forEach((id, index) => {
        if (newCards[id]) {
          newCards[id] = { ...newCards[id], position: index }
        }
      })

      set({
        board: {
          ...state.board,
          cards: newCards,
          columns: {
            ...state.board.columns,
            [columnId]: { ...column, cardIds: newCardIds },
          },
        },
      })
    },

    // ─── SubTask Operations ────────────────────────────────────────────
    addSubTask: (cardId, title) =>
      set((state) => {
        const card = state.board.cards[cardId]
        if (!card) return state
        const subTask: SubTask = { id: `st-${nanoid(6)}`, title, completed: false }
        return {
          board: {
            ...state.board,
            cards: {
              ...state.board.cards,
              [cardId]: {
                ...card,
                subTasks: [...card.subTasks, subTask],
                updatedAt: new Date().toISOString(),
              },
            },
          },
        }
      }),

    toggleSubTask: (cardId, subTaskId) =>
      set((state) => {
        const card = state.board.cards[cardId]
        if (!card) return state
        return {
          board: {
            ...state.board,
            cards: {
              ...state.board.cards,
              [cardId]: {
                ...card,
                subTasks: card.subTasks.map((st) =>
                  st.id === subTaskId ? { ...st, completed: !st.completed } : st
                ),
                updatedAt: new Date().toISOString(),
              },
            },
          },
        }
      }),

    deleteSubTask: (cardId, subTaskId) =>
      set((state) => {
        const card = state.board.cards[cardId]
        if (!card) return state
        return {
          board: {
            ...state.board,
            cards: {
              ...state.board.cards,
              [cardId]: {
                ...card,
                subTasks: card.subTasks.filter((st) => st.id !== subTaskId),
                updatedAt: new Date().toISOString(),
              },
            },
          },
        }
      }),

    // ─── Remote Operations (Conflict Resolution) ──────────────────────
    applyRemoteCardMove: (cardId, toColumnId, toPosition) => {
      const state = get()
      const card = state.board.cards[cardId]
      if (!card) return

      // Apply the remote move directly
      get().moveCard(cardId, toColumnId, toPosition)
    },

    applyRemoteCardCreate: (card) =>
      set((state) => {
        const column = state.board.columns[card.columnId]
        if (!column) return state
        return {
          board: {
            ...state.board,
            cards: { ...state.board.cards, [card.id]: card },
            columns: {
              ...state.board.columns,
              [card.columnId]: {
                ...column,
                cardIds: [...column.cardIds, card.id],
              },
            },
          },
        }
      }),

    applyRemoteCardUpdate: (cardId, updates) =>
      set((state) => {
        const card = state.board.cards[cardId]
        if (!card) return state
        return {
          board: {
            ...state.board,
            cards: {
              ...state.board.cards,
              [cardId]: { ...card, ...updates },
            },
          },
        }
      }),

    // ─── Helpers ───────────────────────────────────────────────────────
    getCard: (cardId) => get().board.cards[cardId],
    getColumn: (columnId) => get().board.columns[columnId],

    getColumnCards: (columnId) => {
      const state = get()
      const column = state.board.columns[columnId]
      if (!column) return []
      return column.cardIds
        .map((id) => state.board.cards[id])
        .filter(Boolean)
        .sort((a, b) => a.position - b.position)
    },

    isWipLimitExceeded: (columnId) => {
      const column = get().board.columns[columnId]
      if (!column || column.wipLimit === 0) return false
      return column.cardIds.length > column.wipLimit
    },

    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
  }))
)
