export type Route = { name: 'start' } | { name: 'year'; year: number } | { name: 'end' } | { name: 'forge' }

export function parseRoute(hash: string): Route {
  if (hash === '#/2046') return { name: 'end' }
  if (hash === '#/forge') return { name: 'forge' }
  const year = /^#\/year\/(\d{4})$/.exec(hash)?.[1]
  return year ? { name: 'year', year: Number(year) } : { name: 'start' }
}
