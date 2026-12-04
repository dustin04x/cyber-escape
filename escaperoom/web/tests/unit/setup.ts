import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Every test starts at the root URL, because the replay code lives in the fragment.
beforeEach(() => {
  if (typeof window !== 'undefined') window.history.replaceState(null, '', '/')
})
afterEach(() => cleanup())

// jsdom has no <dialog> behaviour for showModal/close.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}
