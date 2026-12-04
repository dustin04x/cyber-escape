export function prefersMoreContrast(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-contrast: more)').matches
}

/** Calls `onMore` whenever the visitor's system starts asking for more contrast. Returns a cleanup. */
export function watchMoreContrast(onMore: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia('(prefers-contrast: more)')
  const handler = (e: MediaQueryListEvent) => {
    if (e.matches) onMore()
  }
  query.addEventListener?.('change', handler)
  return () => query.removeEventListener?.('change', handler)
}
