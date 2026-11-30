import { createSignal, untrack } from 'solid-js'

export type ToastKind = 'success' | 'error' | 'warning' | 'info'

export interface ToastOptions {
  title?: string
  duration?: number
}

export interface Toast {
  id: number
  kind: ToastKind
  message: string
  title?: string
  duration: number
  createdAt: number
}

interface TimerState {
  timer?: ReturnType<typeof setTimeout>
  remaining: number
  startedAt: number
  paused: boolean
}

const [toasts, setToasts] = createSignal<Toast[]>([])
const timerStates = new Map<number, TimerState>()
let nextId = 0

const DEFAULT_DURATIONS: Record<ToastKind, number> = {
  success: 3500,
  info: 3500,
  warning: 4500,
  error: 5500,
}

function clearTimer(id: number) {
  const entry = timerStates.get(id)
  if (entry?.timer) {
    clearTimeout(entry.timer)
  }
  timerStates.delete(id)
}

function scheduleTimer(id: number, delay: number) {
  if (delay <= 0) return
  const existing = timerStates.get(id)
  if (existing?.timer) clearTimeout(existing.timer)
  const timer = setTimeout(() => {
    dismissToast(id)
  }, delay)
  timerStates.set(id, {
    timer,
    remaining: delay,
    startedAt: Date.now(),
    paused: false,
  })
}

export function dismissToast(id: number) {
  clearTimer(id)
  setToasts(t => t.filter(x => x.id !== id))
}

export function pauseToast(id: number) {
  const entry = timerStates.get(id)
  if (!entry || entry.paused) return
  if (entry.timer) clearTimeout(entry.timer)
  const elapsed = Date.now() - entry.startedAt
  entry.timer = undefined
  entry.remaining = Math.max(0, entry.remaining - elapsed)
  entry.paused = true
}

export function resumeToast(id: number) {
  const entry = timerStates.get(id)
  if (!entry || !entry.paused) return
  if (entry.remaining <= 0) {
    dismissToast(id)
    return
  }
  scheduleTimer(id, entry.remaining)
}

export function clearToasts() {
  for (const id of [...timerStates.keys()]) {
    clearTimer(id)
  }
  setToasts([])
}

function push(kind: ToastKind, message: string, opts?: ToastOptions | string): number {
  const options: ToastOptions = typeof opts === 'string' ? { title: opts } : opts || {}
  const sameKind = untrack(toasts).filter(t => t.kind === kind)
  const duplicate = sameKind.find(
    t => t.message === message && (t.title ?? '') === (options.title ?? ''),
  )

  const id = duplicate?.id ?? ++nextId
  const wasPaused = timerStates.get(id)?.paused ?? false
  clearTimer(id)
  const duration = options.duration ?? duplicate?.duration ?? DEFAULT_DURATIONS[kind]

  if (!duplicate) {
    const item: Toast = {
      id,
      kind,
      message,
      title: options.title,
      duration,
      createdAt: Date.now(),
    }
    setToasts(t => [...t, item])
  }
  // Duplicates keep the existing item object so keyed rows (and hover/focus) stay stable.
  if (duration > 0) {
    if (wasPaused) {
      // Hovered toast re-pushed: keep it paused with a fresh duration until the pointer leaves.
      timerStates.set(id, { remaining: duration, startedAt: Date.now(), paused: true })
    } else {
      scheduleTimer(id, duration)
    }
  }

  return id
}

export const toast = {
  toasts,
  success: (m: string, opts?: ToastOptions | string) => push('success', m, opts),
  error: (m: string, opts?: ToastOptions | string) => push('error', m, opts),
  warning: (m: string, opts?: ToastOptions | string) => push('warning', m, opts),
  info: (m: string, opts?: ToastOptions | string) => push('info', m, opts),
  dismiss: dismissToast,
  pause: pauseToast,
  resume: resumeToast,
  clear: clearToasts,
}

export function useToast() {
  return toast
}
