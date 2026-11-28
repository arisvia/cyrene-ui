import { createSignal, Show, type Component, createEffect, onMount, onCleanup } from 'solid-js'
import { Portal } from 'solid-js/web'
import { Button } from '../components/Button'
import { useUILocale } from '../locale'
import { IconAlertCircle, IconAlertTriangle, IconInfo } from '../icons'

export interface ConfirmModalOptions {
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'primary'
}

interface DialogItem extends ConfirmModalOptions {
  isAlert: boolean
  resolve: (value: boolean) => void
}

const [queue, setQueue] = createSignal<DialogItem[]>([])
const currentDialog = () => queue()[0]

function enqueueConfirm(opts: ConfirmModalOptions | string): Promise<boolean> {
  const options = typeof opts === 'string' ? { message: opts } : opts
  return new Promise<boolean>(resolve => {
    setQueue(prev => [...prev, { ...options, isAlert: false, resolve }])
  })
}

function enqueueAlert(message: string, title?: string): Promise<boolean> {
  return new Promise<boolean>(resolve => {
    setQueue(prev => [
      ...prev,
      {
        title,
        message,
        variant: 'primary',
        isAlert: true,
        resolve,
      },
    ])
  })
}

export const modal = {
  confirm: enqueueConfirm,
  alert: enqueueAlert,
}

export const ModalHost: Component = () => {
  const { messages } = useUILocale()
  const active = () => currentDialog()
  const title = () => {
    const item = active()
    if (!item) return ''
    if (item.title) return item.title
    if (item.variant === 'danger') return messages().titleDanger
    if (item.variant === 'warning') return messages().titleWarning
    return messages().titleInfo
  }

  let prevFocus: HTMLElement | null = null
  let confirmBtnRef: HTMLButtonElement | undefined
  let cancelBtnRef: HTMLButtonElement | undefined

  const handleClose = (res: boolean) => {
    const item = currentDialog()
    if (!item) return
    setQueue(prev => prev.slice(1))
    item.resolve(res)
    if (queue().length === 0 && prevFocus && typeof prevFocus.focus === 'function') {
      prevFocus.focus()
      prevFocus = null
    }
  }

  createEffect(() => {
    const item = active()
    if (!item) return
    if (!prevFocus) {
      prevFocus = document.activeElement as HTMLElement | null
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    onCleanup(() => {
      document.body.style.overflow = previousOverflow
    })
    queueMicrotask(() => {
      if (!item.isAlert && (item.variant === 'danger' || item.variant === 'warning')) {
        cancelBtnRef?.focus()
      } else {
        confirmBtnRef?.focus()
      }
    })
  })

  onMount(() => {
    const handleKey = (e: KeyboardEvent) => {
      const item = currentDialog()
      if (!item) return
      if (e.key === 'Escape') {
        e.preventDefault()
        handleClose(false)
        return
      }
      if (e.key === 'Tab') {
        if (item.isAlert) {
          e.preventDefault()
          confirmBtnRef?.focus()
          return
        }
        if (e.shiftKey) {
          if (document.activeElement === cancelBtnRef) {
            e.preventDefault()
            confirmBtnRef?.focus()
          }
        } else {
          if (document.activeElement === confirmBtnRef) {
            e.preventDefault()
            cancelBtnRef?.focus()
          }
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    onCleanup(() => window.removeEventListener('keydown', handleKey))
  })

  return (
    <Show when={active()} keyed>
      {item => (
        <Portal>
          <div class="fixed inset-0 z-120 flex items-center justify-center p-4">
            <button
              type="button"
              tabIndex={-1}
              aria-label={messages().closeOverlay}
              class="absolute inset-0 w-full h-full bg-overlay backdrop-blur-sm animate-fade-in border-none cursor-default"
              onClick={() => handleClose(false)}
            />

            <div
              role="alertdialog"
              aria-modal="true"
              aria-label={title()}
              class="relative w-full max-w-md max-h-[calc(100dvh-2rem)] rounded-card glass-float p-5 sm:p-6 flex flex-col animate-scale-in select-none"
            >
              <div class="flex items-start gap-3 sm:gap-4 min-h-0 overflow-y-auto px-1 -mx-1">
                <div
                  class={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    item.variant === 'danger'
                      ? 'bg-danger/15 text-danger'
                      : item.variant === 'warning'
                        ? 'bg-warning/15 text-warning'
                        : 'bg-accent/15 text-accent'
                  }`}
                >
                  <Show when={item.variant === 'danger'}>
                    <IconAlertCircle size="md" class="w-5 h-5" />
                  </Show>
                  <Show when={item.variant === 'warning'}>
                    <IconAlertTriangle size="md" class="w-5 h-5" />
                  </Show>
                  <Show when={item.variant !== 'danger' && item.variant !== 'warning'}>
                    <IconInfo size="md" class="w-5 h-5" />
                  </Show>
                </div>

                <div class="flex-1 min-w-0">
                  <h3 class="text-base font-semibold text-text leading-snug break-words [overflow-wrap:anywhere]">
                    {title()}
                  </h3>
                  <p class="text-sm text-muted mt-1.5 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                    {item.message}
                  </p>
                </div>
              </div>

              <div class="mt-6 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                <Show when={!item.isAlert}>
                  <Button
                    ref={cancelBtnRef}
                    variant="secondary"
                    size="sm"
                    onClick={() => handleClose(false)}
                  >
                    {item.cancelText || messages().cancel}
                  </Button>
                </Show>
                <Button
                  ref={confirmBtnRef}
                  variant={item.variant === 'danger' ? 'danger' : 'primary'}
                  size="sm"
                  onClick={() => handleClose(true)}
                >
                  {item.confirmText || (item.isAlert ? messages().ok : (item.variant === 'danger' ? messages().confirmDelete : messages().confirm))}
                </Button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </Show>
  )
}
