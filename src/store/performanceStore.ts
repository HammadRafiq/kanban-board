import { create } from 'zustand'
import type { PerformanceMetrics } from '@/types'

interface PerformanceState {
  metrics: PerformanceMetrics
  setMetric: <K extends keyof PerformanceMetrics>(key: K, value: PerformanceMetrics[K]) => void
  resetMetrics: () => void
}

const INITIAL_METRICS: PerformanceMetrics = {
  initialLoadTime: 0,
  lastInteractionTime: 0,
  memoryUsage: 0,
  renderCount: 0,
  fps: 60,
}

export const usePerformanceStore = create<PerformanceState>()((set) => ({
  metrics: { ...INITIAL_METRICS },

  setMetric: (key, value) =>
    set((state) => {
      if (state.metrics[key] === value) return state
      return { metrics: { ...state.metrics, [key]: value } }
    }),

  resetMetrics: () =>
    set({ metrics: { ...INITIAL_METRICS } }),
}))
