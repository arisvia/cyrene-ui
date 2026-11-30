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
  untrack,
} from 'solid-js'
import { Portal } from 'solid-js/web'
import { isComposingEvent } from '../lib/dom'
import { useFormField } from '../lib/formContext'
import { pushEscapeHandler } from '../lib/overlayStack'
import { useUILocale } from '../locale'
import { IconCheck, IconChevronDown, IconClose, IconMinus } from '../icons'
import { controlSizes, type ControlSize } from './types'
import { OVERLAY_MARGIN, SELECT_MIN_WIDTH, SELECT_MAX_WIDTH, zIndex } from '../lib/tokens'

export interface SelectOption {
  value: string
  label: string
  description?: string
  badge?: string
  group?: string
  disabled?: boolean
}

function findNextEnabledIndex(items: ReadonlyArray<{ disabled?: boolean }>, current: number, delta: 1 | -1): number {
  const len = items.length
  if (len === 0) return -1
  const start = current >= 0 && current < len ? current : (delta > 0 ? -1 : 0)
  for (let step = 1; step <= len; step++) {
    const idx = (start + delta * step + len) % len
    if (!items[idx]?.disabled) return idx
  }
  return -1
}

function findEdgeEnabledIndex(items: ReadonlyArray<{ disabled?: boolean }>, edge: 'first' | 'last'): number {
  if (edge === 'first') return items.findIndex(item => !item.disabled)
  for (let i = items.length - 1; i >= 0; i--) {
    if (!items[i]?.disabled) return i
  }
  return -1
}

/** APG listbox typeahead: printable chars accumulate within 500ms and jump to the next prefix match. */
function createTypeaheadState() {
  let buffer = ''
  let lastTime = 0
  return {
    match(
      e: KeyboardEvent,
      items: ReadonlyArray<{ label: string; disabled?: boolean }>,
      activeIndex: number,
    ): number {
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return -1
      const char = e.key.toLowerCase()
      if (char === ' ' && buffer === '') return -1
      const now = Date.now()
      buffer = now - lastTime > 500 ? char : buffer + char
      lastTime = now
      // Repeating the same char cycles single-char matches; otherwise search after the active item.
      const cycling = buffer.length > 1 && buffer.split('').every(c => c === buffer[0])
      const query = cycling ? buffer[0] : buffer
      const start = cycling || buffer.length === 1 ? activeIndex + 1 : activeIndex
      for (let step = 0; step < items.length; step++) {
        const idx = (start + step + items.length) % items.length
        const item = items[idx]
        if (item && !item.disabled && item.label.toLowerCase().startsWith(query)) return idx
      }
      return -1
    },
    reset() {
      buffer = ''
      lastTime = 0
    },
  }
}

function computeFloatingBoxStyle(rect: DOMRect, align?: 'left' | 'right'): Record<string, string> {
  const margin = OVERLAY_MARGIN
  const maxWidth = Math.max(0, Math.min(SELECT_MAX_WIDTH, window.innerWidth - margin * 2))
  const width = Math.min(Math.max(rect.width, SELECT_MIN_WIDTH), maxWidth)
  const desiredLeft = align === 'right' ? rect.right - width : rect.left
  const left = Math.max(margin, Math.min(desiredLeft, window.innerWidth - width - margin))
  const bottomAnchor = Math.max(margin, Math.min(rect.bottom + 6, window.innerHeight - margin))
  const topAnchor = Math.max(margin, Math.min(rect.top - 6, window.innerHeight - margin))
  const spaceBelow = Math.max(0, window.innerHeight - margin - bottomAnchor)
  const spaceAbove = Math.max(0, topAnchor - margin)
  const placeUp = spaceBelow < 280 && spaceAbove > spaceBelow

  return {
    position: 'fixed',
    'z-index': String(zIndex.select),
    width: `${width}px`,
    'min-width': `${width}px`,
    'max-width': `${maxWidth}px`,
    'max-height': `${placeUp ? spaceAbove : spaceBelow}px`,
    left: `${left}px`,
    ...(placeUp
      ? { bottom: `${window.innerHeight - topAnchor}px` }
      : { top: `${bottomAnchor}px` }),
  }
}

export interface SelectProps {
  id?: string
  value?: string
  options: (SelectOption | { value: string; label: string })[]
  onChange?: (v: string) => void
  size?: ControlSize
  class?: string
  ariaLabel?: string
  ariaDescribedBy?: string
  placeholder?: string
  searchable?: boolean
  clearable?: boolean
  disabled?: boolean
  invalid?: boolean
  align?: 'left' | 'right'
}

