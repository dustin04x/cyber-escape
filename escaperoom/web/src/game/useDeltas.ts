import { useEffect, useRef, useState } from 'react'
import { GAUGE_IDS } from './content'
import type { Gauges } from './state'

/** The change of each gauge, shown for two seconds after it happens. */
export function useDeltas(values: Gauges): Gauges | null {
  const before = useRef(values)
  const [deltas, setDeltas] = useState<Gauges | null>(null)
  const { health, planet, freedom, sharing } = values
  useEffect(() => {
    const now: Gauges = { health, planet, freedom, sharing }
    if (GAUGE_IDS.every((g) => now[g] === before.current[g])) return
    const change = { ...now }
    for (const g of GAUGE_IDS) change[g] = now[g] - before.current[g]
    before.current = now
    setDeltas(change)
  }, [health, planet, freedom, sharing])
  useEffect(() => {
    if (!deltas) return
    const timer = setTimeout(() => setDeltas(null), 2000)
    return () => clearTimeout(timer)
  }, [deltas])
  return deltas
}
