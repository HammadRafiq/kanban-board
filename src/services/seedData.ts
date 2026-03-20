import { nanoid } from 'nanoid'
import type { Board, Card, Column, Priority, SubTask, User } from '@/types'
import { SIMULATED_USERS, DEFAULT_LABELS } from '@/types'

// ─── Realistic Card Titles ──────────────────────────────────────────────────

const CARD_TITLES: string[] = [
  // Authentication & Authorization
  'Implement OAuth2 flow',
  'Add SAML SSO integration',
  'Fix session expiration handling',
  'Implement JWT refresh token rotation',
  'Add multi-factor authentication',
  'Create role-based access control middleware',
  'Migrate password hashing to Argon2',
  'Add API key management dashboard',
  'Implement account lockout after failed attempts',
  'Fix CORS policy for subdomain auth',

  // API & Backend
  'Add pagination to users API',
  'Refactor database connection pool',
  'Implement rate limiting on public endpoints',
  'Add GraphQL subscriptions for real-time data',
  'Create webhook delivery retry mechanism',
  'Fix N+1 query in project listing',
  'Implement cursor-based pagination',
  'Add request validation middleware',
  'Create audit logging service',
  'Optimize bulk insert performance',

  // Frontend & UI
  'Fix memory leak in dashboard component',
  'Implement virtual scrolling for large lists',
  'Add skeleton loading states',
  'Refactor modal system to use portals',
  'Fix z-index stacking context issues',
  'Implement drag-and-drop file upload',
  'Add keyboard navigation to dropdown menus',
  'Create reusable data table component',
  'Fix layout shift during image loading',
  'Implement responsive sidebar navigation',

  // Performance
  'Optimize webpack bundle size',
  'Add service worker for offline caching',
  'Implement lazy loading for route components',
  'Fix excessive re-renders in notification panel',
  'Add database query result caching with Redis',
  'Optimize image assets with WebP conversion',
  'Implement request deduplication layer',
  'Profile and fix slow test suite execution',
  'Add CDN configuration for static assets',
  'Fix memory leak in WebSocket reconnection logic',

  // Testing
  'Write integration tests for checkout flow',
  'Add E2E tests for user onboarding',
  'Create test fixtures for payment processing',
  'Fix flaky Cypress test for modal dialogs',
  'Add snapshot tests for email templates',
  'Implement contract tests for microservices',
  'Write load tests for search endpoint',
  'Add visual regression tests for design system',
  'Create mock server for external API dependencies',
  'Fix test database cleanup between runs',

  // DevOps & Infrastructure
  'Set up GitHub Actions CI pipeline',
  'Configure auto-scaling for production cluster',
  'Add Terraform modules for new staging env',
  'Fix Docker build cache invalidation',
  'Implement blue-green deployment strategy',
  'Set up centralized log aggregation with ELK',
  'Configure database replication failover',
  'Add Prometheus metrics for API latency',
  'Create Helm chart for Kubernetes deployment',
  'Fix SSL certificate auto-renewal script',

  // Database
  'Design schema for multi-tenant support',
  'Add database migration for user preferences',
  'Implement soft delete across all entities',
  'Create materialized view for analytics dashboard',
  'Fix deadlock in concurrent transaction handling',
  'Add full-text search index to articles table',
  'Migrate from MongoDB to PostgreSQL',
  'Implement database connection health checks',
  'Create data archival strategy for old records',
  'Optimize slow query on reports table join',

  // Features
  'Build notification preferences UI',
  'Implement dark mode toggle',
  'Add CSV export for analytics reports',
  'Create user profile settings page',
  'Implement real-time collaborative editing',
  'Add in-app changelog and release notes',
  'Build custom dashboard widget system',
  'Implement advanced search with filters',
  'Add Stripe integration for billing',
  'Create team invitation workflow',

  // Bug Fixes
  'Fix timezone display in activity feed',
  'Resolve race condition in order processing',
  'Fix broken pagination on mobile viewport',
  'Correct currency formatting for non-USD locales',
  'Fix dropdown menu clipping inside scroll container',
  'Resolve duplicate webhook deliveries',
  'Fix incorrect date sorting in table component',
  'Resolve file upload timeout for large files',
  'Fix accessibility focus trap in modal component',
  'Correct state desync after optimistic update failure',

  // Documentation
  'Write API documentation for v2 endpoints',
  'Create architecture decision records',
  'Update onboarding guide for new developers',
  'Document deployment runbook for production',
  'Add JSDoc comments to shared utility functions',
  'Create troubleshooting guide for common issues',
  'Write data model documentation',
  'Document environment variable configuration',
  'Create component storybook examples',
  'Update REST API changelog',

  // Design & UX
  'Redesign settings page layout',
  'Create icon set for navigation menu',
  'Design empty state illustrations',
  'Implement toast notification system',
  'Redesign onboarding flow screens',
  'Create responsive email templates',
  'Design data visualization charts',
  'Implement micro-interactions for button states',
  'Redesign error pages (404, 500)',
  'Create consistent spacing design tokens',

  // Security
  'Implement Content Security Policy headers',
  'Add input sanitization for markdown renderer',
  'Conduct dependency vulnerability audit',
  'Implement encrypted file storage at rest',
  'Add brute-force protection on login endpoint',
  'Fix XSS vulnerability in comment rendering',
  'Implement secrets rotation automation',
  'Add CSRF protection to form submissions',
  'Review and tighten IAM policies',
  'Implement audit trail for admin actions',

  // Mobile
  'Fix touch event handling on iOS Safari',
  'Optimize network requests for mobile data',
  'Implement pull-to-refresh on feed page',
  'Fix viewport scaling on Android Chrome',
  'Add haptic feedback for drag interactions',

  // Miscellaneous
  'Set up feature flag management system',
  'Create seed script for local development',
  'Implement A/B testing framework',
  'Add i18n support for Japanese locale',
  'Create CLI tool for database seeding',
  'Implement event sourcing for order history',
  'Add OpenTelemetry distributed tracing',
  'Create shared ESLint config package',
  'Implement circuit breaker for external APIs',
  'Build admin dashboard for user management',
]

