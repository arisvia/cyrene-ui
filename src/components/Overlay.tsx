import {
  type Component,
  type JSX,
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  onCleanup,
} from 'solid-js'
import { Portal } from 'solid-js/web'
import {
  acquireScrollLock,
  focusIsUnclaimed,
  getFocusableElements,
  pushDialogLayer,
  pushEscapeHandler,
  trapTabInPanel,
} from '../lib/overlayStack'
import { isComposingEvent } from '../lib/dom'
import { useUILocale } from '../locale'
import { IconClose, IconInfo } from '../icons'
import { IconButton } from './Button'
import { OVERLAY_MARGIN, OVERLAY_MIN_HEIGHT, MENU_MIN_WIDTH, zIndex } from '../lib/tokens'

export interface ModalProps {
  open: boolean
  title?: string
  header?: JSX.Element
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  class?: string
  bodyClass?: string
  footer?: JSX.Element
  onClose: () => void
  children?: JSX.Element
}

function setupDialogFocus(
  open: () => boolean,
  panel: () => HTMLDivElement | undefined,
  onEscape: () => void,
) {
  createEffect(() => {
    if (!open()) return
    const previousFocus = document.activeElement
    const releaseScroll = acquireScrollLock()
    const popEscape = pushEscapeHandler(onEscape)
    const dialogLayer = pushDialogLayer()
    let active = true

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !dialogLayer.isTopDialog()) return
      trapTabInPanel(e, panel())
    }
    document.addEventListener('keydown', onKey)

    queueMicrotask(() => {
      if (active && dialogLayer.isTopDialog()) (getFocusableElements(panel())[0] ?? panel())?.focus()
    })

    onCleanup(() => {
      active = false
      document.removeEventListener('keydown', onKey)
      dialogLayer.pop()
      popEscape()
      releaseScroll()
      const panelEl = panel()
      const focusWasInsidePanel = Boolean(
        panelEl && document.activeElement instanceof Node && panelEl.contains(document.activeElement),
      )
      // Only restore focus when no one else (e.g. onClose side effects) claimed it.
      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected &&
        (focusIsUnclaimed() || focusWasInsidePanel)
      ) {
        previousFocus.focus()
      }
    })
  })
}

export const Modal: Component<ModalProps> = props => {
  const [panel, setPanel] = createSignal<HTMLDivElement>()
  const { messages } = useUILocale()

  setupDialogFocus(
    () => props.open,
    panel,
    () => {
      if (props.closeOnEscape !== false) props.onClose()
    },
  )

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
        <div class="fixed inset-0 z-dialog flex items-center justify-center p-4 sm:p-6">
          <button
            type="button"
            tabIndex={-1}
            aria-label={messages().close}
            class="absolute inset-0 w-full h-full bg-overlay backdrop-blur-md animate-fade-in border-none cursor-default"
            onClick={() => {
              if (props.closeOnBackdrop !== false) props.onClose()
            }}
          />
          <div
            ref={setPanel}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-label={props.title || 'Dialog'}
            class={`relative flex flex-col max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] w-full ${maxWClass()} rounded-2xl glass-float animate-scale-in z-raised shadow-2xl ${props.class ?? ''}`}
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
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  class?: string
  bodyClass?: string
  onClose: () => void
  children?: JSX.Element
}

