'use client'

import dynamic from 'next/dynamic'
import { I18nProvider } from '../i18n/I18n'

// The game reads the URL fragment, the saved game and media queries on its first render, so it is client only.
const Game = dynamic(() => import('../game/Game').then((m) => m.Game), { ssr: false })

export function ClientMuseum() {
  return (
    <I18nProvider>
      <Game />
    </I18nProvider>
  )
}
