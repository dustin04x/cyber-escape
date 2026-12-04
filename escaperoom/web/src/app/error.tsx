'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <p>La mémoire a trébuché. Something went wrong.</p>
      <button type="button" onClick={reset}>
        Réessayer / Retry
      </button>
    </main>
  )
}
