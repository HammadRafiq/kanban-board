import { Search, X, Filter } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { SIMULATED_USERS, DEFAULT_LABELS, PRIORITY_CONFIG, type Priority } from '@/types'
import { useState } from 'react'

export function SearchFilter() {
  const { filters, setSearchText, toggleAssigneeFilter, toggleLabelFilter, togglePriorityFilter, clearFilters, hasActiveFilters } = useUIStore()
  const [showFilters, setShowFilters] = useState(false)

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        {/* Search input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--color-text-muted)' }}
          />
          <input
            data-search-input
            type="text"
            placeholder="Search cards... (Ctrl+K)"
            value={filters.searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border transition-colors"
            style={{
              backgroundColor: 'var(--color-bg-secondary)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-primary)',
            }}
            aria-label="Search cards"
          />
          {filters.searchText && (
            <button
              onClick={() => setSearchText('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
              aria-label="Clear search"
            >
              <X size={14} style={{ color: 'var(--color-text-muted)' }} />
            </button>
          )}
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-colors ${
            hasActiveFilters() ? 'ring-2' : ''
          }`}
          style={{
            backgroundColor: 'var(--color-bg-secondary)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-secondary)',
          }}
          aria-expanded={showFilters}
          aria-label="Toggle filters"
        >
          <Filter size={14} />
          Filters
          {hasActiveFilters() && (
            <span
              className="ml-1 px-1.5 py-0.5 text-xs rounded-full text-white"
              style={{ backgroundColor: 'var(--color-accent)' }}
            >
              {filters.assigneeIds.length + filters.labelIds.length + filters.priorities.length}
            </span>
          )}
        </button>

        {hasActiveFilters() && (
          <button
            onClick={clearFilters}
            className="text-sm px-2 py-2 rounded-lg transition-colors hover:bg-black/10 dark:hover:bg-white/10"
            style={{ color: 'var(--color-accent)' }}
          >
            Clear all
          </button>
        )}
      </div>

      {/* Filter dropdown */}
      {showFilters && (
        <div
          className="absolute top-full mt-2 left-0 right-0 p-4 rounded-xl border shadow-lg z-40 min-w-[360px]"
          style={{
            backgroundColor: 'var(--color-bg-card)',
            borderColor: 'var(--color-border)',
          }}
        >
          {/* Assignee filters */}
          <div className="mb-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
              Assignee
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {SIMULATED_USERS.map((user) => (
                <button
                  key={user.id}
                  onClick={() => toggleAssigneeFilter(user.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-full border transition-colors ${
                    filters.assigneeIds.includes(user.id) ? 'ring-2' : ''
                  }`}
                  style={{
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-secondary)',
                    backgroundColor: filters.assigneeIds.includes(user.id)
                      ? `${user.color}20`
                      : 'transparent',
                  }}
                >
                  <span>{user.avatar}</span>
                  {user.name}
                </button>
              ))}
            </div>
          </div>

          {/* Label filters */}
          <div className="mb-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
              Labels
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_LABELS.map((label) => (
                <button
                  key={label.id}
                  onClick={() => toggleLabelFilter(label.id)}
                  className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                    filters.labelIds.includes(label.id) ? 'ring-2' : ''
                  }`}
                  style={{
                    borderColor: label.color,
                    color: label.color,
                    backgroundColor: filters.labelIds.includes(label.id)
                      ? `${label.color}20`
                      : 'transparent',
                  }}
                >
                  {label.name}
                </button>
              ))}
            </div>
          </div>

          {/* Priority filters */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
              Priority
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(PRIORITY_CONFIG) as [Priority, { label: string; color: string }][]).map(
                ([key, config]) => (
                  <button
                    key={key}
                    onClick={() => togglePriorityFilter(key)}
                    className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                      filters.priorities.includes(key) ? 'ring-2' : ''
                    }`}
                    style={{
                      borderColor: config.color,
                      color: config.color,
                      backgroundColor: filters.priorities.includes(key)
                        ? `${config.color}20`
                        : 'transparent',
                    }}
                  >
                    {key} - {config.label}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
