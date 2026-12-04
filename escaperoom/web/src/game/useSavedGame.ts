import { useEffect, useState } from 'react'
import type { Content } from './content'
import { SAVE_KEY, restore, serialize, type Game } from './state'

/** The game, kept in this browser only. `kept` is false when storage is blocked. */
export function useSavedGame(content: Content): [Game, (game: Game) => void, boolean] {
  const [first] = useState(() => {
    try {
      const saved = window.localStorage.getItem(SAVE_KEY)
      window.localStorage.setItem(`${SAVE_KEY}.probe`, '1')
      window.localStorage.removeItem(`${SAVE_KEY}.probe`)
      return { game: restore(content, saved), kept: true }
    } catch {
      return { game: restore(content, null), kept: false }
    }
  })
  const [game, setGame] = useState(first.game)
  const [kept, setKept] = useState(first.kept)
  useEffect(() => {
    // Opening the page must not overwrite a save that could not be read.
    if (game === first.game) return
    try {
      window.localStorage.setItem(SAVE_KEY, serialize(game))
    } catch {
      setKept(false)
    }
  }, [game, first])
  return [game, setGame, kept]
}
