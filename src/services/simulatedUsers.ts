import eventBus from './eventBus'
import type { Board, Card, Priority, User, UserPresence } from '@/types'
import { SIMULATED_USERS } from '@/types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Return a random integer in [min, max] (inclusive). */
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

/** Pick a random element from an array. */
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Return a random delay between 3 000 ms and 8 000 ms. */
function randomDelay(): number {
  return randInt(3000, 8000)
}

/** Generate a simple unique id. */
let idCounter = 0
function uid(prefix: string): string {
  idCounter += 1
  return `${prefix}-sim-${Date.now().toString(36)}-${idCounter}`
}

/** The simulated users (everyone except "You"). */
const OTHER_USERS: User[] = SIMULATED_USERS.filter((u) => u.id !== 'user-1')

// ─── Card title / description templates ──────────────────────────────────────

const CARD_TITLES = [
  'Fix login redirect loop',
  'Update user avatar component',
  'Add dark mode toggle',
  'Refactor API error handling',
  'Write unit tests for auth service',
  'Optimize image lazy loading',
  'Create onboarding flow',
  'Update dependencies to latest',
  'Implement search autocomplete',
  'Add CSV export feature',
  'Fix mobile responsive layout',
  'Set up CI/CD pipeline',
  'Add rate limiting middleware',
  'Improve accessibility for forms',
  'Design new dashboard widgets',
  'Migrate database schema',
  'Add WebSocket reconnection logic',
  'Implement file upload preview',
  'Fix timezone handling in dates',
  'Add keyboard shortcuts help modal',
]

const CARD_DESCRIPTIONS = [
  'This needs to be addressed before the next release.',
  'Low hanging fruit — should be a quick fix.',
  'Discussed in last standup, assigning to myself.',
  'Blocking other work, marking as high priority.',
  'Follow-up from the design review meeting.',
  '',
  'See the linked issue for more context.',
  'Spike task — timebox to 2 hours.',
]

const PRIORITIES: Priority[] = ['P0', 'P1', 'P2', 'P3', 'P4']

const LABEL_IDS = [
  'label-bug',
  'label-feature',
  'label-improvement',
  'label-docs',
  'label-design',
  'label-devops',
  'label-testing',
  'label-security',
]

// ─── SimulatedUserService ────────────────────────────────────────────────────

export class SimulatedUserService {
  private running = false
  private boardSnapshot: Board | null = null
  private actionTimer: ReturnType<typeof setTimeout> | null = null
  private presenceInterval: ReturnType<typeof setInterval> | null = null
  private presenceState: Map<string, UserPresence> = new Map()

  // ── Public API ──────────────────────────────────────────────────────────

  /**
   * Begin simulating user activity on the given board.
   * The service keeps its own snapshot which is updated after each
   * simulated action so that subsequent actions remain consistent.
   */
  start(board: Board): void {
    if (this.running) return
    this.running = true
    this.boardSnapshot = structuredClone(board)

    // Initialise presence for every other user
    for (const user of OTHER_USERS) {
      const presence: UserPresence = {
        userId: user.id,
        isOnline: true,
        lastSeen: new Date().toISOString(),
        cursorPosition: { x: randInt(100, 1200), y: randInt(100, 700) },
      }
      this.presenceState.set(user.id, presence)
      eventBus.emit('presence_update', { presence, user })
    }

    // Kick off the periodic action loop
    this.scheduleNextAction()

    // Presence updates every 2 seconds (cursor drift, viewing cards, etc.)
    this.presenceInterval = setInterval(() => this.emitPresenceUpdates(), 2000)
  }

  /** Stop all simulations and clear timers. */
  stop(): void {
    this.running = false
    this.boardSnapshot = null

    if (this.actionTimer !== null) {
      clearTimeout(this.actionTimer)
      this.actionTimer = null
    }
    if (this.presenceInterval !== null) {
      clearInterval(this.presenceInterval)
      this.presenceInterval = null
    }

    // Mark every simulated user as offline
    for (const user of OTHER_USERS) {
      const presence: UserPresence = {
        userId: user.id,
        isOnline: false,
        lastSeen: new Date().toISOString(),
      }
      this.presenceState.set(user.id, presence)
      eventBus.emit('presence_update', { presence, user })
    }
    this.presenceState.clear()
  }

  /** Whether the simulation loop is currently active. */
  isRunning(): boolean {
    return this.running
  }

  /**
   * Allow external code to feed the latest board state back into the service
   * so that simulated actions stay in sync with reality.
   */
  updateBoard(board: Board): void {
    if (this.running) {
      this.boardSnapshot = structuredClone(board)
    }
  }

