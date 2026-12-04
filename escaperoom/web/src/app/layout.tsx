import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '@fontsource-variable/outfit'
import '../game/game.css'

export const metadata: Metadata = {
  title: 'Musée de la Dernière Minute',
  description: "Chaque succès a deux faces : choisis ce que l'humanité en fait, puis visite ton 2046.",
  icons: { icon: '/favicon.svg' },
}
export const viewport: Viewport = { colorScheme: 'light', viewportFit: 'cover' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  )
}
