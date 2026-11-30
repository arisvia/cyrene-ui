import { createSignal } from 'solid-js'
import { isComposingEvent } from './dom'

const [saveBarCount, setSaveBarCount] = createSignal(0)

export function hasActiveSaveBar(): boolean {
  return saveBarCount() > 0
}

/** Tracks mounted active SaveBars so BackToTop can shift upward cleanly without overlap. */
export function registerActiveSaveBar(): () => void {
  setSaveBarCount(c => c + 1)
  let released = false
  return () => {
    if (released) return
    released = true
    setSaveBarCount(c => Math.max(0, c - 1))
  }
}

let lockCount = 0
let savedOverflow = ''

/** Reference-counted body scroll lock so overlapping overlays restore overflow cleanly. */
export function acquireScrollLock(): () => void {
  if (typeof document === 'undefined' || !document.body) return () => {}
  if (lockCount === 0) {
    savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  lockCount += 1
  let released = false
  return () => {
    if (released) return
    released = true
    lockCount = Math.max(0, lockCount - 1)
    if (lockCount === 0 && typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = savedOverflow
      savedOverflow = ''
    }
  }
}

const escapeStack: Array<() => void> = []
let escapeListenerActive = false

function handleEscapeKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented || isComposingEvent(e) || escapeStack.length === 0) return
  const top = escapeStack[escapeStack.length - 1]
  e.preventDefault()
  e.stopPropagation()
  top()
}

function syncEscapeListener() {
  if (typeof window === 'undefined') return
  if (escapeStack.length > 0 && !escapeListenerActive) {
    window.addEventListener('keydown', handleEscapeKeyDown)
    escapeListenerActive = true
  } else if (escapeStack.length === 0 && escapeListenerActive) {
    window.removeEventListener('keydown', handleEscapeKeyDown)
    escapeListenerActive = false
  }
}

/** Registers an Escape handler at the top of the overlay stack (LIFO dismissal). */
export function pushEscapeHandler(onEscape: () => void): () => void {
  escapeStack.push(onEscape)
  syncEscapeListener()
  let removed = false
  return () => {
    if (removed) return
    removed = true
    const idx = escapeStack.lastIndexOf(onEscape)
    if (idx >= 0) escapeStack.splice(idx, 1)
    syncEscapeListener()
  }
}
