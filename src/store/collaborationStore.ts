import { create } from 'zustand'
import type { ActivityEntry, ConflictEvent, UserPresence } from '@/types'
import { SIMULATED_USERS } from '@/types'
import { nanoid } from 'nanoid'

interface CollaborationState {
  // Presence
  presences: Record<string, UserPresence>
  updatePresence: (userId: string, presence: Partial<UserPresence>) => void
  getOnlineUsers: () => UserPresence[]

  // Activity Feed
  activities: ActivityEntry[]
  addActivity: (activity: Omit<ActivityEntry, 'id' | 'timestamp'>) => void
  clearActivities: () => void

  // Conflicts
  conflicts: ConflictEvent[]
  addConflict: (conflict: Omit<ConflictEvent, 'id' | 'timestamp' | 'resolved'>) => void
  resolveConflict: (conflictId: string) => void
  getUnresolvedConflicts: () => ConflictEvent[]

  // Initialize presence for all users
  initPresences: () => void
}

export const useCollaborationStore = create<CollaborationState>()((set, get) => ({
  presences: {},
  activities: [],
  conflicts: [],

  updatePresence: (userId, presence) =>
    set((state) => ({
      presences: {
        ...state.presences,
        [userId]: {
          ...state.presences[userId],
          userId,
          isOnline: state.presences[userId]?.isOnline ?? false,
          lastSeen: new Date().toISOString(),
          ...presence,
        },
      },
    })),

  getOnlineUsers: () => {
    const { presences } = get()
    return Object.values(presences).filter((p) => p.isOnline)
  },

  addActivity: (activity) =>
    set((state) => {
      const entry: ActivityEntry = {
        ...activity,
        id: `act-${nanoid(6)}`,
        timestamp: new Date().toISOString(),
      }
      // Keep last 100 activities
      const activities = [entry, ...state.activities].slice(0, 100)
      return { activities }
    }),

  clearActivities: () => set({ activities: [] }),

  addConflict: (conflict) =>
    set((state) => {
      const event: ConflictEvent = {
        ...conflict,
        id: `conflict-${nanoid(6)}`,
        timestamp: new Date().toISOString(),
        resolved: false,
      }
      return { conflicts: [event, ...state.conflicts] }
    }),

  resolveConflict: (conflictId) =>
    set((state) => ({
      conflicts: state.conflicts.map((c) =>
        c.id === conflictId ? { ...c, resolved: true } : c
      ),
    })),

  getUnresolvedConflicts: () => {
    return get().conflicts.filter((c) => !c.resolved)
  },

  initPresences: () => {
    const presences: Record<string, UserPresence> = {}
    SIMULATED_USERS.forEach((user) => {
      presences[user.id] = {
        userId: user.id,
        isOnline: user.id === 'user-1', // Current user is always online
        lastSeen: new Date().toISOString(),
      }
    })
    set({ presences })
  },
}))
