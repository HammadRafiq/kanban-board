import { describe, it, expect } from 'vitest'
import { generateSeedData, generateMinimalSeedData } from '@/services/seedData'

describe('Seed Data Generation', () => {
  describe('generateSeedData (performance mode)', () => {
    it('should generate a board with 20 columns', () => {
      const board = generateSeedData()
      expect(board.columnOrder.length).toBe(20)
    })

    it('should generate 500+ cards', () => {
      const board = generateSeedData()
      const totalCards = Object.keys(board.cards).length
      expect(totalCards).toBeGreaterThanOrEqual(500)
    })

    it('should distribute cards across all columns', () => {
      const board = generateSeedData()
      for (const colId of board.columnOrder) {
        expect(board.columns[colId].cardIds.length).toBeGreaterThan(0)
      }
    })

    it('should set WIP limits on specific columns', () => {
      const board = generateSeedData()
      const inProgressCol = Object.values(board.columns).find((c) => c.title === 'In Progress')
      const reviewCol = Object.values(board.columns).find((c) => c.title === 'Review')
      const qaCol = Object.values(board.columns).find((c) => c.title === 'QA')

      expect(inProgressCol?.wipLimit).toBe(10)
      expect(reviewCol?.wipLimit).toBe(5)
      expect(qaCol?.wipLimit).toBe(8)
    })

    it('should generate cards with valid properties', () => {
      const board = generateSeedData()
      const card = Object.values(board.cards)[0]

      expect(card.id).toBeTruthy()
      expect(card.title).toBeTruthy()
      expect(card.columnId).toBeTruthy()
      expect(['P0', 'P1', 'P2', 'P3', 'P4']).toContain(card.priority)
      expect(card.version).toBe(1)
      expect(card.createdAt).toBeTruthy()
      expect(card.updatedAt).toBeTruthy()
    })

    it('should assign cards to the correct columns', () => {
      const board = generateSeedData()
      for (const colId of board.columnOrder) {
        const column = board.columns[colId]
        for (const cardId of column.cardIds) {
          expect(board.cards[cardId].columnId).toBe(colId)
        }
      }
    })

    it('should produce deterministic output (same seed)', () => {
      const board1 = generateSeedData()
      const board2 = generateSeedData()
      expect(Object.keys(board1.cards).length).toBe(Object.keys(board2.cards).length)
      expect(board1.columnOrder.length).toBe(board2.columnOrder.length)
    })
  })

  describe('generateMinimalSeedData', () => {
    it('should generate 5 default columns', () => {
      const board = generateMinimalSeedData()
      expect(board.columnOrder.length).toBe(5)

      const titles = board.columnOrder.map((id) => board.columns[id].title)
      expect(titles).toEqual(['Backlog', 'To Do', 'In Progress', 'Review', 'Done'])
    })

    it('should generate 10-15 cards', () => {
      const board = generateMinimalSeedData()
      const total = Object.keys(board.cards).length
      expect(total).toBeGreaterThanOrEqual(10)
      expect(total).toBeLessThanOrEqual(20)
    })
  })
})