export const Drawer: Component<DrawerProps> = props => {
  const [panel, setPanel] = createSignal<HTMLDivElement>()
  const { messages } = useUILocale()
  const side = () => props.side ?? 'right'

  setupDialogFocus(
    () => props.open,
    panel,
    () => {
      if (props.closeOnEscape !== false) props.onClose()
    },
  )

  const widthClass = () => {
    if (props.size === 'lg') return 'max-w-2xl'
    if (props.size === 'sm') return 'max-w-sm'
    return 'max-w-md'
  }

  return (
    <Show when={props.open}>
      <Portal>
        <div class={`fixed inset-0 z-dialog flex ${side() === 'left' ? 'justify-start' : 'justify-end'}`}>
          <button
            type="button"
            tabIndex={-1}
            aria-label={messages().close}
            class="absolute inset-0 w-full h-full bg-overlay backdrop-blur-md animate-fade-in border-none cursor-default"
            onClick={() => {
              if (props.closeOnBackdrop !== false) props.onClose()
            }}
          />
          <div
            ref={setPanel}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-label={props.title || 'Drawer'}
            class={`relative z-raised h-full w-full ${widthClass()} glass-float flex flex-col shadow-2xl ${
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

export interface InfoTipProps {
  text: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
  trigger?: 'hover' | 'click' | 'both'
  class?: string
  children?: JSX.Element
}

export const InfoTip: Component<InfoTipProps> = props => (
  <Tooltip
    content={<>{props.text}{props.children}</>}
    placement={props.placement}
    trigger={props.trigger ?? 'both'}
    disabled={!props.text && !props.children}
    class={props.class}
  >
    <button
      type="button"
      aria-label={props.text || undefined}
      class="inline-flex items-center justify-center rounded-full text-faint/70 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 transition-colors"
      tabIndex={0}
    >
      <IconInfo size={13} />
    </button>
  </Tooltip>
)

export interface TooltipProps {
  content: JSX.Element
  placement?: 'top' | 'bottom' | 'left' | 'right'
  trigger?: 'hover' | 'click' | 'both'
  disabled?: boolean
  class?: string
  children?: JSX.Element
}

export const Tooltip: Component<TooltipProps> = props => {
  const tooltipId = createUniqueId()
  const [hoverOpen, setHoverOpen] = createSignal(false)
  const [focusOpen, setFocusOpen] = createSignal(false)
  const [pinned, setPinned] = createSignal(false)
  const [posStyle, setPosStyle] = createSignal<Record<string, string>>({
    position: 'fixed',
    'z-index': String(zIndex.tooltip),
    left: '0px',
    top: '0px',
  })
  let anchorRef: HTMLSpanElement | undefined
  let tooltipRef: HTMLSpanElement | undefined
  let touchIntent = false
  let touchResetTimer: ReturnType<typeof setTimeout> | undefined

  const triggerMode = () => props.trigger ?? 'hover'
  const disabled = createMemo(() => Boolean(props.disabled))
  const allowsHover = () => triggerMode() === 'hover' || triggerMode() === 'both'
  const allowsClick = () => triggerMode() === 'click' || triggerMode() === 'both'
  const visible = () => !disabled() && (hoverOpen() || focusOpen() || pinned())

  function hideAll() {
    setHoverOpen(false)
    setFocusOpen(false)
    setPinned(false)
  }

  function markTouch() {
    touchIntent = true
    if (touchResetTimer) clearTimeout(touchResetTimer)
  }

  function scheduleTouchReset() {
    if (touchResetTimer) clearTimeout(touchResetTimer)
    touchResetTimer = setTimeout(() => {
      touchIntent = false
    }, 500)
  }

  onCleanup(() => {
    if (touchResetTimer) clearTimeout(touchResetTimer)
  })

  function updatePosition() {
    if (!anchorRef) return
    const rect = anchorRef.getBoundingClientRect()
    const tipRect = tooltipRef?.isConnected ? tooltipRef.getBoundingClientRect() : undefined
    const tipW = tipRect?.width ?? 0
    const tipH = tipRect?.height ?? 0
    const gap = 8
    const margin = OVERLAY_MARGIN
    const vw = window.innerWidth
    const vh = window.innerHeight
    const maxW = Math.max(0, vw - margin * 2)

    let placement = props.placement ?? 'top'
    const spaceTop = rect.top - gap - margin
    const spaceBottom = vh - rect.bottom - gap - margin
    const spaceLeft = rect.left - gap - margin
    const spaceRight = vw - rect.right - gap - margin
    const minHeightNeed = tipH > 0 ? tipH : 44
    const minWidthNeed = tipW > 0 ? tipW : 44

    if (placement === 'top' && spaceTop < minHeightNeed && spaceBottom > spaceTop) {
      placement = 'bottom'
    } else if (placement === 'bottom' && spaceBottom < minHeightNeed && spaceTop > spaceBottom) {
      placement = 'top'
    } else if (placement === 'left' && spaceLeft < minWidthNeed && spaceRight > spaceLeft) {
      placement = 'right'
    } else if (placement === 'right' && spaceRight < minWidthNeed && spaceLeft > spaceRight) {
      placement = 'left'
    }

    let left: number
    let top: number

    if (placement === 'bottom') {
      left = rect.left + rect.width / 2 - tipW / 2
      top = rect.bottom + gap
    } else if (placement === 'left') {
      left = rect.left - gap - tipW
      top = rect.top + rect.height / 2 - tipH / 2
    } else if (placement === 'right') {
      left = rect.right + gap
      top = rect.top + rect.height / 2 - tipH / 2
    } else {
      left = rect.left + rect.width / 2 - tipW / 2
      top = rect.top - gap - tipH
    }

    const clampedLeft = Math.max(margin, Math.min(left, Math.max(margin, vw - margin - tipW)))
    const clampedTop = Math.max(margin, Math.min(top, Math.max(margin, vh - margin - tipH)))

    setPosStyle({
      position: 'fixed',
      'z-index': String(zIndex.tooltip),
      left: `${clampedLeft}px`,
      top: `${clampedTop}px`,
      'max-width': `${maxW}px`,
    })
  }

  createEffect(() => {
    if (disabled()) hideAll()
  })

  createEffect(() => {
    if (!visible() || !anchorRef) return
    const target =
      anchorRef.querySelector<HTMLElement>(
        'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"]), [role="button"]',
      ) ?? anchorRef
    const prev = target.getAttribute('aria-describedby')
    const tokens = prev ? prev.split(/\s+/).filter(Boolean) : []
    if (!tokens.includes(tooltipId)) {
      target.setAttribute('aria-describedby', [...tokens, tooltipId].join(' '))
    }
    onCleanup(() => {
      const current = target.getAttribute('aria-describedby')
      if (!current) return
      const next = current
        .split(/\s+/)
        .filter(t => t && t !== tooltipId)
        .join(' ')
      if (next) target.setAttribute('aria-describedby', next)
      else target.removeAttribute('aria-describedby')
    })
  })

  createEffect(() => {
    if (!visible()) return
    props.placement
    updatePosition()
    queueMicrotask(() => {
      if (visible()) updatePosition()
    })

    let tipRo: ResizeObserver | undefined
    let tipMo: MutationObserver | undefined
    if (tooltipRef) {
      if (typeof ResizeObserver !== 'undefined') {
        tipRo = new ResizeObserver(() => {
          if (visible()) updatePosition()
        })
        tipRo.observe(tooltipRef)
      }
      if (typeof MutationObserver !== 'undefined') {
        tipMo = new MutationObserver(() => {
          if (visible()) updatePosition()
        })
        tipMo.observe(tooltipRef, { childList: true, subtree: true, characterData: true })
      }
    }

    const sync = () => {
      if (visible()) updatePosition()
    }
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (anchorRef?.contains(target) || tooltipRef?.contains(target)) return
      hideAll()
    }
    const popEscape = pushEscapeHandler(hideAll)

    window.addEventListener('scroll', sync, true)
    window.addEventListener('resize', sync)
    window.addEventListener('pointerdown', onPointerDown)

    onCleanup(() => {
      tipRo?.disconnect()
      tipMo?.disconnect()
      popEscape()
      window.removeEventListener('scroll', sync, true)
      window.removeEventListener('resize', sync)
      window.removeEventListener('pointerdown', onPointerDown)
    })
  })

  return (
    <span
      ref={anchorRef}
      class={`relative inline-flex items-center ${props.class ?? ''}`}
      onPointerDown={e => {
        if (e.pointerType === 'touch' || e.pointerType === 'pen') markTouch()
        else touchIntent = false
      }}
      onPointerUp={e => {
        if (e.pointerType === 'touch' || e.pointerType === 'pen') scheduleTouchReset()
      }}
      onTouchStart={() => markTouch()}
      onTouchEnd={() => scheduleTouchReset()}
      onTouchCancel={() => scheduleTouchReset()}
      onMouseEnter={() => {
        if (disabled() || touchIntent || !allowsHover()) return
        setHoverOpen(true)
      }}
      onMouseLeave={() => {
        if (allowsHover()) setHoverOpen(false)
      }}
      onFocusIn={() => {
        if (disabled() || touchIntent || !allowsHover()) return
        setFocusOpen(true)
      }}
      onFocusOut={e => {
        if (e.relatedTarget instanceof Node && anchorRef?.contains(e.relatedTarget)) return
        setFocusOpen(false)
      }}
      onClick={() => {
        if (disabled()) return
        if (allowsClick() || touchIntent) {
          if (pinned()) hideAll()
          else setPinned(true)
        }
      }}
    >
      {props.children}
      <Show when={visible()}>
        <Portal>
          <span
            id={tooltipId}
            ref={tooltipRef}
            role="tooltip"
            style={posStyle()}
            class="pointer-events-none w-max max-w-64 rounded-lg border border-glass-border-hover glass-float px-2.5 py-1.5 text-2xs leading-snug text-foreground shadow-lg animate-fade-in"
          >
            {props.content}
          </span>
        </Portal>
      </Show>
    </span>
  )
}

export interface DropdownItem {
  id?: string
  label?: string
  icon?: JSX.Element
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  divider?: boolean
  onSelect?: () => void
}

/** Keeps a floating panel glued to its anchor even for pure layout shifts (no scroll/resize event). */
function trackAnchorWhileOpen(
  isOpen: () => boolean,
  getAnchor: () => HTMLElement | undefined,
  update: () => void,
) {
  let raf = 0
  let last = ''
  const tick = () => {
    if (!isOpen()) return
    const el = getAnchor()
    if (el?.isConnected) {
      const r = el.getBoundingClientRect()
      const key = `${r.left},${r.top},${r.width},${r.height}`
      if (key !== last) {
        last = key
        update()
      }
    }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  onCleanup(() => cancelAnimationFrame(raf))
}

function computeMenuStyle(
  anchor: { left: number; right: number; top: number; bottom: number },
  align: 'left' | 'right' = 'left',
  measured?: { width?: number; height?: number },
): Record<string, string> {
  const margin = OVERLAY_MARGIN
  const minWidth = MENU_MIN_WIDTH
  const vw = window.innerWidth
  const vh = window.innerHeight
  const maxW = Math.max(0, vw - margin * 2)
  const width = Math.min(Math.max(measured?.width ?? 0, minWidth), maxW)
  const desiredLeft = align === 'right' ? anchor.right - width : anchor.left
  const left = Math.max(margin, Math.min(desiredLeft, Math.max(margin, vw - width - margin)))
  const bottomAnchor = Math.max(margin, Math.min(anchor.bottom, vh - margin))
  const topAnchor = Math.max(margin, Math.min(anchor.top, vh - margin))
  const spaceBelow = Math.max(0, vh - margin - bottomAnchor)
  const spaceAbove = Math.max(0, topAnchor - margin)
  const neededH = measured?.height && measured.height > 0 ? measured.height : 220
  const placeUp = spaceBelow < neededH && spaceAbove > spaceBelow

  return {
    position: 'fixed',
    'z-index': String(zIndex.menu),
    'min-width': `${Math.min(minWidth, maxW)}px`,
    'max-width': `${maxW}px`,
    'max-height': `${Math.max(OVERLAY_MIN_HEIGHT, placeUp ? spaceAbove : spaceBelow)}px`,
    left: `${left}px`,
    // When neither side has 120px of room, shift the anchor so the floor-sized panel stays on-screen.
    ...(placeUp
      ? { bottom: `${Math.min(vh - topAnchor, Math.max(margin, vh - margin - OVERLAY_MIN_HEIGHT))}px` }
      : { top: `${Math.min(bottomAnchor, Math.max(margin, vh - margin - OVERLAY_MIN_HEIGHT))}px` }),
  }
}

function restoreTriggerFocus(container: HTMLElement | undefined, previousFocus: Element | null) {
  if (previousFocus instanceof HTMLElement && previousFocus.isConnected && container?.contains(previousFocus)) {
    previousFocus.focus()
    return
  }
  const target = getFocusableElements(container)[0]
  if (target?.isConnected) target.focus()
}

function handleMenuKeyDown(
  e: KeyboardEvent,
  items: DropdownItem[],
  activeIdx: number,
  setActiveIdx: (idx: number) => void,
  onActivate: (item: DropdownItem) => void,
) {
  if (e.defaultPrevented || isComposingEvent(e)) return
  const valid = items
    .map((item, idx) => (!item.divider && !item.disabled ? idx : -1))
    .filter(idx => idx >= 0)
  if (valid.length === 0) return

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    const pos = valid.indexOf(activeIdx)
    setActiveIdx(pos < 0 ? valid[0] : valid[(pos + 1) % valid.length])
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    const pos = valid.indexOf(activeIdx)
    setActiveIdx(pos < 0 ? valid[valid.length - 1] : valid[(pos - 1 + valid.length) % valid.length])
  } else if (e.key === 'Home') {
    e.preventDefault()
    setActiveIdx(valid[0])
  } else if (e.key === 'End') {
    e.preventDefault()
    setActiveIdx(valid[valid.length - 1])
  } else if (e.key === 'Enter' && activeIdx >= 0) {
    e.preventDefault()
    const item = items[activeIdx]
    if (item && !item.disabled && !item.divider) onActivate(item)
  }
}

const MenuPanel: Component<{
  menuId: string
  items: DropdownItem[]
  activeIdx: number
  ariaLabel?: string
  style: Record<string, string>
  onHoverIdx: (idx: number) => void
  onSelectItem: (item: DropdownItem) => void
  refCallback: (el: HTMLDivElement) => void
}> = props => {
  let listEl: HTMLDivElement | undefined

  createEffect(() => {
    const idx = props.activeIdx
    if (idx < 0 || !listEl) return
    const activeEl = listEl.querySelector(`[id="${props.menuId}-item-${idx}"]`)
    if (activeEl instanceof HTMLElement && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' })
    }
  })

  return (
    <div
      id={props.menuId}
      ref={el => {
        listEl = el
        props.refCallback(el)
      }}
      role="menu"
      tabIndex={-1}
      aria-label={props.ariaLabel ?? 'Menu'}
      aria-activedescendant={props.activeIdx >= 0 ? `${props.menuId}-item-${props.activeIdx}` : undefined}
      style={props.style}
      class="rounded-xl glass-float p-1.5 flex flex-col gap-0.5 overflow-y-auto shadow-xl animate-fade-in"
    >
      <For each={props.items}>
        {(item, idx) => (
          <Show
            when={!item.divider}
            fallback={<div role="separator" class="my-1 border-t border-subtle/60" />}
          >
            <button
              id={`${props.menuId}-item-${idx()}`}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onMouseEnter={() => !item.disabled && props.onHoverIdx(idx())}
              onClick={e => {
                e.stopPropagation()
                if (!item.disabled) props.onSelectItem(item)
              }}
              class={`ui-control w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                item.danger
                  ? 'text-danger hover:bg-danger/10'
                  : props.activeIdx === idx()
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
                <span class="font-mono text-3xs text-faint shrink-0">{item.shortcut}</span>
              </Show>
            </button>
          </Show>
        )}
      </For>
    </div>
  )
}

