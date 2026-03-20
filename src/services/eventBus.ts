import type { Card, Column, User, UserPresence, ConflictEvent } from '@/types'

// ─── Event Payload Types ────────────────────────────────────────────────────

export interface CardMovedPayload {
  cardId: string
  fromColumnId: string
  toColumnId: string
  fromPosition: number
  toPosition: number
  userId: string
}

export interface CardCreatedPayload {
  card: Card
  userId: string
}

export interface CardUpdatedPayload {
  card: Card
  userId: string
}

export interface CardDeletedPayload {
  cardId: string
  columnId: string
  userId: string
}

export interface ColumnCreatedPayload {
  column: Column
  userId: string
}

export interface ColumnRenamedPayload {
  columnId: string
  oldTitle: string
  newTitle: string
  userId: string
}

export interface ColumnDeletedPayload {
  columnId: string
  userId: string
}

export interface ColumnReorderedPayload {
  columnOrder: string[]
  userId: string
}

export interface PresenceUpdatePayload {
  presence: UserPresence
  user: User
}

export interface ConflictDetectedPayload {
  conflict: ConflictEvent
}

export interface SyncCompletePayload {
  timestamp: string
}

// ─── Event Map ──────────────────────────────────────────────────────────────

export interface EventMap {
  card_moved: CardMovedPayload
  card_created: CardCreatedPayload
  card_updated: CardUpdatedPayload
  card_deleted: CardDeletedPayload
  column_created: ColumnCreatedPayload
  column_renamed: ColumnRenamedPayload
  column_deleted: ColumnDeletedPayload
  column_reordered: ColumnReorderedPayload
  presence_update: PresenceUpdatePayload
  conflict_detected: ConflictDetectedPayload
  sync_complete: SyncCompletePayload
}

export type EventName = keyof EventMap

// ─── Handler Type ───────────────────────────────────────────────────────────

type EventHandler<T = unknown> = (data: T) => void

// ─── Event Bus ──────────────────────────────────────────────────────────────

class EventBus {
  private listeners: Map<EventName, Set<EventHandler<never>>>

  constructor() {
    this.listeners = new Map()
  }

  /**
   * Subscribe to a typed event.
   */
  on<E extends EventName>(event: E, handler: EventHandler<EventMap[E]>): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(handler as EventHandler<never>)
  }

  /**
   * Unsubscribe from a typed event.
   */
  off<E extends EventName>(event: E, handler: EventHandler<EventMap[E]>): void {
    const handlers = this.listeners.get(event)
    if (handlers) {
      handlers.delete(handler as EventHandler<never>)
      if (handlers.size === 0) {
        this.listeners.delete(event)
      }
    }
  }

  /**
   * Emit a typed event synchronously.
   */
  emit<E extends EventName>(event: E, data: EventMap[E]): void {
    const handlers = this.listeners.get(event)
    if (handlers) {
      handlers.forEach((handler) => {
        try {
          ;(handler as EventHandler<EventMap[E]>)(data)
        } catch (error) {
          console.error(`[EventBus] Error in handler for "${event}":`, error)
        }
      })
    }
  }

  /**
   * Emit a typed event after a random latency (200-800ms) to simulate
   * network / WebSocket delay.
   */
  emitWithLatency<E extends EventName>(event: E, data: EventMap[E]): Promise<void> {
    const delay = Math.floor(Math.random() * 601) + 200 // 200–800ms
    return new Promise((resolve) => {
      setTimeout(() => {
        this.emit(event, data)
        resolve()
      }, delay)
    })
  }
}

// ─── Singleton Instance ─────────────────────────────────────────────────────

const eventBus = new EventBus()
export default eventBus
