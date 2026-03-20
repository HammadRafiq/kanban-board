# Architecture

## Overview

This document describes the architecture decisions, trade-offs, and design rationale behind the Real-Time Collaborative Kanban Board application.

## State Architecture

### Why Zustand?

I chose **Zustand** over Redux Toolkit, Jotai, or React Context for several reasons:

1. **Minimal boilerplate** — No providers, no action creators, no reducers. State logic lives in one place.
2. **Selector-based subscriptions** — Components only re-render when the specific slice of state they subscribe to changes. This is critical when rendering 500+ cards.
3. **Outside-React access** — `useBoardStore.getState()` lets services (event bus handlers, simulated users) read/write state without hooks. This avoids the "how do I access state outside a component" problem that plagues Context-based approaches.
4. **Middleware composition** — `subscribeWithSelector` enables fine-grained subscriptions for performance.

### State Separation

The state is split into three independent stores:

```
┌──────────────────────────────────────────────────────┐
│  boardStore          — Board, columns, cards         │
│  (server state)        Normalized: Record<id, entity>│
├──────────────────────────────────────────────────────┤
│  uiStore             — Theme, modals, filters,       │
│  (UI state)            side panels, creation state   │
├──────────────────────────────────────────────────────┤
│  collaborationStore  — Presence, activity feed,      │
│  (ephemeral state)     conflict events               │
├──────────────────────────────────────────────────────┤
│  undoStore           — Command history for undo/redo │
│  (command history)     past[] and future[] stacks    │
└──────────────────────────────────────────────────────┘
```

**Why separate stores?**
- UI state changes (opening a modal) should never trigger re-renders in card components.
- Collaboration state (presence cursors) updates at 2-second intervals — it must not cause board re-renders.
- The undo stack stores closures (execute/undo functions) which shouldn't be serialized with board state.

### Normalized State

Board state is normalized:

```typescript
{
  columns: Record<string, Column>,   // O(1) lookup
  columnOrder: string[],             // Preserves order
  cards: Record<string, Card>,       // O(1) lookup
}
```

Each `Column` contains a `cardIds: string[]` array for ordering. This means:
- Moving a card is an O(n) splice on two arrays, not a nested state restructure.
- Updating a card's title doesn't touch the column state.
- Filtering/searching iterates `cards` by ID without traversing nested structures.

**Trade-off**: More bookkeeping when moving cards (must update both the card's `columnId` and the column's `cardIds`). Worth it for the performance and simplicity of reads.

## Real-Time Collaboration Strategy

### Simulated Backend

The "backend" is an in-memory JavaScript object with async methods that add 200-800ms random latency. This simulates the key characteristics of a real API:
- **Network delay** — Every operation has unpredictable latency.
- **Failure rate** — 5% of requests randomly fail, testing error handling and optimistic update rollbacks.
- **Version tracking** — Cards have a `version` field that increments on each mutation, enabling conflict detection.

### Event Bus

A typed `EventBus` class acts as the WebSocket layer:

```
SimulatedUsers ──emit──> EventBus ──notify──> App.tsx handlers ──> Store updates
User actions ──────────> Store (optimistic) ──> Backend (confirm/reject)
```

Events are strongly typed via a `EventMap` interface, preventing payload mismatches at compile time.

### Conflict Resolution

The strategy is **last-write-wins with notification**:

1. User drags a card to "Review".
2. Simultaneously, a simulated user moves the same card to "Done".
3. The remote event arrives via the event bus.
4. The board applies the remote change (last-write-wins).
5. A `ConflictEvent` is created and shown in the activity feed.

**Why last-write-wins?** In a real-time Kanban board, operations are typically commutative (moves, updates). The cost of a conflict is low (card ends up in wrong column), and it's immediately visible. A full CRDT would be over-engineered for card-level operations. For a collaborative card description editor, CRDTs would be warranted — but that's a different scope.

### Optimistic Updates

All user actions update the local store immediately, then sync with the simulated backend. If the backend rejects (5% failure rate), the undo system can roll back. This gives the UI a snappy feel despite simulated latency.

## Performance Strategy

### What We Virtualize

Columns with **50+ cards** use `@tanstack/react-virtual` for windowed rendering. The threshold of 50 was chosen because:
- Below 50 cards, DOM rendering is fast enough that virtualization overhead (measuring, absolute positioning) isn't worth it.
- Above 50 cards, the DOM node count causes measurable jank during drag operations.

### What We Memoize

- `CardComponent` — Wrapped in `React.memo`. Cards are the most numerous component; preventing unnecessary re-renders is critical.
- `ColumnComponent` — Wrapped in `React.memo`. Receives cards as props; only re-renders when its specific cards change.
- `PresenceIndicators`, `ActivityFeed`, `AnalyticsDashboard`, `PerformanceDashboard` — All memoized. These live in side panels and shouldn't re-render during board interactions.
- `useMemo` on filtered card lists within columns — Filtering 500+ cards on every render would be expensive.