export interface DropdownProps {
  trigger: JSX.Element
  items: DropdownItem[]
  align?: 'left' | 'right'
  disabled?: boolean
  class?: string
  ariaLabel?: string
}

export const Dropdown: Component<DropdownProps> = props => {
  const [open, setOpen] = createSignal(false)
  const [activeIdx, setActiveIdx] = createSignal(-1)
  const [menuStyle, setMenuStyle] = createSignal<Record<string, string>>({})
  const menuId = createUniqueId()
  let rootRef: HTMLDivElement | undefined
  let menuRef: HTMLDivElement | undefined

  const actionableIndices = () =>
    props.items
      .map((item, idx) => (!item.divider && !item.disabled ? idx : -1))
      .filter(idx => idx >= 0)

  function updatePosition() {
    if (!rootRef) return
    const rect = rootRef.getBoundingClientRect()
    const menuRect = menuRef?.isConnected ? menuRef.getBoundingClientRect() : undefined
    setMenuStyle(
      computeMenuStyle(
        { left: rect.left, right: rect.right, top: rect.top - 6, bottom: rect.bottom + 6 },
        props.align ?? 'left',
        menuRect ? { width: menuRect.width, height: menuRect.height } : undefined,
      ),
    )
  }

  function openMenu(initialIdx?: number) {
    if (props.disabled) return
    updatePosition()
    setActiveIdx(initialIdx !== undefined ? initialIdx : (actionableIndices()[0] ?? -1))
    setOpen(true)
  }

  function closeMenu() {
    setOpen(false)
    setActiveIdx(-1)
  }

  createEffect(() => {
    if (props.disabled && open()) closeMenu()
  })

  createEffect(() => {
    if (!open()) return
    const previousFocus = document.activeElement
    updatePosition()
    queueMicrotask(() => {
      if (open()) updatePosition()
    })
    trackAnchorWhileOpen(open, () => rootRef, updatePosition)

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (rootRef?.contains(target) || menuRef?.contains(target)) return
      closeMenu()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      handleMenuKeyDown(e, props.items, activeIdx(), setActiveIdx, item => {
        closeMenu()
        item.onSelect?.()
      })
    }
    const onReposition = (e: Event) => {
      if (!open()) return
      if (e.type === 'scroll' && e.target instanceof Node && menuRef?.contains(e.target)) return
      updatePosition()
    }
    const popEscape = pushEscapeHandler(() => {
      closeMenu()
      restoreTriggerFocus(rootRef, previousFocus)
    })
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onReposition)
    window.addEventListener('scroll', onReposition, true)
    onCleanup(() => {
      popEscape()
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
      onClick={() => {
        if (props.disabled) return
        if (open()) closeMenu()
        else openMenu()
      }}
      onKeyDown={e => {
        if (props.disabled || open()) return
        const valid = actionableIndices()
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          e.stopPropagation()
          openMenu(valid[0] ?? -1)
        } else if (e.key === 'ArrowUp') {
          e.preventDefault()
          e.stopPropagation()
          openMenu(valid[valid.length - 1] ?? -1)
        }
      }}
    >
      {props.trigger}
      <Show when={open()}>
        <Portal>
          <MenuPanel
            menuId={menuId}
            refCallback={el => { menuRef = el }}
            items={props.items}
            activeIdx={activeIdx()}
            ariaLabel={props.ariaLabel}
            style={menuStyle()}
            onHoverIdx={setActiveIdx}
            onSelectItem={item => {
              closeMenu()
              item.onSelect?.()
            }}
          />
        </Portal>
      </Show>
    </div>
  )
}

