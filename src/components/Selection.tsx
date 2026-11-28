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
  onMount,
} from 'solid-js'
import { Portal } from 'solid-js/web'
import { useUILocale } from '../locale'
import { IconCheck, IconChevronDown, IconClose, IconMinus } from '../icons'
import { controlSizes, type ControlSize } from './types'

export interface SelectOption {
  value: string
  label: string
  description?: string
  badge?: string
}

export const Select: Component<{
  value?: string
  options: (SelectOption | { value: string; label: string })[]
  onChange?: (v: string) => void
  size?: ControlSize
  class?: string
  ariaLabel?: string
  placeholder?: string
  disabled?: boolean
  align?: 'left' | 'right'
}> = props => {
  const { messages } = useUILocale()
  const [open, setOpen] = createSignal(false)
  const [search, setSearch] = createSignal('')
  const [activeIndex, setActiveIndex] = createSignal(0)
  const [popoverStyle, setPopoverStyle] = createSignal<Record<string, string>>({})
  const listboxId = createUniqueId()
  let rootRef: HTMLDivElement | undefined
  let triggerRef: HTMLButtonElement | undefined
  let popoverRef: HTMLDivElement | undefined
  let searchInputRef: HTMLInputElement | undefined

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

  createEffect(() => {
    search()
    open()
    setDisplayLimit(INITIAL_LIMIT)
    const opts = visibleOptions()
    const currentIdx = opts.findIndex(o => o.value === (props.value ?? ''))
    setActiveIndex(currentIdx >= 0 ? currentIdx : 0)
  })

  function updatePosition() {
    if (!rootRef) return
    const rect = rootRef.getBoundingClientRect()
    const margin = 8
    const maxWidth = Math.max(0, Math.min(520, window.innerWidth - margin * 2))
    const width = Math.min(Math.max(rect.width, 240), maxWidth)
    const desiredLeft = props.align === 'right' ? rect.right - width : rect.left
    const left = Math.max(margin, Math.min(desiredLeft, window.innerWidth - width - margin))
    const bottomAnchor = Math.max(margin, Math.min(rect.bottom + 6, window.innerHeight - margin))
    const topAnchor = Math.max(margin, Math.min(rect.top - 6, window.innerHeight - margin))
    const spaceBelow = Math.max(0, window.innerHeight - margin - bottomAnchor)
    const spaceAbove = Math.max(0, topAnchor - margin)
    const placeUp = spaceBelow < 280 && spaceAbove > spaceBelow

    setPopoverStyle({
      position: 'fixed',
      'z-index': '110',
      width: `${width}px`,
      'min-width': `${width}px`,
      'max-width': `${maxWidth}px`,
      'max-height': `${placeUp ? spaceAbove : spaceBelow}px`,
      left: `${left}px`,
      ...(placeUp
        ? { bottom: `${window.innerHeight - topAnchor}px` }
        : { top: `${bottomAnchor}px` }),
    })
  }

  function closeAndFocus() {
    setOpen(false)
    triggerRef?.focus()
  }

  function commitOption(opt: SelectOption | undefined) {
    if (!opt || props.disabled) return
    props.onChange?.(opt.value)
    closeAndFocus()
    setSearch('')
  }

  function toggleOpen() {
    if (props.disabled) return
    if (!open()) {
      updatePosition()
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
    const handleOutsideClick = (e: MouseEvent | PointerEvent) => {
      const target = e.target as Node
      if (rootRef?.contains(target) || popoverRef?.contains(target)) return
      setOpen(false)
    }

    const handleScrollOrResize = () => {
      if (open()) updatePosition()
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open()) {
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') && rootRef?.contains(document.activeElement)) {
          e.preventDefault()
          toggleOpen()
        }
        return
      }

      if (props.disabled || (!rootRef?.contains(document.activeElement) && !popoverRef?.contains(document.activeElement))) return

      const opts = visibleOptions()
      if (e.key === 'Tab') {
        closeAndFocus()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeAndFocus()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (opts.length === 0) return
        setActiveIndex(idx => (idx < opts.length - 1 ? idx + 1 : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (opts.length === 0) return
        setActiveIndex(idx => (idx > 0 ? idx - 1 : opts.length - 1))
      } else if (e.key === 'Enter' || (e.key === ' ' && e.target !== searchInputRef)) {
        if (e.target instanceof HTMLElement && e.target.closest('[role="option"]')) return
        e.preventDefault()
        commitOption(opts[activeIndex()])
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
    return open() && opts[idx] ? `${listboxId}-opt-${idx}` : undefined
  }

  return (
    <div ref={rootRef} class={`ui-select ${props.class ?? ''}`}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open()}
        aria-haspopup="listbox"
        aria-controls={open() ? listboxId : undefined}
        aria-activedescendant={activeDescendantId()}
        aria-label={props.ariaLabel || displayLabel()}
        title={selectedOption()?.description || displayLabel()}
        disabled={props.disabled}
        onClick={toggleOpen}
        class={`ui-field w-full min-w-0 flex items-center justify-between ${triggerSizes[props.size ?? 'md']} rounded-control hover:border-glass-border-hover ${
          open() ? 'ring-2 ring-accent/30' : ''
        } disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer`}
      >
        <div class="flex items-center gap-1.5 min-w-0 flex-1 truncate text-left">
          <Show when={selectedOption()?.badge}>
            <span class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-inset text-muted shrink-0 border border-subtle/50">
              {selectedOption()!.badge}
            </span>
          </Show>
          <span class={`truncate ${isSelected() ? 'text-text font-medium' : 'text-faint'}`}>
            {displayLabel()}
          </span>
        </div>
        <div class="flex items-center justify-center shrink-0 text-faint ml-1">
          <IconChevronDown
            class={`${chevronSizes[props.size ?? 'md']} transition-transform duration-200 ${
              open() ? 'rotate-180 text-accent' : ''
            }`}
          />
        </div>
      </button>

      <Show when={open()}>
        <Portal>
          <div
            ref={popoverRef}
            style={popoverStyle()}
            class="rounded-control glass-float p-1.5 flex flex-col gap-1 overflow-hidden animate-fade-in"
          >
            <Show when={props.options.length > 8}>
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
                  return (
                    <button
                      id={`${listboxId}-opt-${idx()}`}
                      type="button"
                      role="option"
                      aria-selected={selected()}
                      disabled={props.disabled}
                      onMouseEnter={() => setActiveIndex(idx())}
                      class={`ui-control border border-transparent w-full flex items-center justify-between gap-2.5 ${optionSizes[props.size ?? 'md']} rounded-lg text-left font-medium cursor-pointer ${
                        selected()
                          ? 'bg-accent/15 text-accent'
                          : highlighted()
                            ? 'bg-hover text-text'
                            : 'text-text hover:bg-hover hover:text-text'
                      }`}
                      onClick={() => commitOption(o)}
                    >
                      <div class="min-w-0 flex-1 flex flex-col py-0.5">
                        <div class="flex items-center gap-1.5 min-w-0">
                          <Show when={o.badge}>
                            <span class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-inset text-muted shrink-0 border border-subtle/40">
                              {o.badge}
                            </span>
                          </Show>
                          <span class="truncate font-medium text-xs">{o.label}</span>
                        </div>
                        <Show when={o.description}>
                          <span class="text-[10px] font-mono text-faint truncate mt-0.5">{o.description}</span>
                        </Show>
                      </div>
                      <Show when={selected()}>
                        <IconCheck class="w-4 h-4 text-accent shrink-0 animate-scale-in" stroke-width="2.5" />
                      </Show>
                    </button>
                  )
                }}
              </For>
              <Show when={displayLimit() < filteredOptions().length}>
                <div class="px-2 py-1.5 text-center text-[10px] text-faint border-t border-subtle/30">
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

export const Toggle: Component<{
  ariaLabel: string
  checked?: boolean
  disabled?: boolean
  size?: 'sm' | 'md'
  onChange?: (v: boolean) => void
}> = props => {
  const isSm = () => props.size === 'sm'
  return (
    <button
      type="button"
      role="switch"
      aria-label={props.ariaLabel}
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
      }`}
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
}

export interface CheckboxProps {
  checked?: boolean
  indeterminate?: boolean
  disabled?: boolean
  onChange?: (checked: boolean) => void
  label?: JSX.Element
  description?: JSX.Element
  class?: string
  children?: JSX.Element
}

export const Checkbox: Component<CheckboxProps> = props => {
  let inputRef: HTMLInputElement | undefined
  createEffect(() => {
    if (inputRef) {
      inputRef.indeterminate = Boolean(props.indeterminate && !props.checked)
    }
  })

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
          type="checkbox"
          class="sr-only peer"
          checked={props.checked ?? false}
          disabled={props.disabled}
          onChange={e => props.onChange?.(e.currentTarget.checked)}
        />
        <div
          class={`w-4 h-4 rounded-[5px] border transition-[background-color,border-color,box-shadow] duration-200 flex items-center justify-center shadow-xs peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 ${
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
            <div class="text-[11px] text-faint mt-0.5">{props.description}</div>
          </Show>
          {props.children}
        </div>
      </Show>
    </label>
  )
}

export interface SegmentedControlOption<T extends string = string> {
  value: T
  label: JSX.Element
  icon?: JSX.Element
  disabled?: boolean
}

export interface SegmentedControlProps<T extends string = string> {
  value: T
  onChange: (value: T) => void
  options: Array<SegmentedControlOption<T>>
  size?: 'sm' | 'md'
  class?: string
}

export function SegmentedControl<T extends string = string>(props: SegmentedControlProps<T>): JSX.Element {
  const size = () => props.size ?? 'sm'
  return (
    <div
      role="tablist"
      class={`inline-flex flex-nowrap shrink-0 max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1 rounded-xl bg-surface-inset border border-subtle select-none ${props.class ?? ''}`}
    >
      <For each={props.options}>
        {opt => {
          const isActive = () => props.value === opt.value
          return (
            <button
              type="button"
              role="tab"
              aria-selected={isActive()}
              disabled={opt.disabled}
              onClick={() => {
                if (!opt.disabled && props.value !== opt.value) {
                  props.onChange(opt.value)
                }
              }}
              class={`ui-control border font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                size() === 'md' ? 'px-4 py-2 text-sm' : 'px-3.5 py-1.5 text-xs'
              } ${
                isActive()
                  ? 'glass-segment text-foreground'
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
  )
}

export interface SliderProps {
  value: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  label?: string
  hint?: string
  valueDisplay?: string | number
  unit?: string
  onChange?: (val: number) => void
  onInput?: (val: number) => void
  class?: string
}

export const Slider: Component<SliderProps> = props => {
  const min = () => props.min ?? 0
  const max = () => props.max ?? 100
  const step = () => props.step ?? 1
  const pct = () => {
    const range = max() - min()
    if (range <= 0) return 0
    return Math.min(100, Math.max(0, ((props.value - min()) / range) * 100))
  }

  let lastNotified: number | undefined

  function commitChange(val: number) {
    if (lastNotified === val) return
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
          <span class="font-mono text-[11px] font-semibold text-foreground px-2 py-0.5 rounded-md bg-hover border border-subtle/50 shadow-2xs">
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
          type="range"
          aria-label={props.label}
          min={min()}
          max={max()}
          step={step()}
          disabled={props.disabled}
          value={props.value}
          onInput={e => {
            const val = Number(e.currentTarget.value)
            props.onInput?.(val)
            commitChange(val)
          }}
          onChange={e => {
            commitChange(Number(e.currentTarget.value))
          }}
          class="relative w-full z-10 appearance-none bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent [&::-moz-range-progress]:bg-transparent focus-visible:ring-2 focus-visible:ring-accent/30 rounded-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
        />
      </div>
      <Show when={props.hint}>
        <p class="text-[11px] text-faint leading-relaxed">{props.hint}</p>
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
  const isCard = () => props.variant === 'card'
  const isHorizontal = () => props.orientation === 'horizontal'

  return (
    <div
      role="radiogroup"
      aria-label={props.ariaLabel}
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
                  <span class="block text-[11px] text-faint mt-0.5">{opt.description}</span>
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
  values: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  suggestions?: Array<{ value: string; label?: string }>
  caseInsensitiveDedup?: boolean
  maxTags?: number
  disabled?: boolean
  ariaLabel?: string
  class?: string
}

export const TagInput: Component<TagInputProps> = props => {
  const { messages } = useUILocale()
  const [draft, setDraft] = createSignal('')

  const normalize = (v: string) => (props.caseInsensitiveDedup === false ? v.trim() : v.trim().toLowerCase())

  const hasTag = (candidate: string) => {
    const key = normalize(candidate)
    return props.values.some(item => normalize(item) === key)
  }

  function addTag(raw: string) {
    if (props.disabled) return
    const trimmed = raw.trim()
    if (!trimmed) return
    if (props.maxTags !== undefined && props.values.length >= props.maxTags) return
    if (hasTag(trimmed)) {
      setDraft('')
      return
    }
    props.onChange([...props.values, trimmed])
    setDraft('')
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
        class={`ui-field rounded-control px-2.5 py-2 flex flex-wrap items-center gap-1.5 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--ring-soft)] ${
          props.disabled ? 'opacity-50 cursor-not-allowed' : ''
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
                  onClick={() => removeTag(idx())}
                  class="text-faint hover:text-danger transition-colors cursor-pointer"
                >
                  <IconClose size={11} />
                </button>
              </Show>
            </span>
          )}
        </For>
        <input
          type="text"
          value={draft()}
          disabled={props.disabled || (props.maxTags !== undefined && props.values.length >= props.maxTags)}
          placeholder={props.placeholder ?? messages().addTagPlaceholder}
          aria-label={props.ariaLabel ?? props.placeholder ?? messages().addTagPlaceholder}
          onInput={e => setDraft(e.currentTarget.value)}
          onKeyDown={e => {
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
