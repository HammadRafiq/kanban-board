import type { Board, Card, Column } from '@/types'

// ─── Result type ────────────────────────────────────────────────────────────
export interface ApiResult<T = void> {
  success: boolean
  data?: T
  error?: string
}

// ─── Server state ───────────────────────────────────────────────────────────
let serverState: Board = {
  id: '',
  title: '',
  columns: {},
  columnOrder: [],
  cards: {},
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function randomLatency(): number {
  return Math.floor(Math.random() * 601) + 200
}

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, randomLatency()))
}

function shouldFail(): boolean {
  return Math.random() < 0.05
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

// ─── Simulated backend API ──────────────────────────────────────────────────

export const simulatedBackend = {
  async moveCard(
    cardId: string,
    fromColumnId: string,
    toColumnId: string,
    newPosition: number,
  ): Promise<ApiResult<Card>> {
    await delay()

    if (shouldFail()) {
      return { success: false, error: 'Network error: failed to move card' }
    }

    const card = serverState.cards[cardId]
    if (!card) return { success: false, error: `Card ${cardId} not found` }

    const fromColumn = serverState.columns[fromColumnId]
    const toColumn = serverState.columns[toColumnId]
    if (!fromColumn || !toColumn) {
      return { success: false, error: 'Source or destination column not found' }
    }

    fromColumn.cardIds = fromColumn.cardIds.filter((id) => id !== cardId)
    const clampedPos = Math.max(0, Math.min(newPosition, toColumn.cardIds.length))
    toColumn.cardIds.splice(clampedPos, 0, cardId)

    card.columnId = toColumnId
    card.position = clampedPos
    card.updatedAt = new Date().toISOString()
    card.version += 1

    fromColumn.cardIds.forEach((id, idx) => {
      if (serverState.cards[id]) serverState.cards[id].position = idx
    })
    toColumn.cardIds.forEach((id, idx) => {
      if (serverState.cards[id]) serverState.cards[id].position = idx
    })

    return { success: true, data: clone(card) }
  },

  async createCard(card: Card): Promise<ApiResult<Card>> {
    await delay()

    if (shouldFail()) {
      return { success: false, error: 'Network error: failed to create card' }
    }

    const column = serverState.columns[card.columnId]
    if (!column) return { success: false, error: `Column ${card.columnId} not found` }

    const now = new Date().toISOString()
    const newCard: Card = { ...clone(card), createdAt: now, updatedAt: now, version: 1 }

    serverState.cards[newCard.id] = newCard
    const pos = Math.max(0, Math.min(newCard.position, column.cardIds.length))
    column.cardIds.splice(pos, 0, newCard.id)

    column.cardIds.forEach((id, idx) => {
      if (serverState.cards[id]) serverState.cards[id].position = idx
    })

    return { success: true, data: clone(serverState.cards[newCard.id]) }
  },

  async updateCard(
    cardId: string,
    updates: Partial<Omit<Card, 'id' | 'createdAt'>>,
  ): Promise<ApiResult<Card>> {
    await delay()

    if (shouldFail()) {
      return { success: false, error: 'Network error: failed to update card' }
    }

    const existing = serverState.cards[cardId]
    if (!existing) return { success: false, error: `Card ${cardId} not found` }

    if (updates.version !== undefined && updates.version !== existing.version) {
      return {
        success: false,
        error: `Version conflict: server v${existing.version}, client v${updates.version}`,
      }
    }

    Object.assign(existing, updates, {
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
    })

    return { success: true, data: clone(existing) }
  },

  async deleteCard(cardId: string): Promise<ApiResult> {
    await delay()

    if (shouldFail()) {
      return { success: false, error: 'Network error: failed to delete card' }
    }

    const card = serverState.cards[cardId]
    if (!card) return { success: false, error: `Card ${cardId} not found` }

    const column = serverState.columns[card.columnId]
    if (column) {
      column.cardIds = column.cardIds.filter((id) => id !== cardId)
      column.cardIds.forEach((id, idx) => {
        if (serverState.cards[id]) serverState.cards[id].position = idx
      })
    }

    delete serverState.cards[cardId]
    return { success: true }
  },

  async createColumn(column: Column): Promise<ApiResult<Column>> {
    await delay()
    if (shouldFail()) return { success: false, error: 'Network error: failed to create column' }

    const newColumn: Column = { ...clone(column), cardIds: column.cardIds ?? [] }
    serverState.columns[newColumn.id] = newColumn
    serverState.columnOrder.push(newColumn.id)
    return { success: true, data: clone(newColumn) }
  },

  async renameColumn(columnId: string, title: string): Promise<ApiResult> {
    await delay()
    if (shouldFail()) return { success: false, error: 'Network error: failed to rename column' }

    const column = serverState.columns[columnId]
    if (!column) return { success: false, error: `Column ${columnId} not found` }
    column.title = title
    return { success: true }
  },

  async deleteColumn(columnId: string): Promise<ApiResult> {
    await delay()
    if (shouldFail()) return { success: false, error: 'Network error: failed to delete column' }

    const column = serverState.columns[columnId]
    if (!column) return { success: false, error: `Column ${columnId} not found` }

    for (const cardId of column.cardIds) delete serverState.cards[cardId]
    delete serverState.columns[columnId]
    serverState.columnOrder = serverState.columnOrder.filter((id) => id !== columnId)
    return { success: true }
  },

  async reorderColumns(columnOrder: string[]): Promise<ApiResult> {
    await delay()
    if (shouldFail()) return { success: false, error: 'Network error: failed to reorder columns' }

    serverState.columnOrder = [...columnOrder]
    columnOrder.forEach((colId, idx) => {
      if (serverState.columns[colId]) serverState.columns[colId].position = idx
    })
    return { success: true }
  },

  async syncState(board: Board): Promise<ApiResult> {
    await delay()
    if (shouldFail()) return { success: false, error: 'Network error: failed to sync state' }
    serverState = clone(board)
    return { success: true }
  },

  async getState(): Promise<ApiResult<Board>> {
    await delay()
    if (shouldFail()) return { success: false, error: 'Network error: failed to fetch state' }
    return { success: true, data: clone(serverState) }
  },
}