export interface PopoverProps {
  trigger: JSX.Element
  content?: JSX.Element | ((close: () => void) => JSX.Element)
  children?: JSX.Element | ((close: () => void) => JSX.Element)
  open?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  placement?: 'bottom' | 'top'
  align?: 'left' | 'right' | 'center'
  width?: number | string
  ariaLabel?: string
  class?: string
}

export const Popover: Component<PopoverProps> = props => {
  const [internalOpen, setInternalOpen] = createSignal(false)
  const [popStyle, setPopStyle] = createSignal<Record<string, string>>({})
  let rootRef: HTMLDivElement | undefined
  let panelRef: HTMLDivElement | undefined

  const isOpen = () => (props.open !== undefined ? props.open : internalOpen())

  function setOpenState(next: boolean) {
    if (props.open === undefined) setInternalOpen(next)
    props.onOpenChange?.(next)
  }

  function updatePosition() {
    if (!rootRef) return
    const rect = rootRef.getBoundingClientRect()
    const panelRect = panelRef?.isConnected ? panelRef.getBoundingClientRect() : undefined
    const margin = OVERLAY_MARGIN
    const maxW = Math.max(0, window.innerWidth - margin * 2)
    const numericWidth = typeof props.width === 'number'
      ? props.width
      : (panelRect && panelRect.width > 0 ? panelRect.width : 280)
    const width = Math.min(numericWidth, maxW)

    let desiredLeft = rect.left
    if (props.align === 'right') desiredLeft = rect.right - width
    else if (props.align === 'center') desiredLeft = rect.left + rect.width / 2 - width / 2
    const left = Math.max(margin, Math.min(desiredLeft, Math.max(margin, window.innerWidth - width - margin)))

    const bottomAnchor = Math.max(margin, Math.min(rect.bottom + 8, window.innerHeight - margin))
    const topAnchor = Math.max(margin, Math.min(rect.top - 8, window.innerHeight - margin))
    const spaceBelow = Math.max(0, window.innerHeight - margin - bottomAnchor)
    const spaceAbove = Math.max(0, topAnchor - margin)
    const minNeed = panelRect && panelRect.height > 0 ? panelRect.height : 220
    const placeUp = props.placement === 'top'
      ? spaceAbove >= Math.min(minNeed, 160) || spaceAbove > spaceBelow
      : spaceBelow < minNeed && spaceAbove > spaceBelow

    setPopStyle({
      position: 'fixed',
      'z-index': String(zIndex.popover),
      width: typeof props.width === 'string' ? props.width : `${width}px`,
      'max-width': `${maxW}px`,
      'max-height': `${Math.max(OVERLAY_MIN_HEIGHT, placeUp ? spaceAbove : spaceBelow)}px`,
      left: `${left}px`,
      ...(placeUp
        ? { bottom: `${Math.min(window.innerHeight - topAnchor, Math.max(margin, window.innerHeight - margin - OVERLAY_MIN_HEIGHT))}px` }
        : { top: `${Math.min(bottomAnchor, Math.max(margin, window.innerHeight - margin - OVERLAY_MIN_HEIGHT))}px` }),
    })
  }

  function close() {
    setOpenState(false)
  }

  createEffect(() => {
    if (props.disabled && isOpen() && props.open === undefined) setInternalOpen(false)
  })

  createEffect(() => {
    if (!isOpen()) return
    const previousFocus = document.activeElement
    updatePosition()
    queueMicrotask(() => {
      if (isOpen()) updatePosition()
    })
    trackAnchorWhileOpen(isOpen, () => rootRef, updatePosition)

    let panelRo: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined' && panelRef) {
      panelRo = new ResizeObserver(() => {
        if (isOpen()) updatePosition()
      })
      panelRo.observe(panelRef)
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (rootRef?.contains(target) || panelRef?.contains(target)) return
      close()
    }
    const onReposition = (e: Event) => {
      if (!isOpen()) return
      if (e.type === 'scroll' && e.target instanceof Node && panelRef?.contains(e.target)) return
      updatePosition()
    }
    const popEscape = pushEscapeHandler(() => {
      close()
      restoreTriggerFocus(rootRef, previousFocus)
    })
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('resize', onReposition)
    window.addEventListener('scroll', onReposition, true)
    onCleanup(() => {
      panelRo?.disconnect()
      popEscape()
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onReposition)
      window.removeEventListener('scroll', onReposition, true)
    })
  })

  const renderContent = () => {
    const raw = props.content ?? props.children
    return typeof raw === 'function' ? raw(close) : raw
  }

  return (
    <div
      ref={rootRef}
      class={`relative inline-flex ${props.class ?? ''}`}
      onClick={() => {
        if (props.disabled) return
        if (!isOpen()) updatePosition()
        setOpenState(!isOpen())
      }}
    >
      {props.trigger}
      <Show when={isOpen()}>
        <Portal>
          <div
            ref={panelRef}
            role="dialog"
            aria-label={props.ariaLabel ?? 'Popover'}
            style={popStyle()}
            onClick={e => e.stopPropagation()}
            class="rounded-card glass-float p-3.5 overflow-y-auto shadow-2xl animate-fade-in"
          >
            {renderContent()}
          </div>
        </Portal>
      </Show>
    </div>
  )
}

