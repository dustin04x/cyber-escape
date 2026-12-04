import type { ExhibitId } from './content/types'
import type { Invention, Visit } from './code'
import { EXHIBIT_BY_ID } from './content/exhibits'

export interface FalseMemory {
  id: ExhibitId
  gap: number
  /** Index of the option the visitor picked. Language independent. */
  picked: number
}

export interface MuseumState {
  /** Option index picked for each gap, in order. */
  answers: Readonly<Partial<Record<ExhibitId, readonly number[]>>>
  kept: readonly ExhibitId[]
  falseMemories: readonly FalseMemory[]
  invention: Invention | null
}

export type Action =
  | { type: 'pick'; id: ExhibitId; option: number }
  | { type: 'keep'; id: ExhibitId }
  | { type: 'invent'; invention: Invention }
  | { type: 'restore'; visit: Visit }

export const initialState: MuseumState = { answers: {}, kept: [], falseMemories: [], invention: null }

export const gapCount = (id: ExhibitId): number => EXHIBIT_BY_ID[id].correct.length

/** Index of the gap waiting for an answer, equal to the gap count when complete. */
export function currentGap(state: MuseumState, id: ExhibitId): number {
  return state.answers[id]?.length ?? 0
}

export function isComplete(state: MuseumState, id: ExhibitId): boolean {
  return currentGap(state, id) >= gapCount(id)
}

export function reducer(state: MuseumState, action: Action): MuseumState {
  switch (action.type) {
    case 'pick': {
      const { id, option } = action
      if (!Number.isInteger(option) || option < 0 || option > 2) return state
      if (isComplete(state, id)) return state
      const gap = currentGap(state, id)
      const right = EXHIBIT_BY_ID[id].correct[gap] === option
      return {
        ...state,
        answers: { ...state.answers, [id]: [...(state.answers[id] ?? []), option] },
        falseMemories: right ? state.falseMemories : [...state.falseMemories, { id, gap, picked: option }],
      }
    }
    case 'keep': {
      if (!isComplete(state, action.id) || state.kept.includes(action.id)) return state
      return { ...state, kept: [...state.kept, action.id] }
    }
    case 'invent':
      return { ...state, invention: action.invention }
    case 'restore': {
      // A replayed visit shows its kept stops as complete, with the right words.
      const answers: Partial<Record<ExhibitId, readonly number[]>> = {}
      for (const id of action.visit.kept) answers[id] = [...EXHIBIT_BY_ID[id].correct]
      return { ...initialState, answers, kept: action.visit.kept, invention: action.visit.invention }
    }
    default: {
      const unreachable: never = action
      return unreachable
    }
  }
}