export const Select: Component<SelectProps> = props => {
  const { messages } = useUILocale()
  const field = useFormField()
  const [open, setOpen] = createSignal(false)
  const [search, setSearch] = createSignal('')
  const [activeIndex, setActiveIndex] = createSignal(0)
  const [popoverStyle, setPopoverStyle] = createSignal<Record<string, string>>({})
  const [showSearch, setShowSearch] = createSignal(false)
  const listboxId = createUniqueId()
  let rootRef: HTMLDivElement | undefined
  let triggerRef: HTMLButtonElement | undefined
  let popoverRef: HTMLDivElement | undefined
  let searchInputRef: HTMLInputElement | undefined

  const effectiveId = () => props.id ?? field?.id()
  const effectiveInvalid = () => props.invalid ?? field?.invalid() ?? false
  const effectiveDescribedBy = () => props.ariaDescribedBy ?? field?.describedBy()

  const selectedOption = () => (props.options as SelectOption[]).find(o => o.value === (props.value ?? ''))
  const isSelected = () => !!selectedOption()
  const displayLabel = () => selectedOption()?.label || props.placeholder || (props.options[0]?.label ?? '')

  const filteredOptions = createMemo(() => {
    const q = search().trim().toLowerCase()
    const opts = props.options as SelectOption[]
    if (!q) return opts
    return opts.filter(
      o =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.group && o.group.toLowerCase().includes(q)) ||
        (o.description && o.description.toLowerCase().includes(q)) ||
        (o.badge && o.badge.toLowerCase().includes(q)),
    )
  })

  const INITIAL_LIMIT = 40
  const [displayLimit, setDisplayLimit] = createSignal(INITIAL_LIMIT)

  const visibleOptions = createMemo(() => {
    const list = filteredOptions()
    if (list.length <= INITIAL_LIMIT) return list
    return list.slice(0, displayLimit())
  })

  createEffect(on([search, open], ([_q, isOpen]) => {
    if (!isOpen) {
      setDisplayLimit(INITIAL_LIMIT)
      return
    }
    const opts = untrack(filteredOptions)
    const currentIdx = opts.findIndex(o => !o.disabled && o.value === (props.value ?? ''))
    const initialIdx = currentIdx >= 0 ? currentIdx : findEdgeEnabledIndex(opts, 'first')
    setDisplayLimit(initialIdx >= INITIAL_LIMIT ? initialIdx + 10 : INITIAL_LIMIT)
    setActiveIndex(initialIdx)
  }))

  createEffect(() => {
    if (!open()) return
    const popEscape = pushEscapeHandler(closeAndFocus)
    onCleanup(popEscape)
  })

  createEffect(() => {
    if (!open()) return
    const idx = activeIndex()
    const el = document.getElementById(`${listboxId}-opt-${idx}`)
    el?.scrollIntoView?.({ block: 'nearest' })
  })

  function updatePosition() {
    if (!rootRef) return
    setPopoverStyle(computeFloatingBoxStyle(rootRef.getBoundingClientRect(), props.align))
  }

  function closeMenu() {
    setOpen(false)
    setSearch('')
  }

  function closeAndFocus() {
    closeMenu()
    triggerRef?.focus()
  }

  function commitOption(opt: SelectOption | undefined) {
    if (!opt || opt.disabled || props.disabled) return
    props.onChange?.(opt.value)
    closeAndFocus()
  }

  function toggleOpen() {
    if (props.disabled) return
    if (!open()) {
      updatePosition()
      setShowSearch(Boolean(props.searchable ?? props.options.length > 8))
      setOpen(true)
      queueMicrotask(() => {
        if (open()) (searchInputRef ?? triggerRef)?.focus()
      })
    } else {
      closeAndFocus()
    }
  }

  const handleListScroll = (e: Event) => {
    const el = e.currentTarget as HTMLElement
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) {
      if (displayLimit() < filteredOptions().length) {
        setDisplayLimit(l => l + 40)
      }
    }
  }

  onMount(() => {
    const typeahead = createTypeaheadState()
    createEffect(() => {
      if (!open()) typeahead.reset()
    })
    const handleOutsideClick = (e: MouseEvent | PointerEvent) => {
      if (!open()) return
      const target = e.target as Node
      if (rootRef?.contains(target) || popoverRef?.contains(target)) return
      closeMenu()
    }

    const handleScrollOrResize = (e: Event) => {
      if (!open()) return
      if (e.type === 'scroll' && e.target instanceof Node && popoverRef?.contains(e.target)) return
      updatePosition()
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isComposingEvent(e)) return
      if (!open()) {
        if (rootRef?.contains(document.activeElement)) {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') {
            e.preventDefault()
            toggleOpen()
            return
          }
          const idx = typeahead.match(e, filteredOptions(), activeIndex())
          if (idx >= 0) {
            e.preventDefault()
            toggleOpen()
            setDisplayLimit(Math.min(filteredOptions().length, Math.max(INITIAL_LIMIT, idx + 10)))
            setActiveIndex(idx)
          }
        }
        return
      }

      if (props.disabled || (!rootRef?.contains(document.activeElement) && !popoverRef?.contains(document.activeElement))) return

      // Navigate the full filtered list, not just the rendered window; grow the window on demand.
      const opts = filteredOptions()
      const reveal = (idx: number) => {
        if (idx >= displayLimit()) setDisplayLimit(Math.min(opts.length, idx + 10))
      }
      if (e.key === 'Tab') {
        closeAndFocus()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        const next = findNextEnabledIndex(opts, activeIndex(), 1)
        if (next >= 0) {
          reveal(next)
          setActiveIndex(next)
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        const prev = findNextEnabledIndex(opts, activeIndex(), -1)
        if (prev >= 0) {
          reveal(prev)
          setActiveIndex(prev)
        }
      } else if (e.key === 'Home' && e.target !== searchInputRef) {
        e.preventDefault()
        const first = findEdgeEnabledIndex(opts, 'first')
        if (first >= 0) {
          reveal(first)
          setActiveIndex(first)
        }
      } else if (e.key === 'End' && e.target !== searchInputRef) {
        e.preventDefault()
        setDisplayLimit(opts.length)
        const last = findEdgeEnabledIndex(opts, 'last')
        if (last >= 0) setActiveIndex(last)
      } else if (e.key === 'Enter' || (e.key === ' ' && e.target !== searchInputRef)) {
        if (e.target instanceof HTMLElement && e.target.closest('[role="option"]')) return
        e.preventDefault()
        commitOption(opts[activeIndex()])
      } else if (e.target !== searchInputRef) {
        const idx = typeahead.match(e, opts, activeIndex())
        if (idx >= 0) {
          e.preventDefault()
          reveal(idx)
          setActiveIndex(idx)
        }
      }
    }

    window.addEventListener('pointerdown', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    onCleanup(() => {
      window.removeEventListener('pointerdown', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    })
  })

  const triggerSizes: Record<ControlSize, string> = {
    sm: `${controlSizes.sm} min-h-8 pl-3 pr-2.5 gap-2`,
    md: `${controlSizes.md} min-h-9 pl-3.5 pr-3 gap-2.5`,
    lg: `${controlSizes.lg} min-h-11 pl-4 pr-3.5 gap-3`,
  }

  const chevronSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  }

  const optionSizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3 py-2 text-sm',
    lg: 'px-3.5 py-2.5 text-base',
  }

  const activeDescendantId = () => {
    const opts = visibleOptions()
    const idx = activeIndex()
    return open() && opts[idx] && !opts[idx].disabled ? `${listboxId}-opt-${idx}` : undefined
  }

  return (
    <div ref={rootRef} class={`ui-select ${props.class ?? ''}`}>
      <div
        onClick={toggleOpen}
        class={`ui-field w-full min-w-0 flex items-center justify-between ${triggerSizes[props.size ?? 'md']} rounded-control hover:border-glass-border-hover has-[:focus-visible]:border-accent has-[:focus-visible]:shadow-[0_0_0_3px_var(--ring-soft)] ${
          open() ? 'ring-2 ring-accent/30 border-accent' : ''
        } ${effectiveInvalid() ? 'border-danger!' : ''} ${props.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <button
          ref={triggerRef}
          id={effectiveId()}
          type="button"
          role="combobox"
          aria-expanded={open()}
          aria-haspopup="listbox"
          aria-controls={open() ? listboxId : undefined}
          aria-activedescendant={activeDescendantId()}
          aria-invalid={effectiveInvalid() || undefined}
          aria-describedby={effectiveDescribedBy()}
          aria-label={props.ariaLabel || displayLabel()}
          title={selectedOption()?.description || displayLabel()}
          disabled={props.disabled}
          onClick={e => {
            e.stopPropagation()
            toggleOpen()
          }}
          class="flex-1 min-w-0 flex items-center gap-1.5 text-left bg-transparent border-none p-0 outline-none cursor-pointer disabled:cursor-not-allowed"
        >
          <Show when={selectedOption()?.badge}>
            <span class="text-3xs font-mono px-1.5 py-0.5 rounded bg-surface-inset text-muted shrink-0 border border-subtle/50">
              {selectedOption()!.badge}
            </span>
          </Show>
          <span class={`truncate ${isSelected() ? 'text-text font-medium' : 'text-faint'}`}>
            {displayLabel()}
          </span>
        </button>
        <div class="flex items-center gap-1 shrink-0 text-faint ml-1">
          <Show when={props.clearable && isSelected() && !props.disabled}>
            <button
              type="button"
              aria-label={messages().clear}
              title={messages().clear}
              onClick={e => {
                e.stopPropagation()
                props.onChange?.('')
                closeMenu()
                triggerRef?.focus()
              }}
              class="p-0.5 rounded text-faint hover:text-foreground hover:bg-hover transition-colors cursor-pointer"
            >
              <IconClose size={13} />
            </button>
          </Show>
          <IconChevronDown
            class={`${chevronSizes[props.size ?? 'md']} transition-transform duration-200 pointer-events-none ${
              open() ? 'rotate-180 text-accent' : ''
            }`}
          />
        </div>
      </div>

      <Show when={open()}>
        <Portal>
          <div
            ref={popoverRef}
            style={popoverStyle()}
            class="rounded-control glass-float p-1.5 flex flex-col gap-1 overflow-hidden animate-fade-in"
          >
            <Show when={showSearch()}>
              <div class="shrink-0 px-1 pt-0.5 pb-1 border-b border-subtle/60">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search()}
                  onInput={e => setSearch(e.currentTarget.value)}
                  placeholder={messages().searchOptions}
                  aria-label={messages().searchOptions}
                  class="ui-field w-full px-2.5 py-1.5 text-xs rounded-md"
                  onClick={e => e.stopPropagation()}
                />
              </div>
            </Show>
            <div
              id={listboxId}
              role="listbox"
              aria-label={props.ariaLabel || displayLabel()}
              class="min-h-0 max-h-60 overflow-y-auto space-y-0.5 px-1"
              onScroll={handleListScroll}
            >
              <For each={visibleOptions()}>
                {(o, idx) => {
                  const selected = () => (props.value ?? '') === o.value
                  const highlighted = () => activeIndex() === idx()
                  const isOptDisabled = () => Boolean(props.disabled || o.disabled)
                  const showGroup = () => {
                    if (!o.group) return false
                    const prev = visibleOptions()[idx() - 1]
                    return !prev || prev.group !== o.group
                  }
                  return (
                    <>
                      <Show when={showGroup()}>
                        <div class="px-2.5 pt-2 pb-1 text-3xs font-semibold uppercase tracking-wider text-faint select-none">
                          {o.group}
                        </div>
                      </Show>
                      <button
                        id={`${listboxId}-opt-${idx()}`}
                        type="button"
                        role="option"
                        aria-selected={selected()}
                        aria-disabled={isOptDisabled() || undefined}
                        disabled={isOptDisabled()}
                        onMouseEnter={() => { if (!isOptDisabled()) setActiveIndex(idx()) }}
                        class={`ui-control border border-transparent w-full flex items-center justify-between gap-2.5 ${optionSizes[props.size ?? 'md']} rounded-lg text-left font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          selected()
                            ? 'bg-accent/15 text-accent'
                            : highlighted() && !isOptDisabled()
                              ? 'bg-hover text-text'
                              : 'text-text hover:bg-hover hover:text-text'
                        }`}
                        onClick={() => commitOption(o)}
                      >
                        <div class="min-w-0 flex-1 flex flex-col py-0.5">
                          <div class="flex items-center gap-1.5 min-w-0">
                            <Show when={o.badge}>
                              <span class="text-3xs font-mono px-1.5 py-0.5 rounded bg-surface-inset text-muted shrink-0 border border-subtle/40">
                                {o.badge}
                              </span>
                            </Show>
                            <span class="truncate font-medium text-xs">{o.label}</span>
                          </div>
                          <Show when={o.description}>
                            <span class="text-3xs font-mono text-faint truncate mt-0.5">{o.description}</span>
                          </Show>
                        </div>
                        <Show when={selected()}>
                          <IconCheck class="w-4 h-4 text-accent shrink-0 animate-scale-in" stroke-width="2.5" />
                        </Show>
                      </button>
                    </>
                  )
                }}
              </For>
              <Show when={displayLimit() < filteredOptions().length}>
                <div class="px-2 py-1.5 text-center text-3xs text-faint border-t border-subtle/30">
                  {messages().showingOptions(visibleOptions().length, filteredOptions().length)}
                </div>
              </Show>
              <Show when={filteredOptions().length === 0}>
                <div class="px-3 py-3 text-center text-xs text-faint">{messages().noMatchingOptions}</div>
              </Show>
            </div>
          </div>
        </Portal>
      </Show>
    </div>
  )
}

export interface SwitchProps {
  id?: string
  ariaLabel?: string
  ariaDescribedBy?: string
  label?: JSX.Element
  checked?: boolean
  disabled?: boolean
  size?: 'sm' | 'md'
  onChange?: (v: boolean) => void
  class?: string
}

export const Switch: Component<SwitchProps> = props => {
  const field = useFormField()
  const isSm = () => props.size === 'sm'
  const effectiveId = () => props.id ?? field?.id()
  const effectiveDescribedBy = () => props.ariaDescribedBy ?? field?.describedBy()

  const control = (
    <button
      id={effectiveId()}
      type="button"
      role="switch"
      aria-label={props.ariaLabel}
      aria-describedby={effectiveDescribedBy()}
      aria-checked={props.checked ?? false}
      disabled={props.disabled}
      onClick={e => {
        e.stopPropagation()
        props.onChange?.(!props.checked)
      }}
      class={`ui-control relative inline-flex items-center shrink-0 p-0.5 rounded-full disabled:opacity-50 disabled:cursor-not-allowed shadow-inner transition-colors duration-200 ${
        isSm() ? 'w-7 h-4' : 'w-9 h-5'
      } ${
        props.checked ? 'bg-accent' : 'bg-control-border'
      } ${props.label ? '' : (props.class ?? '')}`}
    >
      <span
        class={`pointer-events-none block rounded-full bg-switch-thumb shadow-sm transition-transform duration-200 ${
          isSm() ? 'w-3 h-3' : 'w-4 h-4'
        } ${
          props.checked ? (isSm() ? 'translate-x-3' : 'translate-x-4') : 'translate-x-0'
        }`}
      />
    </button>
  )

  return (
    <Show when={props.label} fallback={control}>
      <label
        class={`inline-flex items-center gap-2 select-none ${
          props.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        } ${props.class ?? ''}`}
      >
        {control}
        <span class="text-xs font-medium text-foreground">{props.label}</span>
      </label>
    </Show>
  )
}

export interface CheckboxProps {
  id?: string
  checked?: boolean
  indeterminate?: boolean
  disabled?: boolean
  invalid?: boolean
  onChange?: (checked: boolean) => void
  label?: JSX.Element
  description?: JSX.Element
  ariaDescribedBy?: string
  class?: string
  children?: JSX.Element
}

export const Checkbox: Component<CheckboxProps> = props => {
  const field = useFormField()
  let inputRef: HTMLInputElement | undefined
  createEffect(() => {
    if (inputRef) {
      inputRef.indeterminate = Boolean(props.indeterminate && !props.checked)
    }
  })

  const effectiveId = () => props.id ?? field?.id()
  const effectiveInvalid = () => props.invalid ?? field?.invalid() ?? false
  const effectiveDescribedBy = () => props.ariaDescribedBy ?? field?.describedBy()
  const hasMultiline = () => Boolean(props.description)
  const activeVisual = () => Boolean(props.checked || props.indeterminate)

  return (
    <label
      class={`${
        hasMultiline() ? 'flex items-start gap-3' : 'inline-flex items-center gap-2'
      } select-none cursor-pointer group ${
        props.disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
      } ${props.class ?? ''}`}
    >
      <div class={`relative flex items-center justify-center shrink-0 ${hasMultiline() ? 'mt-0.5' : ''}`}>
        <input
          ref={inputRef}
          id={effectiveId()}
          type="checkbox"
          class="sr-only peer"
          checked={props.checked ?? false}
          disabled={props.disabled}
          aria-invalid={effectiveInvalid() || undefined}
          aria-describedby={effectiveDescribedBy()}
          onChange={e => props.onChange?.(e.currentTarget.checked)}
        />
        <div
          class={`w-4 h-4 rounded-chip border transition-[background-color,border-color,box-shadow] duration-200 flex items-center justify-center shadow-xs peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 ${
            activeVisual()
              ? 'bg-accent border-accent text-on-accent'
              : 'border-control-border bg-control group-hover:border-glass-border-hover group-hover:bg-hover'
          }`}
        >
          <Show
            when={props.checked}
            fallback={
              <Show when={props.indeterminate}>
                <IconMinus class="w-3 h-3" stroke-width="3" />
              </Show>
            }
          >
            <IconCheck class="w-3 h-3" stroke-width="3" />
          </Show>
        </div>
      </div>
      <Show when={props.label || props.description || props.children}>
        <div class="min-w-0 text-xs leading-snug">
          <Show when={props.label}>
            <div class="font-medium text-foreground group-hover:text-accent transition-colors">{props.label}</div>
          </Show>
          <Show when={props.description}>
            <div class="text-2xs text-faint mt-0.5">{props.description}</div>
          </Show>
          {props.children}
        </div>
      </Show>
    </label>
  )
}

export interface SegmentedOption<T extends string = string> {
  value: T
  label: JSX.Element
  icon?: JSX.Element
  disabled?: boolean
}

export interface SegmentedProps<T extends string = string> {
  value: T
  onChange: (value: T, event?: MouseEvent) => void
  options: Array<SegmentedOption<T>>
  size?: ControlSize
  block?: boolean
  disabled?: boolean
  ariaLabel?: string
  class?: string
}

export function Segmented<T extends string = string>(props: SegmentedProps<T>): JSX.Element {
  const size = () => props.size ?? 'sm'
  const field = useFormField()
  const options = createMemo(() => props.options)
  const [thumb, setThumb] = createSignal<{ left: number; width: number }>({ left: 0, width: 0 })
  let trackRef: HTMLDivElement | undefined
  const btnMap = new Map<T, HTMLButtonElement>()
  let disposed = false
  const ro = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => {
      if (!disposed) updateThumb()
    })
    : undefined

  function updateThumb() {
    const activeOpt = options().find(opt => opt.value === props.value)
    const btn = activeOpt ? btnMap.get(activeOpt.value) : undefined
    if (btn && btn.offsetWidth > 0) {
      const next = { left: btn.offsetLeft, width: btn.offsetWidth }
      setThumb(prev => (prev.left === next.left && prev.width === next.width ? prev : next))
    } else {
      setThumb(prev => (prev.left === 0 && prev.width === 0 ? prev : { left: 0, width: 0 }))
    }
  }

  createEffect(() => {
    props.value
    size()
    props.block
    for (const opt of options()) {
      opt.value
      opt.label
      opt.icon
      opt.disabled
    }
    queueMicrotask(() => {
      if (!disposed) updateThumb()
    })
  })

  onMount(() => {
    updateThumb()
    if (ro && trackRef) ro.observe(trackRef)
    const fonts = typeof document !== 'undefined' ? (document as Document & { fonts?: FontFaceSet }).fonts : undefined
    const onSync = () => {
      if (!disposed) updateThumb()
    }
    fonts?.ready?.then(onSync).catch(() => {})
    fonts?.addEventListener?.('loadingdone', onSync)
    window.addEventListener('resize', onSync)
    onCleanup(() => {
      disposed = true
      ro?.disconnect()
      fonts?.removeEventListener?.('loadingdone', onSync)
      window.removeEventListener('resize', onSync)
    })
  })

  function selectByTarget(currentIdx: number, target: 'prev' | 'next' | 'first' | 'last') {
    if (props.disabled) return
    const list = options()
    let nextIdx = -1
    if (target === 'first') nextIdx = findEdgeEnabledIndex(list, 'first')
    else if (target === 'last') nextIdx = findEdgeEnabledIndex(list, 'last')
    else nextIdx = findNextEnabledIndex(list, currentIdx, target === 'next' ? 1 : -1)
    const nextOpt = nextIdx >= 0 ? list[nextIdx] : undefined
    if (nextOpt && nextOpt.value !== props.value) {
      props.onChange(nextOpt.value)
      const nextBtn = btnMap.get(nextOpt.value)
      nextBtn?.focus()
      nextBtn?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
  }

  const sizeClass = () => {
    if (size() === 'lg') return 'px-4.5 py-2.5 text-sm'
    if (size() === 'md') return 'px-4 py-2 text-sm'
    return 'px-3.5 py-1.5 text-xs'
  }

  return (
    <div
      role="tablist"
      aria-label={props.ariaLabel}
      id={field?.id()}
      aria-describedby={field?.describedBy()}
      aria-invalid={field?.invalid() || undefined}
      aria-disabled={props.disabled || undefined}
      class={`${
        props.block ? 'flex w-full' : 'inline-flex shrink-0 max-w-full'
      } overflow-x-auto no-scrollbar rounded-xl bg-surface-inset border border-subtle select-none ${
        props.disabled ? 'opacity-60' : ''
      } ${props.class ?? ''}`}
    >
      <div
        ref={trackRef}
        role="presentation"
        class={`relative flex flex-nowrap items-center gap-1 p-1 ${props.block ? 'w-full' : 'min-w-full w-max'}`}
      >
        <Show when={thumb().width > 0}>
          <span
            aria-hidden="true"
            class="pointer-events-none absolute top-1 bottom-1 rounded-lg glass-segment transition-[left,width] duration-200 ease-(--ease-out-expo)"
            style={{ left: `${thumb().left}px`, width: `${thumb().width}px` }}
          />
        </Show>
        <For each={options()}>
          {(opt, idx) => {
            let btnEl: HTMLButtonElement | undefined
            onCleanup(() => {
              if (btnEl && btnMap.get(opt.value) === btnEl) btnMap.delete(opt.value)
              if (btnEl) ro?.unobserve(btnEl)
            })
            const isActive = () => props.value === opt.value
            const isDisabled = () => Boolean(props.disabled || opt.disabled)
            return (
              <button
                ref={el => {
                  btnEl = el
                  btnMap.set(opt.value, el)
                  ro?.observe(el)
                }}
                type="button"
                role="tab"
                aria-selected={isActive()}
                disabled={isDisabled()}
                onClick={e => {
                  if (!isDisabled() && props.value !== opt.value) {
                    props.onChange(opt.value, e)
                  }
                }}
                onKeyDown={e => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault()
                    selectByTarget(idx(), 'next')
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault()
                    selectByTarget(idx(), 'prev')
                  } else if (e.key === 'Home') {
                    e.preventDefault()
                    selectByTarget(idx(), 'first')
                  } else if (e.key === 'End') {
                    e.preventDefault()
                    selectByTarget(idx(), 'last')
                  }
                }}
                class={`relative z-raised ui-control border font-medium rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  props.block ? 'flex-1 min-w-0' : ''
                } ${sizeClass()} ${
                  isActive()
                    ? `${thumb().width === 0 ? 'glass-segment' : 'border-transparent'} text-foreground`
                    : 'text-muted hover:text-foreground hover:bg-hover border-transparent'
                }`}
              >
                <Show when={opt.icon}>
                  <span class="shrink-0">{opt.icon}</span>
                </Show>
                <span>{opt.label}</span>
              </button>
            )
          }}
        </For>
      </div>
    </div>
  )
}

export interface SliderProps {
  id?: string
  value: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  label?: string
  hint?: string
  valueDisplay?: string | number
  unit?: string
  ariaDescribedBy?: string
  onChange?: (val: number) => void
  onInput?: (val: number) => void
  class?: string
}

export const Slider: Component<SliderProps> = props => {
  const field = useFormField()
  const effectiveId = () => props.id ?? field?.id()
  const effectiveDescribedBy = () => props.ariaDescribedBy ?? field?.describedBy()
  const min = () => props.min ?? 0
  const max = () => props.max ?? 100
  const step = () => props.step ?? 1
  const pct = () => {
    const range = max() - min()
    if (range <= 0) return 0
    return Math.min(100, Math.max(0, ((props.value - min()) / range) * 100))
  }

  let lastNotified: number | undefined

  function commitChange(val: number, source: 'input' | 'change') {
    // The trailing `change` of one gesture duplicates the last `input`; drop it.
    if (source === 'change' && lastNotified === val) return
    // Repeated `input` at the same value is noise unless the controlled value diverged
    // (e.g. the parent rejected or reset the last committed value).
    if (source === 'input' && lastNotified === val && props.value === val) return
    lastNotified = val
    props.onChange?.(val)
  }

  return (
    <div class={`space-y-1.5 w-full select-none ${props.class ?? ''}`}>
      <Show when={props.label || props.valueDisplay !== undefined || props.unit}>
        <div class="flex items-center justify-between text-xs">
          <Show when={props.label}>
            <span class="font-medium text-muted">{props.label}</span>
          </Show>
          <span class="font-mono text-2xs font-semibold text-foreground px-2 py-0.5 rounded-md bg-hover border border-subtle/50 shadow-2xs">
            {props.valueDisplay ?? `${props.value}${props.unit ?? ''}`}
          </span>
        </div>
      </Show>
      <div class="relative flex items-center h-6 w-full">
        <div class="absolute inset-x-0 h-1.5 rounded-full bg-control-border pointer-events-none overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-accent to-accent/90 rounded-full transition-[width] duration-75"
            style={{ width: `${pct()}%` }}
          />
        </div>
        <input
          id={effectiveId()}
          type="range"
          aria-label={props.label}
          aria-describedby={effectiveDescribedBy()}
          min={min()}
          max={max()}
          step={step()}
          disabled={props.disabled}
          value={props.value}
          onInput={e => {
            const val = Number(e.currentTarget.value)
            props.onInput?.(val)
            commitChange(val, 'input')
          }}
          onChange={e => {
            commitChange(Number(e.currentTarget.value), 'change')
          }}
          class="relative w-full z-raised appearance-none bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent [&::-moz-range-progress]:bg-transparent focus-visible:ring-2 focus-visible:ring-accent/30 rounded-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
        />
      </div>
      <Show when={props.hint}>
        <p class="text-2xs text-faint leading-relaxed">{props.hint}</p>
      </Show>
    </div>
  )
}

export interface RadioOption<T extends string = string> {
  value: T
  label: JSX.Element
  description?: JSX.Element
  disabled?: boolean
}

export interface RadioGroupProps<T extends string = string> {
  value: T
  onChange: (value: T) => void
  options: Array<RadioOption<T>>
  name?: string
  variant?: 'list' | 'card'
  orientation?: 'vertical' | 'horizontal'
  disabled?: boolean
  ariaLabel?: string
  class?: string
}

export function RadioGroup<T extends string = string>(props: RadioGroupProps<T>): JSX.Element {
  const groupName = props.name ?? createUniqueId()
  const field = useFormField()
  const isCard = () => props.variant === 'card'
  const isHorizontal = () => props.orientation === 'horizontal'

  return (
    <div
      role="radiogroup"
      aria-label={props.ariaLabel}
      id={field?.id()}
      aria-describedby={field?.describedBy()}
      aria-invalid={field?.invalid() || undefined}
      class={`flex ${isHorizontal() ? 'flex-row flex-wrap gap-3' : 'flex-col gap-2'} ${props.class ?? ''}`}
    >
      <For each={props.options}>
        {opt => {
          const checked = () => props.value === opt.value
          const isDisabled = () => Boolean(props.disabled || opt.disabled)
          return (
            <label
              class={`group relative select-none ${
                isDisabled() ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
              } ${
                isCard()
                  ? `flex items-start gap-3 p-3 rounded-xl border transition-all duration-150 ${
                      checked()
                        ? 'border-accent/60 bg-accent/10 shadow-xs'
                        : 'border-subtle bg-control hover:border-glass-border-hover hover:bg-hover'
                    }`
                  : 'inline-flex items-start gap-2.5'
              }`}
            >
              <input
                type="radio"
                name={groupName}
                value={opt.value}
                checked={checked()}
                disabled={isDisabled()}
                onChange={() => {
                  if (!isDisabled()) props.onChange(opt.value)
                }}
                class="sr-only peer"
              />
              <span
                aria-hidden="true"
                class={`mt-0.5 w-4 h-4 rounded-full border shrink-0 flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 ${
                  checked()
                    ? 'border-accent bg-accent'
                    : 'border-control-border bg-control group-hover:border-glass-border-hover'
                }`}
              >
                <Show when={checked()}>
                  <span class="w-1.5 h-1.5 rounded-full bg-on-accent animate-scale-in" />
                </Show>
              </span>
              <span class="min-w-0 text-xs leading-snug">
                <span class={`block font-medium ${checked() ? 'text-foreground' : 'text-text group-hover:text-foreground'}`}>
                  {opt.label}
                </span>
                <Show when={opt.description}>
                  <span class="block text-2xs text-faint mt-0.5">{opt.description}</span>
                </Show>
              </span>
            </label>
          )
        }}
      </For>
    </div>
  )
}

export interface TagInputProps {
  id?: string
  values: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  suggestions?: Array<{ value: string; label?: string }>
  caseInsensitiveDedup?: boolean
  splitOnPaste?: boolean
  maxTags?: number
  disabled?: boolean
  invalid?: boolean
  ariaLabel?: string
  ariaDescribedBy?: string
  class?: string
}

export const TagInput: Component<TagInputProps> = props => {
  const { messages } = useUILocale()
  const field = useFormField()
  const [draft, setDraft] = createSignal('')
  let inputRef: HTMLInputElement | undefined

  const effectiveId = () => props.id ?? field?.id()
  const effectiveInvalid = () => props.invalid ?? field?.invalid() ?? false
  const effectiveDescribedBy = () => props.ariaDescribedBy ?? field?.describedBy()

  const normalize = (v: string) => (props.caseInsensitiveDedup === false ? v.trim() : v.trim().toLowerCase())

  const hasTag = (candidate: string, list: string[] = props.values) => {
    const key = normalize(candidate)
    return list.some(item => normalize(item) === key)
  }

  function addTags(rawItems: string[]) {
    if (props.disabled) return
    const next = [...props.values]
    for (const raw of rawItems) {
      if (props.maxTags !== undefined && next.length >= props.maxTags) break
      const trimmed = raw.trim()
      if (!trimmed || hasTag(trimmed, next)) continue
      next.push(trimmed)
    }
    if (next.length !== props.values.length) {
      props.onChange(next)
    }
    setDraft('')
  }

  function addTag(raw: string) {
    addTags([raw])
  }

  function removeTag(index: number) {
    if (props.disabled) return
    props.onChange(props.values.filter((_, i) => i !== index))
  }

  const remainingSuggestions = createMemo(() =>
    (props.suggestions ?? []).filter(s => !hasTag(s.value)),
  )

  return (
    <div class={`space-y-2 ${props.class ?? ''}`}>
      <div
        onClick={() => { if (!props.disabled) inputRef?.focus() }}
        class={`ui-field rounded-control px-2.5 py-2 flex flex-wrap items-center gap-1.5 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--ring-soft)] ${
          effectiveInvalid() ? 'border-danger!' : ''
        } ${
          props.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-text'
        }`}
      >
        <For each={props.values}>
          {(tag, idx) => (
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-inset border border-subtle font-mono text-xs text-foreground">
              <span>{tag}</span>
              <Show when={!props.disabled}>
                <button
                  type="button"
                  aria-label={`${messages().clear} ${tag}`}
                  onClick={e => {
                    e.stopPropagation()
                    removeTag(idx())
                  }}
                  class="text-faint hover:text-danger transition-colors cursor-pointer"
                >
                  <IconClose size={11} />
                </button>
              </Show>
            </span>
          )}
        </For>
        <input
          ref={inputRef}
          id={effectiveId()}
          type="text"
          value={draft()}
          disabled={props.disabled}
          aria-invalid={effectiveInvalid() || undefined}
          aria-describedby={effectiveDescribedBy()}
          placeholder={props.placeholder ?? messages().addTagPlaceholder}
          aria-label={props.ariaLabel ?? props.placeholder ?? messages().addTagPlaceholder}
          onInput={e => setDraft(e.currentTarget.value)}
          onPaste={e => {
            if (props.splitOnPaste === false) return
            const text = e.clipboardData?.getData('text') ?? ''
            if (/[,\r\n]/.test(text)) {
              e.preventDefault()
              addTags(text.split(/[,\r\n]+/))
            }
          }}
          onKeyDown={e => {
            if (isComposingEvent(e)) return
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              addTag(draft())
            } else if (e.key === 'Backspace' && draft() === '' && props.values.length > 0) {
              removeTag(props.values.length - 1)
            }
          }}
          class="flex-1 min-w-32 bg-transparent text-xs text-text placeholder:text-faint outline-none py-0.5"
        />
      </div>
      <Show when={remainingSuggestions().length > 0 && !props.disabled}>
        <div class="flex flex-wrap items-center gap-1.5">
          <For each={remainingSuggestions()}>
            {item => (
              <button
                type="button"
                onClick={() => addTag(item.value)}
                class="pill cursor-pointer"
              >
                + {item.label ?? item.value}
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}

export interface MultiSelectProps {
  id?: string
  values: string[]
  onChange: (next: string[]) => void
  options: (SelectOption | { value: string; label: string })[]
  placeholder?: string
  size?: ControlSize
  disabled?: boolean
  invalid?: boolean
  maxDisplayTags?: number
  searchable?: boolean
  clearable?: boolean
  align?: 'left' | 'right'
  ariaLabel?: string
  ariaDescribedBy?: string
  class?: string
}

export const MultiSelect: Component<MultiSelectProps> = props => {
  const { messages } = useUILocale()
  const field = useFormField()
  const [open, setOpen] = createSignal(false)
  const [search, setSearch] = createSignal('')
  const [activeIndex, setActiveIndex] = createSignal(0)
  const [popoverStyle, setPopoverStyle] = createSignal<Record<string, string>>({})
  const [showSearch, setShowSearch] = createSignal(false)
  const listboxId = createUniqueId()
  let rootRef: HTMLDivElement | undefined
  let triggerRef: HTMLButtonElement | undefined
  let popoverRef: HTMLDivElement | undefined
  let searchInputRef: HTMLInputElement | undefined

  const effectiveId = () => props.id ?? field?.id()
  const effectiveInvalid = () => props.invalid ?? field?.invalid() ?? false
  const effectiveDescribedBy = () => props.ariaDescribedBy ?? field?.describedBy()

  const allOptions = () => props.options as SelectOption[]

  const selectedOptions = createMemo(() => {
    const map = new Map(allOptions().map(o => [o.value, o]))
    return props.values.map(v => map.get(v) ?? { value: v, label: v })
  })

  const filteredOptions = createMemo(() => {
    const q = search().trim().toLowerCase()
    const opts = allOptions()
    if (!q) return opts
    return opts.filter(
      o =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.group && o.group.toLowerCase().includes(q)) ||
        (o.description && o.description.toLowerCase().includes(q)),
    )
  })

  const maxTags = () => props.maxDisplayTags ?? 3

  function updatePosition() {
    if (!rootRef) return
    setPopoverStyle(computeFloatingBoxStyle(rootRef.getBoundingClientRect(), props.align))
  }

  function closeMenu() {
    setOpen(false)
    setSearch('')
  }

  function closeAndFocus() {
    closeMenu()
    triggerRef?.focus()
  }

  function toggleValue(val: string) {
    if (props.disabled) return
    const opt = allOptions().find(o => o.value === val)
    if (opt?.disabled) return
    if (props.values.includes(val)) {
      props.onChange(props.values.filter(v => v !== val))
    } else {
      props.onChange([...props.values, val])
    }
  }

  function toggleOpen() {
    if (props.disabled) return
    if (!open()) {
      updatePosition()
      setShowSearch(Boolean(props.searchable ?? props.options.length > 6))
      setOpen(true)
      queueMicrotask(() => {
        if (open()) (searchInputRef ?? triggerRef)?.focus()
      })
    } else {
      closeAndFocus()
    }
  }

  createEffect(on([search, open], ([_q, isOpen]) => {
    if (!isOpen) return
    setActiveIndex(findEdgeEnabledIndex(untrack(filteredOptions), 'first'))
  }))

  createEffect(() => {
    if (!open()) return
    const popEscape = pushEscapeHandler(closeAndFocus)
    onCleanup(popEscape)
  })

  createEffect(() => {
    if (!open()) return
    const idx = activeIndex()
    const el = document.getElementById(`${listboxId}-opt-${idx}`)
    el?.scrollIntoView?.({ block: 'nearest' })
  })

  onMount(() => {
    const typeahead = createTypeaheadState()
    createEffect(() => {
      if (!open()) typeahead.reset()
    })
    const onPointerDown = (e: PointerEvent) => {
      if (!open()) return
      const target = e.target as Node
      if (rootRef?.contains(target) || popoverRef?.contains(target)) return
      closeMenu()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (!open() || isComposingEvent(e)) return
      if (props.disabled || (!rootRef?.contains(document.activeElement) && !popoverRef?.contains(document.activeElement))) return
      const opts = filteredOptions()
      if (e.key === 'Tab') {
        closeAndFocus()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        const next = findNextEnabledIndex(opts, activeIndex(), 1)
        if (next >= 0) setActiveIndex(next)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        const prev = findNextEnabledIndex(opts, activeIndex(), -1)
        if (prev >= 0) setActiveIndex(prev)
      } else if (e.key === 'Home' && e.target !== searchInputRef) {
        e.preventDefault()
        const first = findEdgeEnabledIndex(opts, 'first')
        if (first >= 0) setActiveIndex(first)
      } else if (e.key === 'End' && e.target !== searchInputRef) {
        e.preventDefault()
        const last = findEdgeEnabledIndex(opts, 'last')
        if (last >= 0) setActiveIndex(last)
      } else if (e.key === 'Enter' && opts[activeIndex()] && !opts[activeIndex()].disabled) {
        if (e.target instanceof HTMLElement && e.target.closest('[role="option"]')) return
        e.preventDefault()
        toggleValue(opts[activeIndex()].value)
      } else if (e.target !== searchInputRef) {
        const idx = typeahead.match(e, opts, activeIndex())
        if (idx >= 0) {
          e.preventDefault()
          setActiveIndex(idx)
        }
      }
    }
    const sync = (e: Event) => {
      if (!open()) return
      if (e.type === 'scroll' && e.target instanceof Node && popoverRef?.contains(e.target)) return
      updatePosition()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('scroll', sync, true)
    window.addEventListener('resize', sync)
    onCleanup(() => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('scroll', sync, true)
      window.removeEventListener('resize', sync)
    })
  })

  const sizeClass = () => {
    if (props.size === 'sm') return 'min-h-8 pl-2.5 pr-2 py-1 text-xs'
    if (props.size === 'lg') return 'min-h-11 pl-3.5 pr-3 py-1.5 text-base'
    return 'min-h-9 pl-3 pr-2.5 py-1 text-sm'
  }

  const activeDescendantId = () => {
    const opts = filteredOptions()
    const idx = activeIndex()
    return open() && opts[idx] && !opts[idx].disabled ? `${listboxId}-opt-${idx}` : undefined
  }

  return (
    <div ref={rootRef} class={`ui-select ${props.class ?? ''}`}>
      <div
        onClick={toggleOpen}
        class={`ui-field w-full min-w-0 flex items-center justify-between gap-1.5 ${sizeClass()} rounded-control hover:border-glass-border-hover has-[:focus-visible]:border-accent has-[:focus-visible]:shadow-[0_0_0_3px_var(--ring-soft)] ${
          open() ? 'ring-2 ring-accent/30 border-accent' : ''
        } ${effectiveInvalid() ? 'border-danger!' : ''} ${props.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div class="flex-1 min-w-0 flex items-center flex-wrap gap-1">
          <For each={selectedOptions().slice(0, maxTags())}>
            {opt => (
              <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-surface-inset border border-subtle text-2xs font-medium text-foreground max-w-36">
                <span class="truncate">{opt.label}</span>
                <Show when={!props.disabled}>
                  <button
                    type="button"
                    aria-label={`${messages().clear} ${opt.label}`}
                    onClick={e => {
                      e.stopPropagation()
                      toggleValue(opt.value)
                      triggerRef?.focus()
                    }}
                    class="text-faint hover:text-danger transition-colors cursor-pointer"
                  >
                    <IconClose size={10} />
                  </button>
                </Show>
              </span>
            )}
          </For>
          <Show when={selectedOptions().length > maxTags()}>
            <span class="text-2xs font-mono px-1.5 py-0.5 rounded-md bg-accent/15 text-accent font-medium">
              +{selectedOptions().length - maxTags()}
            </span>
          </Show>
          <button
            ref={triggerRef}
            id={effectiveId()}
            type="button"
            role="combobox"
            aria-expanded={open()}
            aria-haspopup="listbox"
            aria-controls={open() ? listboxId : undefined}
            aria-activedescendant={activeDescendantId()}
            aria-invalid={effectiveInvalid() || undefined}
            aria-describedby={effectiveDescribedBy()}
            aria-label={props.ariaLabel || props.placeholder || messages().selectedCount(props.values.length)}
            disabled={props.disabled}
            onClick={e => {
              e.stopPropagation()
              toggleOpen()
            }}
            class={
              selectedOptions().length > 0
                ? 'sr-only'
                : 'w-full text-left bg-transparent border-none p-0 text-faint truncate cursor-pointer disabled:cursor-not-allowed outline-none'
            }
          >
            <Show when={selectedOptions().length === 0}>
              {props.placeholder ?? messages().selectedCount(0)}
            </Show>
          </button>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <Show when={props.clearable !== false && props.values.length > 0 && !props.disabled}>
            <button
              type="button"
              aria-label={messages().clearAll}
              title={messages().clearAll}
              onClick={e => {
                e.stopPropagation()
                props.onChange([])
                closeMenu()
                triggerRef?.focus()
              }}
              class="p-0.5 rounded text-faint hover:text-foreground hover:bg-hover transition-colors cursor-pointer"
            >
              <IconClose size={13} />
            </button>
          </Show>
          <IconChevronDown
            class={`w-3.5 h-3.5 text-faint transition-transform duration-200 pointer-events-none ${
              open() ? 'rotate-180 text-accent' : ''
            }`}
          />
        </div>
      </div>

      <Show when={open()}>
        <Portal>
          <div
            ref={popoverRef}
            style={popoverStyle()}
            class="rounded-control glass-float p-1.5 flex flex-col gap-1 overflow-hidden animate-fade-in"
          >
            <Show when={showSearch()}>
              <div class="shrink-0 px-1 pt-0.5 pb-1 border-b border-subtle/60">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search()}
                  onInput={e => setSearch(e.currentTarget.value)}
                  placeholder={messages().searchOptions}
                  aria-label={messages().searchOptions}
                  class="ui-field w-full px-2.5 py-1.5 text-xs rounded-md"
                  onClick={e => e.stopPropagation()}
                />
              </div>
            </Show>
            <div
              id={listboxId}
              role="listbox"
              aria-multiselectable="true"
              aria-label={props.ariaLabel || messages().selectedCount(props.values.length)}
              class="min-h-0 max-h-60 overflow-y-auto space-y-0.5 px-1"
            >
              <For each={filteredOptions()}>
                {(o, idx) => {
                  const selected = () => props.values.includes(o.value)
                  const highlighted = () => activeIndex() === idx()
                  const showGroup = () => {
                    if (!o.group) return false
                    const prev = filteredOptions()[idx() - 1]
                    return !prev || prev.group !== o.group
                  }
                  return (
                    <>
                      <Show when={showGroup()}>
                        <div class="px-2.5 pt-2 pb-1 text-3xs font-semibold uppercase tracking-wider text-faint select-none">
                          {o.group}
                        </div>
                      </Show>
                      <button
                        id={`${listboxId}-opt-${idx()}`}
                        type="button"
                        role="option"
                        aria-selected={selected()}
                        aria-disabled={o.disabled || undefined}
                        disabled={o.disabled}
                        onMouseEnter={() => { if (!o.disabled) setActiveIndex(idx()) }}
                        onClick={() => toggleValue(o.value)}
                        class={`ui-control border border-transparent w-full flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-lg text-left text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          selected()
                            ? 'bg-accent/12 text-foreground'
                            : highlighted() && !o.disabled
                              ? 'bg-hover text-text'
                              : 'text-text hover:bg-hover'
                        }`}
                      >
                        <div class="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            class={`w-3.5 h-3.5 rounded-box border flex items-center justify-center shrink-0 transition-colors ${
                              selected() ? 'bg-accent border-accent text-on-accent' : 'border-control-border bg-control'
                            }`}
                          >
                            <Show when={selected()}>
                              <IconCheck class="w-2.5 h-2.5" stroke-width="3" />
                            </Show>
                          </span>
                          <span class="truncate">{o.label}</span>
                        </div>
                        <Show when={o.badge}>
                          <span class="text-3xs font-mono px-1.5 py-0.5 rounded bg-surface-inset text-muted shrink-0 border border-subtle/40">
                            {o.badge}
                          </span>
                        </Show>
                      </button>
                    </>
                  )
                }}
              </For>
              <Show when={filteredOptions().length === 0}>
                <div class="px-3 py-3 text-center text-xs text-faint">{messages().noMatchingOptions}</div>
              </Show>
            </div>
          </div>
        </Portal>
      </Show>
    </div>
  )
}
