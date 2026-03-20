# Real-Time Collaborative Kanban Board

A high-performance, accessible Kanban board built with React 18, TypeScript, and Zustand. Supports real-time collaboration simulation, drag-and-drop, undo/redo, and scales to 500+ cards.

## Quick Start

```bash
npm install
npm start
```

The app runs at `http://localhost:5173`.

## Features

### Core
- **Board & Column Management** — Create, rename, reorder, and delete columns with drag-and-drop. WIP limits with visual indicators.
- **Card System** — Full CRUD with title, Markdown description, assignee, labels (8 types), priority (P0-P4), due dates, and sub-tasks with progress tracking.
- **Drag and Drop** — Cards and columns are draggable via `@dnd-kit`. Maintains 60fps during drag operations. Keyboard-accessible.
- **Search & Filter** — Filter cards by text, assignee, label, or priority. Ctrl+K to focus search.

### Real-Time Collaboration
- **Presence Indicators** — Shows which simulated users are online with avatar dots.
- **Simulated Users** — Click "Simulate Users" to start concurrent user activity (moves, creates, updates).
- **Conflict Resolution** — Last-write-wins with notification when two users act on the same card.
- **Activity Feed** — Real-time log of all actions with user attribution.
- **Optimistic Updates** — UI updates immediately; reconciles with simulated backend (200-800ms latency, 5% failure rate).

### Performance
- **500+ Card Mode** — Click "Perf Test" to load 520 cards across 20 columns.
- **Virtualized Lists** — Columns with 50+ cards use `@tanstack/react-virtual` for windowed rendering.
- **Performance Dashboard** — Real-time FPS, memory usage, load time, and interaction metrics.
- **Memoization** — Targeted `React.memo` on Card and Column components with Zustand selector subscriptions.

### Accessibility
- Full keyboard navigation (arrow keys, Enter, Space, Escape, Tab)
- Screen reader support (ARIA roles, live regions, labels)
- Focus management (modal focus trap, restore on close)
- Skip-to-content link

### Bonus Features
- **Undo/Redo** — Ctrl+Z / Ctrl+Y across all operations (moves, edits, creates, deletes). Command pattern with 50-entry history.
- **Board Analytics** — Cards per column chart, assignee workload heatmap, priority distribution, cycle time stats, WIP violations.
- **Performance Dashboard** — FPS gauge, memory usage, render count, load time, with scoring.

### Theme
- Light/dark mode with system preference detection
- Manual toggle between light, dark, and system
- Persisted in localStorage

## Tech Stack

| Category | Choice | Why |
|---|---|---|
| Framework | React 18+ | Required by challenge |
| Language | TypeScript (strict) | Type safety, domain modeling |
| State | Zustand | Minimal boilerplate, selector subscriptions, outside-React access |
| DnD | @dnd-kit | Accessible, performant, keyboard support |
| Virtualization | @tanstack/react-virtual | Lightweight, flexible |
| Styling | Tailwind CSS v4 | Rapid development, responsive utilities |
| Markdown | react-markdown + remark-gfm | Card descriptions |
| Icons | lucide-react | Tree-shakeable, consistent |
| Testing | Vitest + Testing Library | Fast, Vite-native |
| Build | Vite | Fast HMR, optimized builds |

## Project Structure

```
src/
├── types/           # Domain types (Card, Column, Board, etc.)
├── store/           # Zustand stores (board, UI, collaboration, undo)
├── services/        # Event bus, simulated backend, seed data, simulated users
├── hooks/           # Custom hooks (theme, keyboard shortcuts, performance)
├── components/
│   ├── Board/       # Board and Column components with DnD
│   ├── Card/        # Card display and detail modal
│   ├── Header/      # App header with controls
│   ├── Common/      # Modal, SearchFilter, ThemeToggle
│   ├── Collaboration/ # PresenceIndicators, ActivityFeed
│   ├── Analytics/   # Board analytics dashboard
│   └── Performance/ # Performance metrics dashboard
└── test/            # Unit and integration tests
```

## Testing

```bash
npm test            # Run all tests
npm run test:watch  # Watch mode
```

Tests cover:
- **State management** — Board store operations (CRUD, moves, WIP limits, conflict resolution)
- **Undo/Redo** — Command execution, undo, redo, history limits
- **Seed data** — Generation correctness (500+ cards, column distribution, determinism)

## Scripts

| Command | Description |
|---|---|
| `npm start` | Start dev server |
| `npm run dev` | Start dev server |
| `npm run build` | Type-check + production build |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript type-check |
| `npm test` | Run tests |
| `npm run preview` | Preview production build |

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Z` | Undo |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo |
| `Ctrl+K` or `/` | Focus search |
| `N` | Create new card (first column) |
| `Escape` | Close modal / cancel |
| `Enter` / `Space` | Open focused card |
| `Tab` | Navigate between elements |

## Deployment

Deployed on Vercel: [Live Demo](https://kanban-board-henna-eta.vercel.app)