export interface ContextMenuProps {
  items: DropdownItem[]
  disabled?: boolean
  ariaLabel?: string
  class?: string
  children?: JSX.Element
}

export const ContextMenu: Component<ContextMenuProps> = props => {
  const [open, setOpen] = createSignal(false)
  const [activeIdx, setActiveIdx] = createSignal(-1)
  const [menuStyle, setMenuStyle] = createSignal<Record<string, string>>({})
  const menuId = createUniqueId()
  let menuRef: HTMLDivElement | undefined
  let lastPoint = { x: 0, y: 0 }

  const actionableIndices = () =>
    props.items
      .map((item, idx) => (!item.divider && !item.disabled ? idx : -1))
      .filter(idx => idx >= 0)

  function updatePosition() {
    const menuRect = menuRef?.isConnected ? menuRef.getBoundingClientRect() : undefined
    setMenuStyle(
      computeMenuStyle(
        { left: lastPoint.x, right: lastPoint.x, top: lastPoint.y - 6, bottom: lastPoint.y + 6 },
        'left',
        menuRect ? { width: menuRect.width, height: menuRect.height } : undefined,
      ),
    )
  }

  function closeMenu() {
    setOpen(false)
    setActiveIdx(-1)
  }

  function handleContextMenu(e: MouseEvent) {
    if (props.disabled) return
    e.preventDefault()
    lastPoint = { x: e.clientX, y: e.clientY }
    updatePosition()
    setActiveIdx(actionableIndices()[0] ?? -1)
    setOpen(true)
  }

  createEffect(() => {
    if (!open()) return
    updatePosition()
    queueMicrotask(() => {
      if (open()) updatePosition()
    })

    const onPointerDown = (e: PointerEvent) => {
      if (menuRef?.contains(e.target as Node)) return
      closeMenu()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      handleMenuKeyDown(e, props.items, activeIdx(), setActiveIdx, item => {
        closeMenu()
        item.onSelect?.()
      })
    }
    const popEscape = pushEscapeHandler(closeMenu)
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && menuRef?.contains(e.target)) return
      closeMenu()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', onScroll, true)
    onCleanup(() => {
      popEscape()
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', onScroll, true)
    })
  })

  return (
    <div onContextMenu={handleContextMenu} class={props.class}>
      {props.children}
      <Show when={open()}>
        <Portal>
          <MenuPanel
            menuId={menuId}
            refCallback={el => { menuRef = el }}
            items={props.items}
            activeIdx={activeIdx()}
            ariaLabel={props.ariaLabel ?? 'Context menu'}
            style={menuStyle()}
            onHoverIdx={setActiveIdx}
            onSelectItem={item => {
              closeMenu()
              item.onSelect?.()
            }}
          />
        </Portal>
      </Show>
    </div>
  )
}
