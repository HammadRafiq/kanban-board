import { useCallback, useEffect, useRef } from 'react'
import { usePerformanceStore } from '@/store/performanceStore'

/**
 * Side-effect-only hook that writes performance metrics to the Zustand store.
 * The store is read directly by PerformanceDashboard via selectors,
 * so metric updates never cause App-level re-renders.
 */
export function usePerformanceMetrics() {
  const setMetric = usePerformanceStore((s) => s.setMetric)
  const frameCountRef = useRef(0)
  const lastTimeRef = useRef(0)
  const renderCountRef = useRef(0)
  const loadStartRef = useRef(0)

  // Initialize refs on mount
  useEffect(() => {
    lastTimeRef.current = performance.now()
    loadStartRef.current = performance.now()
  }, [])

  // Track FPS — writes directly to store, no local state
  useEffect(() => {
    let animationFrameId: number
    let running = true

    const measureFPS = () => {
      if (!running) return
      frameCountRef.current++
      const now = performance.now()
      const delta = now - lastTimeRef.current

      if (delta >= 1000) {
        const fps = Math.round((frameCountRef.current * 1000) / delta)
        frameCountRef.current = 0
        lastTimeRef.current = now
        setMetric('fps', fps)
      }

      animationFrameId = requestAnimationFrame(measureFPS)
    }

    animationFrameId = requestAnimationFrame(measureFPS)

    return () => {
      running = false
      cancelAnimationFrame(animationFrameId)
    }
  }, [setMetric])

  // Track memory usage — writes directly to store
  useEffect(() => {
    const interval = setInterval(() => {
      const perf = performance as Performance & {
        memory?: { usedJSHeapSize: number }
      }
      if (perf.memory) {
        const memoryUsage = Math.round(perf.memory.usedJSHeapSize / 1024 / 1024)
        setMetric('memoryUsage', memoryUsage)
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [setMetric])

  // Mark initial load complete
  const markLoadComplete = useCallback(() => {
    const loadTime = Math.round(performance.now() - loadStartRef.current)
    setMetric('initialLoadTime', loadTime)
  }, [setMetric])

  // Track interaction time
  const trackInteraction = useCallback((startTime: number) => {
    const duration = Math.round(performance.now() - startTime)
    setMetric('lastInteractionTime', duration)
  }, [setMetric])

  // Track renders — increment ref only, sync to store on a timer
  const trackRender = useCallback(() => {
    renderCountRef.current++
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      setMetric('renderCount', renderCountRef.current)
    }, 1000)
    return () => clearInterval(interval)
  }, [setMetric])

  return { markLoadComplete, trackInteraction, trackRender }
}
