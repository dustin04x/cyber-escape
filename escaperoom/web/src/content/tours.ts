import { EXHIBITS } from './exhibits'
import type { ExhibitId } from './types'

export type TourId = 'express' | 'ciel' | 'cachee'

export interface Tour {
  id: TourId
  stops: readonly ExhibitId[]
  /** The hidden side is open when a stop of this tour opens. */
  hiddenFirst: boolean
}

export const TOURS: Readonly<Record<TourId, Tour>> = {
  express: { id: 'express', stops: ['crispr', 'dart', 'musee'], hiddenFirst: false },
  ciel: { id: 'ciel', stops: ['philae', 'ligo', 'dart'], hiddenFirst: false },
  cachee: { id: 'cachee', stops: EXHIBITS.map((e) => e.id), hiddenFirst: true },
}

export const TOUR_IDS = Object.keys(TOURS) as TourId[]

/** The stop after `current` in the tour, or null at the last stop or when `current` is not in the tour. */
export function nextStop(tour: Tour, current: ExhibitId): ExhibitId | null {
  const i = tour.stops.indexOf(current)
  return i === -1 ? null : (tour.stops[i + 1] ?? null)
}

export function stepOf(tour: Tour, current: ExhibitId): number | null {
  const i = tour.stops.indexOf(current)
  return i === -1 ? null : i + 1
}

export function isLastStop(tour: Tour, current: ExhibitId): boolean {
  return tour.stops[tour.stops.length - 1] === current
}