// ─── Realistic Descriptions ─────────────────────────────────────────────────

const DESCRIPTION_TEMPLATES: string[] = [
  `## Context
This task addresses a critical gap in our current system. Several users have reported issues, and the team agreed on the approach during last sprint's planning session.

## Acceptance Criteria
- [ ] Feature works as described in the design spec
- [ ] Unit tests cover the main logic paths
- [ ] No regressions in existing functionality

## Technical Notes
Consider using the existing \`ServiceBase\` pattern for consistency. Check the wiki for related architecture decisions.`,

  `## Problem
The current implementation causes performance degradation under heavy load. Monitoring shows P99 latency spikes during peak hours.

## Proposed Solution
Refactor the hot path to use batch processing instead of individual operations. Introduce a queue-based approach for non-critical updates.

## Impact
- Reduces average response time by ~40%
- Lowers database connection pressure
- Improves user experience during peak usage`,

  `## Summary
Implement the feature as outlined in the product brief. This is a key deliverable for the Q2 roadmap and has dependencies with the mobile team.

## Requirements
1. Must support both desktop and mobile viewports
2. Needs to integrate with the existing analytics pipeline
3. Should gracefully degrade when the backend service is unavailable

## Design Link
See Figma mockup in the project channel.`,

  `## Description
Fix the reported bug where users experience unexpected behavior during specific edge cases. The root cause has been identified in the state management layer.

## Steps to Reproduce
1. Navigate to the affected page
2. Perform the triggering action rapidly
3. Observe the incorrect state

## Root Cause
Race condition between the async data fetch and local state update. The component unmounts before the promise resolves.`,

  `## Overview
Add comprehensive test coverage for the module. Current coverage is at 45% and the target is 80%.

## Scope
- Happy path scenarios
- Error handling and edge cases
- Integration with downstream services (use mocks)
- Performance benchmarks for critical operations

## Notes
Use the shared test utilities from \`@/test/helpers\`. Follow the AAA pattern (Arrange, Act, Assert).`,

  `## Background
This improvement was requested by multiple enterprise customers during the last feedback cycle. It aligns with our goal of supporting larger team configurations.

## Specification
- Support up to 500 concurrent users per workspace
- Maintain sub-200ms response times
- Include proper error messages for limit violations

## Dependencies
Requires the infrastructure team to provision additional resources.`,

  `## Task
Migrate the legacy component to use the new design system tokens. This is part of the ongoing UI consistency initiative.

## Changes Required
- Replace hardcoded color values with CSS custom properties
- Update typography to match the new type scale
- Ensure all interactive elements meet WCAG 2.1 AA standards

## Testing
Verify visual appearance across all supported browsers and screen sizes.`,

  `## Goal
Set up automated CI/CD pipeline for the new microservice. This will enable the team to ship changes confidently and frequently.

## Pipeline Stages
1. Lint and type-check
2. Unit and integration tests
3. Build Docker image
4. Deploy to staging
5. Run smoke tests
6. Manual approval gate
7. Deploy to production

## Configuration
Store all secrets in the vault. Use ephemeral environments for PR previews.`,

  `## Motivation
The current approach does not scale well as the dataset grows. We need to introduce a more efficient data structure and querying strategy.

## Approach
- Introduce database indexing on frequently queried columns
- Implement result caching with a 5-minute TTL
- Add query performance monitoring

## Rollout Plan
Deploy behind a feature flag and monitor for one week before full rollout.`,

  `## Research
Investigate the feasibility of implementing this feature. Document findings and propose a recommended approach for team review.

## Questions to Answer
1. What are the technical constraints?
2. How do competing products handle this?
3. What is the estimated effort?
4. Are there security implications?

## Deliverable
A brief technical RFC document with pros/cons of each approach.`,

  `## Refactoring
Clean up the module to improve maintainability and reduce technical debt. The current code has grown organically and lacks clear separation of concerns.

## Key Changes
- Extract shared logic into utility functions
- Improve type safety by replacing \`any\` types
- Add inline documentation for complex algorithms
- Remove dead code and unused imports

## Risk
Low risk. No behavioral changes expected. Verify with existing test suite.`,

  `## User Story
As a team admin, I need to manage member permissions so that I can control access to sensitive project areas.

## Acceptance Criteria
- Admin can view all team members and their roles
- Admin can change a member's role via dropdown
- Changes take effect immediately without page reload
- Action is logged in the audit trail

## Design
Follow the existing settings page layout pattern.`,
]