  // ── Scheduling ──────────────────────────────────────────────────────────

  private scheduleNextAction(): void {
    if (!this.running) return
    this.actionTimer = setTimeout(() => {
      this.performRandomAction()
      this.scheduleNextAction()
    }, randomDelay())
  }

  // ── Random Action Dispatcher ────────────────────────────────────────────

  private performRandomAction(): void {
    if (!this.running || !this.boardSnapshot) return

    const roll = Math.random()

    if (roll < 0.50) {
      // 50 % — move a card
      this.simulateMoveCard()
    } else if (roll < 0.70) {
      // 20 % — update a card
      this.simulateUpdateCard()
    } else {
      // 30 % — create a card
      this.simulateCreateCard()
    }
  }

  // ── Simulate: Move Card ─────────────────────────────────────────────────

  private simulateMoveCard(): void {
    const board = this.boardSnapshot!
    const cardIds = Object.keys(board.cards)
    if (cardIds.length === 0) return
    if (board.columnOrder.length < 2) return

    const cardId = pickRandom(cardIds)
    const card = board.cards[cardId]
    const fromColumnId = card.columnId

    // Pick a different column to move into
    const otherColumnIds = board.columnOrder.filter((id) => id !== fromColumnId)
    if (otherColumnIds.length === 0) return
    const toColumnId = pickRandom(otherColumnIds)
    const toColumn = board.columns[toColumnId]
    if (!toColumn) return

    const newPosition = randInt(0, toColumn.cardIds.length)
    const user = pickRandom(OTHER_USERS)

    // Update internal snapshot
    this.applyMoveToSnapshot(cardId, fromColumnId, toColumnId, newPosition)

    // Emit via event bus with simulated latency
    eventBus.emitWithLatency('card_moved', {
      cardId,
      fromColumnId,
      toColumnId,
      fromPosition: card.position,
      toPosition: newPosition,
      userId: user.id,
    })

    // Also set the acting user's presence to "viewing" the moved card
    this.setUserViewing(user, cardId)
  }

  // ── Simulate: Create Card ───────────────────────────────────────────────

  private simulateCreateCard(): void {
    const board = this.boardSnapshot!
    if (board.columnOrder.length === 0) return

    // Prefer adding to one of the first two columns (backlog / to-do)
    const targetColumnId =
      board.columnOrder.length > 1
        ? pickRandom(board.columnOrder.slice(0, 2))
        : board.columnOrder[0]

    const column = board.columns[targetColumnId]
    if (!column) return

    const user = pickRandom(OTHER_USERS)
    const now = new Date().toISOString()

    const card: Card = {
      id: uid('card'),
      title: pickRandom(CARD_TITLES),
      description: pickRandom(CARD_DESCRIPTIONS),
      columnId: targetColumnId,
      position: column.cardIds.length,
      assignee: Math.random() < 0.6 ? user : null,
      labels: this.randomLabels(),
      priority: pickRandom(PRIORITIES),
      dueDate: Math.random() < 0.4 ? this.randomFutureDate() : null,
      subTasks: [],
      createdAt: now,
      updatedAt: now,
      version: 1,
    }

    // Update internal snapshot
    this.applyCreateToSnapshot(card)

    eventBus.emitWithLatency('card_created', {
      card,
      userId: user.id,
    })

    this.setUserViewing(user, card.id)
  }

  // ── Simulate: Update Card ───────────────────────────────────────────────

  private simulateUpdateCard(): void {
    const board = this.boardSnapshot!
    const cardIds = Object.keys(board.cards)
    if (cardIds.length === 0) return

    const cardId = pickRandom(cardIds)
    const card = board.cards[cardId]
    const user = pickRandom(OTHER_USERS)

    // Decide what to update
    const updateType = Math.random()
    const now = new Date().toISOString()
    let updatedCard: Card

    if (updateType < 0.4) {
      // Change priority
      const newPriority = pickRandom(PRIORITIES.filter((p) => p !== card.priority))
      updatedCard = {
        ...card,
        priority: newPriority,
        updatedAt: now,
        version: card.version + 1,
      }
    } else if (updateType < 0.7) {
      // Change title
      const newTitle = pickRandom(CARD_TITLES.filter((t) => t !== card.title))
      updatedCard = {
        ...card,
        title: newTitle,
        updatedAt: now,
        version: card.version + 1,
      }
    } else if (updateType < 0.85) {
      // Change assignee
      const newAssignee = pickRandom(OTHER_USERS)
      updatedCard = {
        ...card,
        assignee: newAssignee,
        updatedAt: now,
        version: card.version + 1,
      }
    } else {
      // Change labels
      updatedCard = {
        ...card,
        labels: this.randomLabels(),
        updatedAt: now,
        version: card.version + 1,
      }
    }

    // Update snapshot
    this.boardSnapshot!.cards[cardId] = updatedCard

    eventBus.emitWithLatency('card_updated', {
      card: updatedCard,
      userId: user.id,
    })

    this.setUserViewing(user, cardId)
  }

