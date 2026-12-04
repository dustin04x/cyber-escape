import Link from 'next/link'

export default function NotFound() {
  return (
    <main>
      <p>Ce souvenir n&apos;existe pas. This memory does not exist.</p>
      <Link href="/">Musée de la Dernière Minute</Link>
    </main>
  )
}