// ─── Sub-task titles ────────────────────────────────────────────────────────

const SUBTASK_TITLES: string[] = [
  'Write unit tests',
  'Update documentation',
  'Code review',
  'QA testing',
  'Update API schema',
  'Create database migration',
  'Add error handling',
  'Implement logging',
  'Performance testing',
  'Accessibility audit',
  'Update changelog',
  'Deploy to staging',
  'Security review',
  'Cross-browser testing',
  'Mobile responsiveness check',
  'Add TypeScript types',
  'Refactor legacy code',
  'Set up monitoring',
  'Write integration tests',
  'Update CI pipeline',
  'Create PR description',
  'Run load tests',
  'Verify in staging environment',
  'Update Storybook stories',
  'Add analytics tracking',
]

// ─── Column Configuration ───────────────────────────────────────────────────

interface ColumnConfig {
  name: string
  wipLimit: number
  /** Approximate weight for card distribution (higher = more cards) */
  weight: number
}

const FULL_COLUMNS: ColumnConfig[] = [
  { name: 'Backlog', wipLimit: 0, weight: 12 },
  { name: 'To Do', wipLimit: 0, weight: 6 },
  { name: 'In Progress', wipLimit: 10, weight: 5 },
  { name: 'Review', wipLimit: 5, weight: 3 },
  { name: 'Done', wipLimit: 0, weight: 7 },
  { name: 'QA', wipLimit: 8, weight: 3 },
  { name: 'Design', wipLimit: 0, weight: 4 },
  { name: 'Research', wipLimit: 0, weight: 4 },
  { name: 'Planning', wipLimit: 0, weight: 5 },
  { name: 'Blocked', wipLimit: 0, weight: 2 },
  { name: 'On Hold', wipLimit: 0, weight: 2 },
  { name: 'Testing', wipLimit: 0, weight: 3 },
  { name: 'Staging', wipLimit: 0, weight: 2 },
  { name: 'Deployed', wipLimit: 0, weight: 6 },
  { name: 'Documentation', wipLimit: 0, weight: 3 },
  { name: 'Bug Triage', wipLimit: 0, weight: 4 },
  { name: 'Sprint 1', wipLimit: 0, weight: 4 },
  { name: 'Sprint 2', wipLimit: 0, weight: 3 },
  { name: 'Sprint 3', wipLimit: 0, weight: 2 },
  { name: 'Archive', wipLimit: 0, weight: 10 },
]

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Deterministic-ish seeded random (mulberry32) so results are reproducible per seed */
function seededRandom(seed: number): () => number {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]
}

function pickN<T>(arr: readonly T[], n: number, rng: () => number): T[] {
  const shuffled = [...arr].sort(() => rng() - 0.5)
  return shuffled.slice(0, n)
}

function randomDate(startDaysAgo: number, endDaysAgo: number, rng: () => number): string {
  const now = Date.now()
  const start = now - startDaysAgo * 86_400_000
  const end = now - endDaysAgo * 86_400_000
  const ts = start + rng() * (end - start)
  return new Date(ts).toISOString()
}