  // ── Presence Updates ────────────────────────────────────────────────────

  private emitPresenceUpdates(): void {
    if (!this.running) return

    for (const user of OTHER_USERS) {
      const existing = this.presenceState.get(user.id)
      if (!existing) continue

      // Randomly toggle online/offline (small chance to go offline)
      const isOnline = Math.random() < 0.95 ? true : !existing.isOnline

      // Drift cursor position slightly
      const prevX = existing.cursorPosition?.x ?? 600
      const prevY = existing.cursorPosition?.y ?? 400
      const cursorPosition = isOnline
        ? {
            x: Math.max(50, Math.min(1400, prevX + randInt(-80, 80))),
            y: Math.max(50, Math.min(800, prevY + randInt(-60, 60))),
          }
        : undefined

      // Occasionally start or stop viewing a card
      let viewingCardId = existing.viewingCardId
      if (isOnline && this.boardSnapshot) {
        const cardIds = Object.keys(this.boardSnapshot.cards)
        if (Math.random() < 0.15 && cardIds.length > 0) {
          viewingCardId = pickRandom(cardIds)
        } else if (Math.random() < 0.1) {
          viewingCardId = undefined
        }
      } else {
        viewingCardId = undefined
      }

      const presence: UserPresence = {
        userId: user.id,
        isOnline,
        lastSeen: new Date().toISOString(),
        cursorPosition,
        viewingCardId,
      }

      this.presenceState.set(user.id, presence)
      eventBus.emit('presence_update', { presence, user })
    }
  }

  // ── Snapshot Mutation Helpers ────────────────────────────────────────────

  private applyMoveToSnapshot(
    cardId: string,
    fromColumnId: string,
    toColumnId: string,
    toPosition: number,
  ): void {
    const board = this.boardSnapshot!
    const card = board.cards[cardId]
    if (!card) return

    const fromColumn = board.columns[fromColumnId]
    const toColumn = board.columns[toColumnId]
    if (!fromColumn || !toColumn) return

    // Remove from source
    fromColumn.cardIds = fromColumn.cardIds.filter((id) => id !== cardId)

    // Insert into target
    const clamped = Math.max(0, Math.min(toPosition, toColumn.cardIds.length))
    toColumn.cardIds.splice(clamped, 0, cardId)

    // Update card
    card.columnId = toColumnId
    card.position = clamped
    card.updatedAt = new Date().toISOString()
    card.version += 1

    // Recalculate positions
    fromColumn.cardIds.forEach((id, idx) => {
      if (board.cards[id]) board.cards[id].position = idx
    })
    toColumn.cardIds.forEach((id, idx) => {
      if (board.cards[id]) board.cards[id].position = idx
    })
  }

  private applyCreateToSnapshot(card: Card): void {
    const board = this.boardSnapshot!
    const column = board.columns[card.columnId]
    if (!column) return

    board.cards[card.id] = card
    column.cardIds.push(card.id)
  }

  // ── Misc Helpers ────────────────────────────────────────────────────────

  private setUserViewing(user: User, cardId: string): void {
    const existing = this.presenceState.get(user.id)
    if (!existing) return

    const presence: UserPresence = {
      ...existing,
      viewingCardId: cardId,
      lastSeen: new Date().toISOString(),
    }
    this.presenceState.set(user.id, presence)
    eventBus.emit('presence_update', { presence, user })
  }

  private randomLabels(): string[] {
    const count = randInt(0, 2)
    if (count === 0) return []
    const shuffled = [...LABEL_IDS].sort(() => Math.random() - 0.5)
    return shuffled.slice(0, count)
  }

  private randomFutureDate(): string {
    const now = Date.now()
    const daysAhead = randInt(1, 30)
    return new Date(now + daysAhead * 86_400_000).toISOString()
  }
}

// ─── Singleton Instance ──────────────────────────────────────────────────────

const simulatedUserService = new SimulatedUserService()
export default simulatedUserService
