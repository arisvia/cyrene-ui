import {
  type Component,
  type JSX,
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  on,
  onCleanup,
  onMount,
} from 'solid-js'
import { Portal } from 'solid-js/web'
import { isComposingEvent } from '../lib/dom'
import { acquireScrollLock, pushDialogLayer, pushEscapeHandler, trapTabInPanel, type DialogLayer } from '../lib/overlayStack'
import { useUILocale } from '../locale'
import { IconSearch } from '../icons'
import { Kbd } from './Button'

export interface CommandItem {
  id: string
  label: string
  description?: string
  group?: string
  icon?: JSX.Element
  shortcut?: string
  keywords?: string[]
  disabled?: boolean
  onSelect: () => void
}

export interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onOpen?: () => void
  enableShortcut?: boolean
  items: CommandItem[]
  placeholder?: string
  emptyMessage?: string
  class?: string
}

export const CommandPalette: Component<CommandPaletteProps> = props => {
  const { messages } = useUILocale()
  const [query, setQuery] = createSignal('')
  const [activeIndex, setActiveIndex] = createSignal(0)
  const listId = createUniqueId()
  let inputRef: HTMLInputElement | undefined
  let panelRef: HTMLDivElement | undefined
  let previousFocus: Element | null = null
  let dialogLayer: DialogLayer | undefined

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase()
    if (!q) return props.items
    return props.items.filter(
      item =>
        item.label.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.group && item.group.toLowerCase().includes(q)) ||
        (item.keywords && item.keywords.some(k => k.toLowerCase().includes(q))),
    )
  })

  const actionableIndices = createMemo(() =>
    filtered()
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter(i => i >= 0),
  )

  createEffect(on(() => props.open, isOpen => {
    if (isOpen) {
      setQuery('')
      setActiveIndex(actionableIndices()[0] ?? -1)
      previousFocus = document.activeElement
      const releaseScroll = acquireScrollLock()
      const popEscape = pushEscapeHandler(() => props.onClose())
      dialogLayer = pushDialogLayer()
      let active = true
      queueMicrotask(() => {
        if (active) inputRef?.focus()
      })
      onCleanup(() => {
        active = false
        dialogLayer?.pop()
        dialogLayer = undefined
        popEscape()
        releaseScroll()
        const focusWasInsidePanel = Boolean(
          panelRef && document.activeElement instanceof Node && panelRef.contains(document.activeElement),
        )
        if (
          previousFocus instanceof HTMLElement &&
          previousFocus.isConnected &&
          (!document.activeElement || document.activeElement === document.body || focusWasInsidePanel)
        ) {
          previousFocus.focus()
        }
        previousFocus = null
      })
    }
  }))

  createEffect(() => {
    filtered()
    const valid = actionableIndices()
    if (!valid.includes(activeIndex())) {
      setActiveIndex(valid[0] ?? -1)
    }
  })

  createEffect(() => {
    if (!props.open) return
    const idx = activeIndex()
    if (idx < 0) return
    document.getElementById(`${listId}-cmd-${idx}`)?.scrollIntoView?.({ block: 'nearest' })
  })

  function runCommand(item: CommandItem | undefined) {
    if (!item || item.disabled) return
    props.onClose()
    item.onSelect()
  }

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (props.enableShortcut && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (props.open) props.onClose()
        else props.onOpen?.()
        return
      }
      if (!props.open || isComposingEvent(e)) return
      if (e.key === 'Tab') {
        if (!e.defaultPrevented && dialogLayer?.isTopDialog()) trapTabInPanel(e, panelRef)
        return
      }
      // A dialog opened above the palette owns arrow/Enter keys until it closes.
      if (!dialogLayer?.isTopDialog()) return
      const list = filtered()
      const valid = actionableIndices()
      if (e.key === 'ArrowDown' && valid.length > 0) {
        e.preventDefault()
        const pos = valid.indexOf(activeIndex())
        setActiveIndex(valid[(pos + 1) % valid.length])
      } else if (e.key === 'ArrowUp' && valid.length > 0) {
        e.preventDefault()
        const pos = valid.indexOf(activeIndex())
        setActiveIndex(valid[(pos - 1 + valid.length) % valid.length])
      } else if (e.key === 'Enter' && activeIndex() >= 0) {
        e.preventDefault()
        runCommand(list[activeIndex()])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    onCleanup(() => window.removeEventListener('keydown', onKeyDown))
  })

  return (
    <Show when={props.open}>
      <Portal>
        <div class="fixed inset-0 z-palette flex items-start justify-center pt-(--palette-offset) px-4">
          <button
            type="button"
            tabIndex={-1}
            aria-label={messages().close}
            onClick={props.onClose}
            class="absolute inset-0 w-full h-full bg-overlay backdrop-blur-md animate-fade-in border-none cursor-default"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={props.placeholder ?? messages().commandPlaceholder}
            class={`relative z-raised w-full max-w-xl rounded-2xl glass-float overflow-hidden shadow-2xl animate-scale-in flex flex-col max-h-(--palette-max-height) ${props.class ?? ''}`}
          >
            <div class="flex items-center gap-2.5 px-4 py-3 border-b border-subtle/60">
              <IconSearch size={16} class="text-faint shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query()}
                onInput={e => setQuery(e.currentTarget.value)}
                placeholder={props.placeholder ?? messages().commandPlaceholder}
                aria-label={props.placeholder ?? messages().commandPlaceholder}
                class="flex-1 min-w-0 bg-transparent text-sm text-foreground placeholder:text-faint outline-none"
              />
              <Kbd>Esc</Kbd>
            </div>

            <div role="listbox" class="flex-1 min-h-0 overflow-y-auto px-1 py-2 space-y-0.5">
              <Show
                when={filtered().length > 0}
                fallback={
                  <div class="py-10 text-center text-xs text-faint">
                    {props.emptyMessage ?? messages().noCommands}
                  </div>
                }
              >
                <For each={filtered()}>
                  {(item, idx) => {
                    const showGroup = () => {
                      if (!item.group) return false
                      const prev = filtered()[idx() - 1]
                      return !prev || prev.group !== item.group
                    }
                    const isActive = () => activeIndex() === idx()
                    return (
                      <>
                        <Show when={showGroup()}>
                          <div class="px-3 pt-2 pb-1 text-3xs font-semibold uppercase tracking-wider text-faint select-none">
                            {item.group}
                          </div>
                        </Show>
                        <button
                          id={`${listId}-cmd-${idx()}`}
                          type="button"
                          role="option"
                          aria-selected={isActive()}
                          disabled={item.disabled}
                          onMouseEnter={() => !item.disabled && setActiveIndex(idx())}
                          onClick={() => runCommand(item)}
                          class={`ui-control w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isActive() ? 'bg-accent/15 text-foreground' : 'text-text hover:bg-hover'
                          }`}
                        >
                          <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <Show when={item.icon}>
                              <span class={`shrink-0 ${isActive() ? 'text-accent' : 'text-muted'}`}>{item.icon}</span>
                            </Show>
                            <div class="min-w-0 flex-1">
                              <div class="text-xs sm:text-sm font-medium truncate">{item.label}</div>
                              <Show when={item.description}>
                                <div class="text-2xs text-faint truncate">{item.description}</div>
                              </Show>
                            </div>
                          </div>
                          <Show when={item.shortcut}>
                            <Kbd>{item.shortcut}</Kbd>
                          </Show>
                        </button>
                      </>
                    )
                  }}
                </For>
              </Show>
            </div>

            <div class="shrink-0 flex items-center justify-between px-4 py-2 border-t border-subtle/50 bg-surface-inset/50 text-2xs text-faint">
              <div class="flex items-center gap-3">
                <span class="inline-flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd></span>
                <span class="inline-flex items-center gap-1"><Kbd>Enter</Kbd></span>
              </div>
              <Show when={props.enableShortcut}>
                <span class="inline-flex items-center gap-1"><Kbd>Ctrl</Kbd>+<Kbd>K</Kbd></span>
              </Show>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  )
}