function futureDateOrNull(rng: () => number): string | null {
  if (rng() < 0.35) return null // 35% have no due date
  const daysAhead = Math.floor(rng() * 60) - 10 // some overdue
  const ts = Date.now() + daysAhead * 86_400_000
  return new Date(ts).toISOString()
}

// ─── Card Generation ────────────────────────────────────────────────────────

function generateCard(
  columnId: string,
  position: number,
  titleIndex: number,
  rng: () => number,
): Card {
  const title = CARD_TITLES[titleIndex % CARD_TITLES.length]
  const description = pick(DESCRIPTION_TEMPLATES, rng)
  const priority: Priority = pick(['P0', 'P1', 'P2', 'P3', 'P4'] as const, rng)

  const assignee: User | null = rng() < 0.8 ? pick(SIMULATED_USERS, rng) : null

  const labelCount = Math.floor(rng() * 3)
  const labels = pickN(
    DEFAULT_LABELS.map((l) => l.id),
    labelCount,
    rng,
  )

  const subTaskCount = Math.floor(rng() * 5)
  const subTasks: SubTask[] = pickN(SUBTASK_TITLES, subTaskCount, rng).map((stTitle) => ({
    id: nanoid(),
    title: stTitle,
    completed: rng() < 0.5,
  }))

  const createdAt = randomDate(90, 1, rng)
  const updatedAt = randomDate(30, 0, rng)

  return {
    id: nanoid(),
    title,
    description,
    columnId,
    position,
    assignee,
    labels,
    priority,
    dueDate: futureDateOrNull(rng),
    subTasks,
    createdAt,
    updatedAt,
    version: 1,
  }
}

// ─── Board Generation ───────────────────────────────────────────────────────

function buildBoard(
  columnConfigs: ColumnConfig[],
  totalCards: number,
  seed: number,
): Board {
  const rng = seededRandom(seed)

  // Build columns
  const columns: Record<string, Column> = {}
  const columnOrder: string[] = []
  const columnEntries: { id: string; weight: number }[] = []

  columnConfigs.forEach((cfg, index) => {
    const id = nanoid()
    columns[id] = {
      id,
      title: cfg.name,
      position: index,
      wipLimit: cfg.wipLimit,
      cardIds: [],
    }
    columnOrder.push(id)
    columnEntries.push({ id, weight: cfg.weight })
  })

  // Distribute cards across columns weighted by weight
  const totalWeight = columnEntries.reduce((sum, c) => sum + c.weight, 0)
  const cardDistribution: { columnId: string; count: number }[] = columnEntries.map((entry) => ({
    columnId: entry.id,
    count: Math.max(1, Math.round((entry.weight / totalWeight) * totalCards)),
  }))

  // Adjust to hit target exactly
  const currentTotal = cardDistribution.reduce((s, d) => s + d.count, 0)
  const diff = totalCards - currentTotal
  if (diff > 0) {
    // Add extra cards to the first column (Backlog)
    cardDistribution[0].count += diff
  } else if (diff < 0) {
    // Remove from the last column (Archive)
    cardDistribution[cardDistribution.length - 1].count = Math.max(
      1,
      cardDistribution[cardDistribution.length - 1].count + diff,
    )
  }

  // Generate cards
  const cards: Record<string, Card> = {}
  let titleCursor = 0

  for (const dist of cardDistribution) {
    for (let i = 0; i < dist.count; i++) {
      const card = generateCard(dist.columnId, i, titleCursor, rng)
      cards[card.id] = card
      columns[dist.columnId].cardIds.push(card.id)
      titleCursor++
    }
  }

  return {
    id: nanoid(),
    title: 'Kanban Board',
    columns,
    columnOrder,
    cards,
  }
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Generate a fully populated board with 20 columns and 500+ cards.
 * Useful for stress-testing rendering, drag-and-drop, and filtering performance.
 */
export function generateSeedData(): Board {
  return buildBoard(FULL_COLUMNS, 520, 42)
}

/**
 * Generate a minimal board with 5 default columns and 10-15 cards.
 * Useful for unit / integration tests that need a lightweight dataset.
 */
export function generateMinimalSeedData(): Board {
  const minimalColumns: ColumnConfig[] = [
    { name: 'Backlog', wipLimit: 0, weight: 4 },
    { name: 'To Do', wipLimit: 0, weight: 3 },
    { name: 'In Progress', wipLimit: 5, weight: 2 },
    { name: 'Review', wipLimit: 3, weight: 2 },
    { name: 'Done', wipLimit: 0, weight: 2 },
  ]
  return buildBoard(minimalColumns, 13, 7)
}
