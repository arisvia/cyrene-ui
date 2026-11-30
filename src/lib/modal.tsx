import { createSignal, createMemo, Show, type Component, createEffect, onMount, onCleanup } from 'solid-js'
import { Portal } from 'solid-js/web'
import { acquireScrollLock, focusIsUnclaimed, pushDialogLayer, pushEscapeHandler, type DialogLayer } from './overlayStack'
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
  let panelRef: HTMLDivElement | undefined
  let confirmBtnRef: HTMLButtonElement | undefined
  let cancelBtnRef: HTMLButtonElement | undefined
  let dialogLayer: DialogLayer | undefined

  const isOpen = createMemo(() => Boolean(active()))

  const handleClose = (res: boolean) => {
    const item = currentDialog()
    if (!item) return
    setQueue(prev => prev.slice(1))
    item.resolve(res)
    if (
      queue().length === 0 &&
      prevFocus &&
      prevFocus.isConnected &&
      typeof prevFocus.focus === 'function' &&
      (focusIsUnclaimed() || panelRef?.contains(document.activeElement))
    ) {
      prevFocus.focus()
    }
    if (queue().length === 0) prevFocus = null
  }

  createEffect(() => {
    if (!isOpen()) return
    const releaseScroll = acquireScrollLock()
    const popEscape = pushEscapeHandler(() => handleClose(false))
    dialogLayer = pushDialogLayer()
    onCleanup(() => {
      dialogLayer?.pop()
      dialogLayer = undefined
      popEscape()
      releaseScroll()
    })
  })

  createEffect(() => {
    const item = active()
    if (!item) return
    if (!prevFocus) {
      prevFocus = document.activeElement as HTMLElement | null
    }
    let mounted = true
    queueMicrotask(() => {
      if (!mounted || !dialogLayer?.isTopDialog()) return
      if (!item.isAlert && (item.variant === 'danger' || item.variant === 'warning')) {
        cancelBtnRef?.focus()
      } else {
        confirmBtnRef?.focus()
      }
    })
    onCleanup(() => {
      mounted = false
    })
  })

  onMount(() => {
    const handleKey = (e: KeyboardEvent) => {
      const item = currentDialog()
      if (!item || e.defaultPrevented || !dialogLayer?.isTopDialog()) return
      if (e.key === 'Tab') {
        const buttons = [item.isAlert ? undefined : cancelBtnRef, confirmBtnRef].filter(
          (el): el is HTMLButtonElement => Boolean(el && !el.disabled),
        )
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if (!first || !panelRef?.contains(document.activeElement)) {
          e.preventDefault()
          ;((e.shiftKey ? last : first) ?? panelRef)?.focus()
        } else if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef)) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && (document.activeElement === last || document.activeElement === panelRef)) {
          e.preventDefault()
          first.focus()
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
          <div class="fixed inset-0 z-modal-host flex items-center justify-center p-4">
            <button
              type="button"
              tabIndex={-1}
              aria-label={messages().closeOverlay}
              class="absolute inset-0 w-full h-full bg-overlay backdrop-blur-sm animate-fade-in border-none cursor-default"
              onClick={() => handleClose(false)}
            />

            <div
              ref={panelRef}
              role="alertdialog"
              tabIndex={-1}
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
