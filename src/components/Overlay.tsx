import {
  type Component,
  type JSX,
  For,
  Show,
  createEffect,
  createSignal,
  onCleanup,
  onMount,
} from 'solid-js'
import { Portal } from 'solid-js/web'
import { useUILocale } from '../locale'
import { IconClose, IconInfo } from '../icons'
import { IconButton } from './Button'

export interface ModalProps {
  open: boolean
  title?: string
  header?: JSX.Element
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  class?: string
  bodyClass?: string
  footer?: JSX.Element
  onClose: () => void
  children?: JSX.Element
}

function getFocusable(root: HTMLElement | undefined): HTMLElement[] {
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

export const Modal: Component<ModalProps> = props => {
  const [panel, setPanel] = createSignal<HTMLDivElement>()
  const { messages } = useUILocale()

  createEffect(() => {
    if (!props.open) return
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    let active = true

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (e.key === 'Escape') {
        e.preventDefault()
        props.onClose()
      } else if (e.key === 'Tab') {
        const elements = getFocusable(panel())
        const first = elements[0]
        const last = elements[elements.length - 1]
        if (!first || !panel()?.contains(document.activeElement)) {
          e.preventDefault()
          const target = (e.shiftKey ? last : first) ?? panel()
          target?.focus()
        } else if (e.shiftKey && (document.activeElement === first || document.activeElement === panel())) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'

    queueMicrotask(() => {
      if (active) (getFocusable(panel())[0] ?? panel())?.focus()
    })

    onCleanup(() => {
      active = false
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    })
  })

  const maxWClass = () => {
    if (props.size === '2xl') return 'max-w-2xl'
    if (props.size === 'xl') return 'max-w-xl'
    if (props.size === 'md') return 'max-w-md'
    if (props.size === 'sm') return 'max-w-sm'
    return 'max-w-lg'
  }

  return (
    <Show when={props.open}>
      <Portal>
        <div class="fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-6">
          <button
            type="button"
            tabIndex={-1}
            aria-label={messages().close}
            class="absolute inset-0 w-full h-full bg-overlay backdrop-blur-md animate-fade-in border-none cursor-default"
            onClick={props.onClose}
          />
          <div
            ref={setPanel}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-label={props.title || 'Dialog'}
            class={`relative flex flex-col max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] w-full ${maxWClass()} rounded-2xl glass-float animate-scale-in z-10 shadow-2xl ${props.class ?? ''}`}
          >
            <div class="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5 border-b border-subtle/50 bg-surface-inset/50 rounded-t-2xl">
              <Show when={props.header} fallback={<h3 class="min-w-0 text-sm font-semibold wrap-break-word">{props.title}</h3>}>
                {props.header}
              </Show>
              <IconButton
                size="sm"
                class="shrink-0"
                onClick={props.onClose}
                aria-label={messages().close}
              >
                <IconClose size={14} />
              </IconButton>
            </div>
            <div class={`min-h-0 overflow-y-auto ${props.bodyClass ?? 'px-5 py-5'}`}>{props.children}</div>
            <Show when={props.footer}>
              <div class="min-h-14 px-5 py-3 border-t border-subtle/50 flex items-center justify-end gap-2 shrink-0 bg-surface-inset/30 rounded-b-2xl">
                {props.footer}
              </div>
            </Show>
          </div>
        </div>
      </Portal>
    </Show>
  )
}

export interface DrawerProps {
  open: boolean
  title?: string
  header?: JSX.Element
  footer?: JSX.Element
  side?: 'right' | 'left'
  size?: 'sm' | 'md' | 'lg'
  class?: string
  bodyClass?: string
  onClose: () => void
  children?: JSX.Element
}

export const Drawer: Component<DrawerProps> = props => {
  const [panel, setPanel] = createSignal<HTMLDivElement>()
  const { messages } = useUILocale()
  const side = () => props.side ?? 'right'

  createEffect(() => {
    if (!props.open) return
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    let active = true

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (e.key === 'Escape') {
        e.preventDefault()
        props.onClose()
      } else if (e.key === 'Tab') {
        const elements = getFocusable(panel())
        const first = elements[0]
        const last = elements[elements.length - 1]
        if (!first || !panel()?.contains(document.activeElement)) {
          e.preventDefault()
          ;((e.shiftKey ? last : first) ?? panel())?.focus()
        } else if (e.shiftKey && (document.activeElement === first || document.activeElement === panel())) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'

    queueMicrotask(() => {
      if (active) (getFocusable(panel())[0] ?? panel())?.focus()
    })

    onCleanup(() => {
      active = false
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    })
  })

  const widthClass = () => {
    if (props.size === 'lg') return 'max-w-2xl'
    if (props.size === 'sm') return 'max-w-sm'
    return 'max-w-md'
  }

  return (
    <Show when={props.open}>
      <Portal>
        <div class={`fixed inset-0 z-100 flex ${side() === 'left' ? 'justify-start' : 'justify-end'}`}>
          <button
            type="button"
            tabIndex={-1}
            aria-label={messages().close}
            class="absolute inset-0 w-full h-full bg-overlay backdrop-blur-md animate-fade-in border-none cursor-default"
            onClick={props.onClose}
          />
          <div
            ref={setPanel}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-label={props.title || 'Drawer'}
            class={`relative z-10 h-full w-full ${widthClass()} glass-float flex flex-col shadow-2xl ${
              side() === 'left'
                ? 'border-r border-glass-border-hover animate-drawer-slide-in-left'
                : 'border-l border-glass-border-hover animate-drawer-slide-in-right'
            } ${props.class ?? ''}`}
          >
            <div class="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-subtle/50 bg-surface-inset/50">
              <Show when={props.header} fallback={<h3 class="min-w-0 text-sm font-semibold wrap-break-word">{props.title}</h3>}>
                {props.header}
              </Show>
              <IconButton size="sm" class="shrink-0" onClick={props.onClose} aria-label={messages().close}>
                <IconClose size={14} />
              </IconButton>
            </div>
            <div class={`flex-1 min-h-0 overflow-y-auto ${props.bodyClass ?? 'px-5 py-5'}`}>{props.children}</div>
            <Show when={props.footer}>
              <div class="min-h-14 px-5 py-3 border-t border-subtle/50 flex items-center justify-end gap-2 shrink-0 bg-surface-inset/30">
                {props.footer}
              </div>
            </Show>
          </div>
        </div>
      </Portal>
    </Show>
  )
}

export const Hint: Component<{
  text: string
  class?: string
  children?: JSX.Element
}> = props => (
  <span class={`relative inline-flex items-center group/hint ${props.class ?? ''}`}>
    <button
      type="button"
      aria-label={props.text}
      class="inline-flex items-center justify-center rounded-full text-faint/70 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 transition-colors"
      tabIndex={0}
    >
      <IconInfo size={13} />
    </button>
    <Show when={props.text}>
      <span
        role="tooltip"
        class="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 w-max max-w-56 rounded-lg border border-subtle bg-card px-2 py-1.5 text-[11px] leading-snug text-foreground opacity-0 shadow-lg transition-opacity duration-150 group-hover/hint:opacity-100 group-focus-within/hint:opacity-100"
      >
        {props.text}
        {props.children}
      </span>
    </Show>
  </span>
)

export interface TooltipProps {
  content: JSX.Element
  placement?: 'top' | 'bottom' | 'left' | 'right'
  disabled?: boolean
  class?: string
  children?: JSX.Element
}

export const Tooltip: Component<TooltipProps> = props => {
  const [visible, setVisible] = createSignal(false)
  const placementClasses = () => {
    switch (props.placement) {
      case 'bottom':
        return 'top-full left-1/2 -translate-x-1/2 mt-1.5'
      case 'left':
        return 'right-full top-1/2 -translate-y-1/2 mr-1.5'
      case 'right':
        return 'left-full top-1/2 -translate-y-1/2 ml-1.5'
      default:
        return 'bottom-full left-1/2 -translate-x-1/2 mb-1.5'
    }
  }

  return (
    <span
      class={`relative inline-flex items-center ${props.class ?? ''}`}
      onMouseEnter={() => !props.disabled && setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocusIn={() => !props.disabled && setVisible(true)}
      onFocusOut={() => setVisible(false)}
    >
      {props.children}
      <Show when={visible() && !props.disabled}>
        <span
          role="tooltip"
          class={`pointer-events-none absolute z-40 w-max max-w-64 rounded-lg border border-glass-border-hover glass-float px-2.5 py-1.5 text-[11px] leading-snug text-foreground shadow-lg animate-fade-in ${placementClasses()}`}
        >
          {props.content}
        </span>
      </Show>
    </span>
  )
}

export interface DropdownMenuItem {
  id?: string
  label?: string
  icon?: JSX.Element
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  divider?: boolean
  onSelect?: () => void
}

export interface DropdownMenuProps {
  trigger: JSX.Element
  items: DropdownMenuItem[]
  align?: 'left' | 'right'
  class?: string
  ariaLabel?: string
}

export const DropdownMenu: Component<DropdownMenuProps> = props => {
  const [open, setOpen] = createSignal(false)
  const [activeIdx, setActiveIdx] = createSignal(-1)
  const [menuStyle, setMenuStyle] = createSignal<Record<string, string>>({})
  let rootRef: HTMLDivElement | undefined
  let menuRef: HTMLDivElement | undefined

  const actionableIndices = () =>
    props.items
      .map((item, idx) => (!item.divider && !item.disabled ? idx : -1))
      .filter(idx => idx >= 0)

  function updatePosition() {
    if (!rootRef) return
    const rect = rootRef.getBoundingClientRect()
    const margin = 8
    const width = 200
    const desiredLeft = props.align === 'right' ? rect.right - width : rect.left
    const left = Math.max(margin, Math.min(desiredLeft, window.innerWidth - width - margin))
    const bottomAnchor = Math.min(rect.bottom + 6, window.innerHeight - margin)
    setMenuStyle({
      position: 'fixed',
      'z-index': '115',
      'min-width': `${width}px`,
      left: `${left}px`,
      top: `${bottomAnchor}px`,
    })
  }

  function openMenu() {
    updatePosition()
    setActiveIdx(actionableIndices()[0] ?? -1)
    setOpen(true)
  }

  function closeMenu() {
    setOpen(false)
    setActiveIdx(-1)
  }

  onMount(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (rootRef?.contains(target) || menuRef?.contains(target)) return
      closeMenu()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (!open()) return
      const valid = actionableIndices()
      if (e.key === 'Escape') {
        e.preventDefault()
        closeMenu()
      } else if (e.key === 'ArrowDown' && valid.length > 0) {
        e.preventDefault()
        const pos = valid.indexOf(activeIdx())
        setActiveIdx(valid[(pos + 1) % valid.length])
      } else if (e.key === 'ArrowUp' && valid.length > 0) {
        e.preventDefault()
        const pos = valid.indexOf(activeIdx())
        setActiveIdx(valid[(pos - 1 + valid.length) % valid.length])
      } else if (e.key === 'Enter' && activeIdx() >= 0) {
        e.preventDefault()
        const item = props.items[activeIdx()]
        closeMenu()
        item?.onSelect?.()
      }
    }
    const onReposition = () => {
      if (open()) updatePosition()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onReposition)
    window.addEventListener('scroll', onReposition, true)
    onCleanup(() => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onReposition)
      window.removeEventListener('scroll', onReposition, true)
    })
  })

  return (
    <div
      ref={rootRef}
      class={`relative inline-flex ${props.class ?? ''}`}
      onClick={() => (open() ? closeMenu() : openMenu())}
    >
      {props.trigger}
      <Show when={open()}>
        <Portal>
          <div
            ref={menuRef}
            role="menu"
            aria-label={props.ariaLabel ?? 'Menu'}
            style={menuStyle()}
            class="rounded-xl glass-float p-1.5 flex flex-col gap-0.5 shadow-xl animate-fade-in"
          >
            <For each={props.items}>
              {(item, idx) => (
                <Show
                  when={!item.divider}
                  fallback={<div role="separator" class="my-1 border-t border-subtle/60" />}
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onMouseEnter={() => !item.disabled && setActiveIdx(idx())}
                    onClick={e => {
                      e.stopPropagation()
                      if (item.disabled) return
                      closeMenu()
                      item.onSelect?.()
                    }}
                    class={`ui-control w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      item.danger
                        ? 'text-danger hover:bg-danger/10'
                        : activeIdx() === idx()
                          ? 'bg-hover text-foreground'
                          : 'text-text hover:bg-hover'
                    }`}
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <Show when={item.icon}>
                        <span class="shrink-0 opacity-80">{item.icon}</span>
                      </Show>
                      <span class="truncate font-medium">{item.label}</span>
                    </span>
                    <Show when={item.shortcut}>
                      <span class="font-mono text-[10px] text-faint shrink-0">{item.shortcut}</span>
                    </Show>
                  </button>
                </Show>
              )}
            </For>
          </div>
        </Portal>
      </Show>
    </div>
  )
}