### What We Don't Memoize

- `Board` — It re-renders on every board state change (column order, card positions). Memoizing it would require deep comparison of the entire board, which costs more than the render itself.
- `Header` — Renders infrequently and has minimal DOM. Memo overhead > render cost.
- Event handlers in `CardDetail` — The modal is only open for one card at a time. Memoizing every handler adds complexity for zero perceptible benefit.

### Drag-and-Drop Performance

`@dnd-kit` was chosen over `react-beautiful-dnd` because:
1. It supports both pointer and keyboard sensors natively (accessibility).
2. It uses CSS transforms instead of DOM reflows during drag, maintaining 60fps.
3. `DragOverlay` renders the dragged item in a portal, preventing layout recalculations in the source column.

### Performance Metrics

The app tracks and displays:
- **FPS** — Measured via `requestAnimationFrame` loop.
- **Initial load time** — `performance.now()` delta from module load to first render.
- **Interaction-to-paint** — Tracked on drag operations.
- **Memory usage** — `performance.memory.usedJSHeapSize` (Chrome only).
- **Render count** — Incremented on each App re-render.

## Component Architecture

```
App
├── Header
│   ├── PresenceIndicators
│   ├── SearchFilter
│   ├── ThemeToggle
│   └── [Undo/Redo, Simulation, Panel toggles]
├── Board (DndContext)
│   └── ColumnComponent[] (SortableContext)
│       └── CardComponent[] (SortableContext + virtual list)
├── Side Panel (conditional)
│   ├── ActivityFeed
│   ├── AnalyticsDashboard
│   └── PerformanceDashboard
├── CardDetail (Modal)
└── ARIA live region
```

### Key Boundaries

- **Board ↔ Column**: Board owns the DnD context and column order. Columns own their card list and card-level DnD.
- **Column ↔ Card**: Columns pass cards as props. Cards are self-contained display components that don't know about their column.
- **CardDetail (Modal)**: Lazy-loaded content — reads full card data only when opened. Editing happens through the store, not through prop drilling.
- **Side Panels**: Completely independent of the board. They subscribe to their own store slices and never cause board re-renders.

## Undo/Redo (Command Pattern)

Every undoable action creates a `Command` object:

```typescript
interface Command {
  id: string
  type: CommandType
  description: string
  execute: () => void  // closure over the action
  undo: () => void     // closure over the inverse action
}
```

The `undoStore` maintains a `past[]` and `future[]` stack (max 50 entries). When a new action is executed, the `future` stack is cleared (standard undo/redo behavior).

**Trade-off**: Closures capture state at creation time. If the board state changes significantly between executing and undoing a command (e.g., the target column was deleted), the undo may fail silently. In production, each command would validate preconditions before executing.

## Accessibility

- **Skip link** — "Skip to board" link for keyboard users.
- **ARIA roles** — `role="article"` on cards, `role="region"` on columns, `role="dialog"` on modals, `role="log"` on activity feed.
- **Keyboard navigation** — Cards are focusable (`tabIndex={0}`), openable with Enter/Space. Ctrl+Z/Y for undo/redo. Ctrl+K for search. Escape to close modals.
- **Focus management** — Modal traps focus, restores focus on close.
- **Screen reader** — `aria-live="polite"` region for announcements. Cards announce their title, priority, and column.
- **DnD keyboard** — `@dnd-kit` KeyboardSensor allows drag-and-drop with arrow keys.

## Trade-offs & Future Work

### What I'd Do Differently at 10x Scale

1. **Server-side state** — Replace in-memory backend with a real WebSocket + database. Use operational transforms or CRDTs for concurrent editing.
2. **Pagination** — Don't load all 5000+ cards at once. Paginate per-column with infinite scroll.
3. **Web Workers** — Move filtering and search to a worker thread to keep the main thread free for rendering.
4. **State persistence** — Add IndexedDB caching for offline support with sync queue.
5. **Micro-frontends** — Split analytics dashboard into a lazy-loaded route/chunk.

### Shortcuts Taken

1. **No real backend** — All state is in-memory. A production app would need WebSocket connections, authentication, and database persistence.
2. **Simplified conflict resolution** — Last-write-wins is pragmatic but loses data. A production system would use version vectors or CRDTs.
3. **No offline support** — The challenge listed this as a bonus. With the event bus architecture, adding a service worker sync queue would be straightforward.
4. **Sub-task ordering** — Sub-tasks are append-only. A production app would support drag-to-reorder.
5. **Simulated users are predictable** — They pick random actions. A more realistic simulation would model user workflows (create → assign → move through columns).
