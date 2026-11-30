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

const dialogStack: symbol[] = []

export interface DialogLayer {
  isTopDialog: () => boolean
  pop: () => void
}

/** Registers a focus-trapping dialog; only the topmost dialog may hijack Tab. LIFO removal. */
export function pushDialogLayer(): DialogLayer {
  const token = Symbol('dialog')
  dialogStack.push(token)
  let removed = false
  return {
    isTopDialog: () => dialogStack[dialogStack.length - 1] === token,
    pop: () => {
      if (removed) return
      removed = true
      const idx = dialogStack.lastIndexOf(token)
      if (idx >= 0) dialogStack.splice(idx, 1)
    },
  }
}

/** Collects tabbable elements inside an overlay panel, skipping disabled/hidden ones. */
export function getFocusableElements(root: HTMLElement | undefined): HTMLElement[] {
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]',
    ),
  ).filter(
    el =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled') &&
      !el.closest('[hidden], [inert], [aria-hidden="true"]') &&
      getComputedStyle(el).display !== 'none' &&
      getComputedStyle(el).visibility !== 'hidden',
  )
}

/** Keeps Tab cycling inside `panel`. Returns true when the event was handled. */
export function trapTabInPanel(e: KeyboardEvent, panel: HTMLElement | undefined): boolean {
  if (e.key !== 'Tab' || !panel) return false
  const elements = getFocusableElements(panel)
  const first = elements[0]
  const last = elements[elements.length - 1]
  const activeEl = document.activeElement
  if (!first || !panel.contains(activeEl)) {
    e.preventDefault()
    ;((e.shiftKey ? last : first) ?? panel)?.focus()
    return true
  }
  if (e.shiftKey && (activeEl === first || activeEl === panel)) {
    e.preventDefault()
    last?.focus()
    return true
  }
  if (!e.shiftKey && (activeEl === last || activeEl === panel)) {
    e.preventDefault()
    first.focus()
    return true
  }
  return false
}

/** True when focus is unset/on body, i.e. no one else claimed it after an overlay closed. */
export function focusIsUnclaimed(): boolean {
  const el = document.activeElement
  return !el || el === document.body
}
