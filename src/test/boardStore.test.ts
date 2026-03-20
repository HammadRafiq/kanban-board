import { describe, it, expect, beforeEach } from 'vitest'
import { useBoardStore } from '@/store/boardStore'
import { generateMinimalSeedData } from '@/services/seedData'

describe('Board Store', () => {
  beforeEach(() => {
    const board = generateMinimalSeedData()
    useBoardStore.getState().initBoard(board)
  })

  describe('Column Operations', () => {
    it('should add a new column', () => {
      const col = useBoardStore.getState().addColumn('Test Column', 5)
      const board = useBoardStore.getState().board

      expect(board.columns[col.id]).toBeDefined()
      expect(board.columns[col.id].title).toBe('Test Column')
      expect(board.columns[col.id].wipLimit).toBe(5)
      expect(board.columnOrder).toContain(col.id)
    })

    it('should rename a column', () => {
      const board = useBoardStore.getState().board
      const colId = board.columnOrder[0]

      useBoardStore.getState().renameColumn(colId, 'Renamed Column')

      expect(useBoardStore.getState().board.columns[colId].title).toBe('Renamed Column')
    })

    it('should delete a column and its cards', () => {
      const board = useBoardStore.getState().board
      const colId = board.columnOrder[0]
      const cardIds = [...board.columns[colId].cardIds]

      useBoardStore.getState().deleteColumn(colId)

      const newBoard = useBoardStore.getState().board
      expect(newBoard.columns[colId]).toBeUndefined()
      expect(newBoard.columnOrder).not.toContain(colId)
      cardIds.forEach((cardId) => {
        expect(newBoard.cards[cardId]).toBeUndefined()
      })
    })

    it('should reorder columns', () => {
      const board = useBoardStore.getState().board
      const reversed = [...board.columnOrder].reverse()

      useBoardStore.getState().reorderColumns(reversed)

      expect(useBoardStore.getState().board.columnOrder).toEqual(reversed)
    })

    it('should set WIP limit on a column', () => {
      const board = useBoardStore.getState().board
      const colId = board.columnOrder[0]

      useBoardStore.getState().setColumnWipLimit(colId, 10)

      expect(useBoardStore.getState().board.columns[colId].wipLimit).toBe(10)
    })
  })

  describe('Card Operations', () => {
    it('should create a card in a column', () => {
      const board = useBoardStore.getState().board
      const colId = board.columnOrder[0]

      const card = useBoardStore.getState().addCard(colId, {
        title: 'New Card',
        description: 'Test description',
        priority: 'P1',
      })

      const newBoard = useBoardStore.getState().board
      expect(newBoard.cards[card.id]).toBeDefined()
      expect(newBoard.cards[card.id].title).toBe('New Card')
      expect(newBoard.cards[card.id].priority).toBe('P1')
      expect(newBoard.columns[colId].cardIds).toContain(card.id)
    })

    it('should update a card', () => {
      const board = useBoardStore.getState().board
      const cardId = Object.keys(board.cards)[0]

      useBoardStore.getState().updateCard(cardId, {
        title: 'Updated Title',
        priority: 'P0',
      })

      const updated = useBoardStore.getState().board.cards[cardId]
      expect(updated.title).toBe('Updated Title')
      expect(updated.priority).toBe('P0')
      expect(updated.version).toBeGreaterThan(1)
    })

    it('should delete a card', () => {
      const board = useBoardStore.getState().board
      const cardId = Object.keys(board.cards)[0]
      const columnId = board.cards[cardId].columnId

      useBoardStore.getState().deleteCard(cardId)

      const newBoard = useBoardStore.getState().board
      expect(newBoard.cards[cardId]).toBeUndefined()
      expect(newBoard.columns[columnId].cardIds).not.toContain(cardId)
    })

    it('should move a card between columns', () => {
      const board = useBoardStore.getState().board
      const fromColId = board.columnOrder[0]
      const toColId = board.columnOrder[1]
      const cardId = board.columns[fromColId].cardIds[0]

      if (!cardId) return // skip if no cards in first column

      useBoardStore.getState().moveCard(cardId, toColId, 0)

      const newBoard = useBoardStore.getState().board
      expect(newBoard.cards[cardId].columnId).toBe(toColId)
      expect(newBoard.columns[fromColId].cardIds).not.toContain(cardId)
      expect(newBoard.columns[toColId].cardIds).toContain(cardId)
    })

    it('should move a card within the same column', () => {
      const board = useBoardStore.getState().board
      // Find a column with at least 2 cards
      const colId = board.columnOrder.find(
        (id) => board.columns[id].cardIds.length >= 2
      )
      if (!colId) return

      const cardIds = board.columns[colId].cardIds
      const cardId = cardIds[0]

      useBoardStore.getState().moveCard(cardId, colId, 1)

      const newBoard = useBoardStore.getState().board
      expect(newBoard.columns[colId].cardIds[1]).toBe(cardId)
    })
  })

  describe('SubTask Operations', () => {
    it('should add a sub-task to a card', () => {
      const board = useBoardStore.getState().board
      const cardId = Object.keys(board.cards)[0]

      useBoardStore.getState().addSubTask(cardId, 'Test Sub-Task')

      const card = useBoardStore.getState().board.cards[cardId]
      const st = card.subTasks.find((s) => s.title === 'Test Sub-Task')
      expect(st).toBeDefined()
      expect(st!.completed).toBe(false)
    })

    it('should toggle a sub-task', () => {
      const board = useBoardStore.getState().board
      const cardId = Object.keys(board.cards)[0]

      useBoardStore.getState().addSubTask(cardId, 'Toggle Me')
      const card = useBoardStore.getState().board.cards[cardId]
      const st = card.subTasks.find((s) => s.title === 'Toggle Me')!

      useBoardStore.getState().toggleSubTask(cardId, st.id)

      expect(useBoardStore.getState().board.cards[cardId].subTasks.find((s) => s.id === st.id)!.completed).toBe(true)
    })

    it('should delete a sub-task', () => {
      const board = useBoardStore.getState().board
      const cardId = Object.keys(board.cards)[0]

      useBoardStore.getState().addSubTask(cardId, 'Delete Me')
      const card = useBoardStore.getState().board.cards[cardId]
      const st = card.subTasks.find((s) => s.title === 'Delete Me')!

      useBoardStore.getState().deleteSubTask(cardId, st.id)

      expect(useBoardStore.getState().board.cards[cardId].subTasks.find((s) => s.id === st.id)).toBeUndefined()
    })
  })

  describe('WIP Limit Detection', () => {
    it('should detect when WIP limit is exceeded', () => {
      const board = useBoardStore.getState().board
      const colId = board.columnOrder[0]

      // Set a low WIP limit
      useBoardStore.getState().setColumnWipLimit(colId, 1)

      // Add cards until we exceed it
      useBoardStore.getState().addCard(colId, { title: 'Extra Card 1' })
      useBoardStore.getState().addCard(colId, { title: 'Extra Card 2' })

      expect(useBoardStore.getState().isWipLimitExceeded(colId)).toBe(true)
    })

    it('should not flag when under WIP limit', () => {
      const colId = useBoardStore.getState().addColumn('Empty Column', 10).id
      expect(useBoardStore.getState().isWipLimitExceeded(colId)).toBe(false)
    })
  })

  describe('Conflict Resolution', () => {
    it('should apply remote card moves', () => {
      const board = useBoardStore.getState().board
      const fromColId = board.columnOrder[0]
      const toColId = board.columnOrder[1]
      const cardId = board.columns[fromColId].cardIds[0]

      if (!cardId) return

      useBoardStore.getState().applyRemoteCardMove(cardId, toColId, 0, 'user-2')

      const newBoard = useBoardStore.getState().board
      expect(newBoard.cards[cardId].columnId).toBe(toColId)
    })

    it('should apply remote card creation', () => {
      const board = useBoardStore.getState().board
      const colId = board.columnOrder[0]

      const remoteCard = {
        id: 'remote-card-1',
        title: 'Remote Card',
        description: '',
        columnId: colId,
        position: 0,
        assignee: null,
        labels: [],
        priority: 'P3' as const,
        dueDate: null,
        subTasks: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
      }

      useBoardStore.getState().applyRemoteCardCreate(remoteCard)

      expect(useBoardStore.getState().board.cards['remote-card-1']).toBeDefined()
    })
  })
})
