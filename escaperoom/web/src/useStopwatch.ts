import { useEffect, useRef, useState } from 'react'

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

// Seconds since the visit began. The visit begins when the component mounts.
export function useStopwatch(): number {
  const start = useRef(Date.now())
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - start.current) / 1000)), 1000)
    return () => window.clearInterval(id)
  }, [])
  return seconds
}
