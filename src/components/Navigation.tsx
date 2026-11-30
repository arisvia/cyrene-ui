import {
  type Component,
  type JSX,
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  on,
  onCleanup,
  onMount,
} from 'solid-js'
import { hasActiveSaveBar, registerActiveSaveBar } from '../lib/overlayStack'
import { useUILocale } from '../locale'
import { IconCheck, IconChevronLeft, IconChevronRight, IconChevronUp } from '../icons'
import { Button, IconButton } from './Button'
import { duration } from '../lib/tokens'

export interface BackToTopProps {
  threshold?: number
  class?: string
}

export const BackToTop: Component<BackToTopProps> = props => {
  const { messages } = useUILocale()
  const [visible, setVisible] = createSignal(false)
  const threshold = () => props.threshold ?? 280

  onMount(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > threshold())
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    onCleanup(() => window.removeEventListener('scroll', handleScroll))
  })

  return (
    <Show when={visible()}>
      <div
        class={`fixed right-6 z-shell animate-fade-in pointer-events-auto transition-[bottom] duration-200 ${
          hasActiveSaveBar() ? 'bottom-22' : 'bottom-6'
        } ${props.class ?? ''}`}
      >
        <IconButton
          size="lg"
          variant="secondary"
          class="rounded-full shadow-lg glass-card hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title={messages().backToTop}
          aria-label={messages().backToTop}
        >
          <IconChevronUp size={16} />
        </IconButton>
      </div>
    </Show>
  )
}

export interface SaveBarProps {
  show: boolean
  loading?: boolean
  message?: string
  saveLabel?: string
  resetLabel?: string
  onSave: () => void | Promise<void>
  onReset?: () => void
  class?: string
}

export const SaveBar: Component<SaveBarProps> = props => {
  const { messages } = useUILocale()

  createEffect(() => {
    if (!props.show) return
    const releaseSaveBar = registerActiveSaveBar()
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!props.loading) {
          props.onSave()
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    onCleanup(() => {
      releaseSaveBar()
      window.removeEventListener('keydown', handleKey)
    })
  })

  return (
    <Show when={props.show}>
      <div class={`fixed bottom-6 inset-x-0 z-savebar flex justify-center pointer-events-none px-4 ${props.class ?? ''}`}>
        <div class="pointer-events-auto flex items-center justify-between sm:justify-start gap-3.5 px-4 py-2.5 rounded-2xl glass-float border border-accent/40 shadow-2xl backdrop-blur-xl animate-slide-up max-w-lg w-full sm:w-auto">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-2 h-2 rounded-full bg-warning animate-pulse shrink-0" />
            <span class="text-xs font-medium text-foreground truncate">
              {props.message ?? messages().unsavedChanges}
            </span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <Show when={props.onReset}>
              <Button
                variant="ghost"
                size="sm"
                onClick={props.onReset}
                disabled={props.loading}
                class="text-xs text-muted hover:text-foreground cursor-pointer"
              >
                {props.resetLabel ?? messages().discard}
              </Button>
            </Show>
            <Button
              variant="primary"
              size="sm"
              loading={props.loading}
              onClick={props.onSave}
              class="gap-1.5 shadow-xs text-xs font-semibold cursor-pointer"
            >
              <IconCheck size={14} />
              <span>{props.saveLabel ?? messages().saveChanges}</span>
              <kbd class="hidden sm:inline-block text-3xs font-mono px-1 py-0.5 rounded bg-current/15 text-on-accent leading-none">
                Ctrl+S
              </kbd>
            </Button>
          </div>
        </div>
      </div>
    </Show>
  )
}

export interface TabTransitionProps<T extends string = string> {
  value: T
  order?: T[]
  class?: string
  views?: Partial<Record<T, () => JSX.Element>>
  children?: (tab: T) => JSX.Element
}

export function TabTransition<T extends string = string>(props: TabTransitionProps<T>) {
  const [current, setCurrent] = createSignal<T>(props.value)
  const [direction, setDirection] = createSignal<'forward' | 'backward'>('forward')
  const [isTransitioning, setIsTransitioning] = createSignal(false)
  const [outgoingSnapshot, setOutgoingSnapshot] = createSignal<{ dir: 'forward' | 'backward'; el: HTMLElement } | null>(null)
  let incomingRef: HTMLDivElement | undefined
  let timer: number | undefined

  createEffect(on(() => props.value, (newVal, oldVal = newVal) => {
    if (newVal === oldVal) return

    if (timer) clearTimeout(timer)
    timer = undefined

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setOutgoingSnapshot(null)
      setIsTransitioning(false)
      setCurrent(() => newVal)
      return
    }

    const clone = incomingRef?.cloneNode(true) as HTMLElement | undefined
    if (clone) {
      clone.classList.remove('animate-tab-slide-in-right', 'animate-tab-slide-in-left')
      clone.removeAttribute('id')
      clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'))
      clone.querySelectorAll('input[type="radio"][name]').forEach(el => el.removeAttribute('name'))
    }

    let dir: 'forward' | 'backward' = 'forward'
    if (props.order && props.order.length > 0) {
      const oldIdx = props.order.indexOf(oldVal)
      const newIdx = props.order.indexOf(newVal)
      dir = newIdx >= oldIdx ? 'forward' : 'backward'
    }
    setDirection(dir)
    setOutgoingSnapshot(clone ? { dir, el: clone } : null)
    setCurrent(() => newVal)
    setIsTransitioning(true)

    timer = window.setTimeout(() => {
      setOutgoingSnapshot(null)
      setIsTransitioning(false)
      timer = undefined
    }, duration.fast)
  }))

  onCleanup(() => {
    if (timer) clearTimeout(timer)
  })

  const renderTab = (tab: T) => {
    if (props.views && props.views[tab]) {
      return props.views[tab]!()
    }
    if (typeof props.children === 'function') {
      return props.children(tab)
    }
    return null
  }

  return (
    <div class={`grid grid-cols-1 ${isTransitioning() ? 'overflow-x-hidden' : ''} ${props.class ?? ''}`}>
      <Show when={outgoingSnapshot()} keyed>
        {snap => (
          <div
            aria-hidden="true"
            inert
            class={`col-start-1 row-start-1 w-full pointer-events-none ${
              snap.dir === 'forward' ? 'animate-tab-slide-out-left' : 'animate-tab-slide-out-right'
            }`}
            ref={el => {
              el.appendChild(snap.el)
            }}
          />
        )}
      </Show>
      <Show when={{ tab: current() }} keyed>
        {item => (
          <div
            ref={incomingRef}
            class={`col-start-1 row-start-1 w-full ${
              isTransitioning()
                ? (direction() === 'forward' ? 'animate-tab-slide-in-right' : 'animate-tab-slide-in-left')
                : ''
            }`}
          >
            {renderTab(item.tab)}
          </div>
        )}
      </Show>
    </div>
  )
}

export interface TabItem<T extends string = string> {
  value: T
  label: JSX.Element
  icon?: JSX.Element
  badge?: JSX.Element
  disabled?: boolean
}

export interface TabsProps<T extends string = string> {
  value: T
  onChange: (value: T) => void
  items: Array<TabItem<T>>
  variant?: 'underline' | 'pill'
  size?: 'sm' | 'md'
  class?: string
}

export function Tabs<T extends string = string>(props: TabsProps<T>): JSX.Element {
  const isPill = () => props.variant === 'pill'
  const isMd = () => props.size === 'md'
  const tabMap = new Map<T, HTMLButtonElement>()
  const [thumb, setThumb] = createSignal<{ left: number; width: number }>({ left: 0, width: 0 })
  let trackRef: HTMLDivElement | undefined
  let disposed = false
  const ro = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => {
      if (!disposed) updateThumb()
    })
    : undefined

  function updateThumb() {
    if (!isPill()) return
    const btn = tabMap.get(props.value)
    if (btn && btn.offsetWidth > 0) {
      const next = { left: btn.offsetLeft, width: btn.offsetWidth }
      setThumb(prev => (prev.left === next.left && prev.width === next.width ? prev : next))
    } else {
      setThumb(prev => (prev.left === 0 && prev.width === 0 ? prev : { left: 0, width: 0 }))
    }
  }

  createEffect(() => {
    props.value
    props.variant
    props.size
    for (const item of props.items) {
      item.value
      item.label
      item.icon
      item.badge
      item.disabled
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

  function selectEnabled(targetPos: 'first' | 'last' | number, currentIdx?: number) {
    const enabled = props.items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter(i => i >= 0)
    if (enabled.length === 0) return
    let nextIdx: number
    if (targetPos === 'first') nextIdx = enabled[0]
    else if (targetPos === 'last') nextIdx = enabled[enabled.length - 1]
    else {
      const pos = enabled.indexOf(currentIdx ?? -1)
      nextIdx = pos < 0 ? enabled[0] : enabled[(pos + targetPos + enabled.length) % enabled.length]
    }
    const nextItem = props.items[nextIdx]
    if (nextItem) {
      props.onChange(nextItem.value)
      const nextBtn = tabMap.get(nextItem.value)
      nextBtn?.focus()
      nextBtn?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
  }

  const tabButton = (item: TabItem<T>, idx: () => number) => {
    let btnEl: HTMLButtonElement | undefined
    onCleanup(() => {
      if (btnEl && tabMap.get(item.value) === btnEl) tabMap.delete(item.value)
      if (btnEl) ro?.unobserve(btnEl)
    })
    const active = () => props.value === item.value
    return (
      <button
        ref={el => {
          btnEl = el
          tabMap.set(item.value, el)
          if (isPill()) ro?.observe(el)
        }}
        type="button"
        role="tab"
        aria-selected={active()}
        disabled={item.disabled}
        onClick={() => !item.disabled && props.onChange(item.value)}
        onKeyDown={e => {
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            selectEnabled(1, idx())
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            selectEnabled(-1, idx())
          } else if (e.key === 'Home') {
            e.preventDefault()
            selectEnabled('first')
          } else if (e.key === 'End') {
            e.preventDefault()
            selectEnabled('last')
          }
        }}
        class={`ui-control inline-flex items-center gap-1.5 whitespace-nowrap font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          isMd() ? 'px-4 py-2 text-sm' : 'px-3 py-1.5 text-xs'
        } ${
          isPill()
            ? `relative z-raised rounded-lg border ${
                active()
                  ? `${thumb().width === 0 ? 'glass-segment' : 'border-transparent'} text-foreground`
                  : 'border-transparent text-muted hover:text-foreground hover:bg-hover'
              }`
            : `border-b-2 -mb-px ${
                active()
                  ? 'border-accent text-accent'
                  : 'border-transparent text-muted hover:text-foreground hover:border-glass-border-hover'
              }`
        }`}
      >
        <Show when={item.icon}>
          <span class="shrink-0">{item.icon}</span>
        </Show>
        <span>{item.label}</span>
        <Show when={item.badge !== undefined}>
          <span class="text-3xs font-mono px-1.5 py-0.5 rounded-full bg-surface-inset text-muted border border-subtle/50">
            {item.badge}
          </span>
        </Show>
      </button>
    )
  }

  return (
    <Show
      when={isPill()}
      fallback={
        <div role="tablist" class={`flex items-center gap-1 border-b border-subtle overflow-x-auto no-scrollbar ${props.class ?? ''}`}>
          <For each={props.items}>{(item, idx) => tabButton(item, idx)}</For>
        </div>
      }
    >
      <div class={`inline-flex max-w-full overflow-x-auto no-scrollbar rounded-xl bg-surface-inset border border-subtle select-none ${props.class ?? ''}`}>
        <div ref={trackRef} role="tablist" class="relative flex flex-nowrap items-center gap-1 p-1 min-w-full w-max">
          <Show when={thumb().width > 0}>
            <span
              aria-hidden="true"
              class="pointer-events-none absolute top-1 bottom-1 rounded-lg glass-segment transition-[left,width] duration-200 ease-(--ease-out-expo)"
              style={{ left: `${thumb().left}px`, width: `${thumb().width}px` }}
            />
          </Show>
          <For each={props.items}>{(item, idx) => tabButton(item, idx)}</For>
        </div>
      </div>
    </Show>
  )
}

export interface PaginationProps {
  page: number
  totalPages?: number
  total?: number
  pageSize?: number
  onChange: (page: number) => void
  disabled?: boolean
  showSummary?: boolean
  compact?: boolean
  class?: string
}

export const Pagination: Component<PaginationProps> = props => {
  const { messages } = useUILocale()
  const totalPages = createMemo(() => {
    if (props.totalPages && props.totalPages > 0) return props.totalPages
    const total = props.total ?? 0
    const pageSize = props.pageSize && props.pageSize > 0 ? props.pageSize : 20
    return Math.max(1, Math.ceil(total / pageSize))
  })
  const displayPage = createMemo(() => Math.min(Math.max(1, props.page), totalPages()))

  const pages = createMemo(() => {
    const tp = totalPages()
    const current = displayPage()
    if (tp <= 7) {
      return Array.from({ length: tp }, (_, i) => i + 1)
    }
    const items: Array<number | 'ellipsis'> = [1]
    const start = Math.max(2, current - 1)
    const end = Math.min(tp - 1, current + 1)
    if (start > 2) items.push('ellipsis')
    for (let p = start; p <= end; p++) items.push(p)
    if (end < tp - 1) items.push('ellipsis')
    items.push(tp)
    return items
  })

  function go(p: number) {
    if (props.disabled) return
    const next = Math.min(Math.max(1, p), totalPages())
    if (next !== props.page) props.onChange(next)
  }

  return (
    <nav
      aria-label="Pagination"
      class={`${props.compact ? 'inline-flex items-center' : 'flex items-center justify-between gap-3 flex-wrap'} ${props.class ?? ''}`}
    >
      <Show when={props.showSummary && !props.compact}>
        <span class="text-xs text-faint font-mono tabular-nums">
          {displayPage()} / {totalPages()}
        </span>
      </Show>
      <div class="inline-flex items-center gap-1">
        <IconButton
          size="sm"
          variant="secondary"
          disabled={props.disabled || displayPage() <= 1}
          onClick={() => go(displayPage() - 1)}
          aria-label={messages().prevPage}
          title={messages().prevPage}
        >
          <IconChevronLeft size={14} />
        </IconButton>
        <Show
          when={!props.compact}
          fallback={
            <span class="px-1.5 text-xs text-faint font-mono tabular-nums select-none">
              {displayPage()} / {totalPages()}
            </span>
          }
        >
          <For each={pages()}>
            {entry => (
              <Show
                when={entry !== 'ellipsis'}
                fallback={<span class="px-1.5 text-xs text-faint select-none">…</span>}
              >
                <button
                  type="button"
                  disabled={props.disabled}
                  aria-current={displayPage() === entry ? 'page' : undefined}
                  onClick={() => go(entry as number)}
                  class={`ui-control min-w-8 h-8 px-2 rounded-control border text-xs font-mono tabular-nums cursor-pointer disabled:opacity-50 ${
                    displayPage() === entry
                      ? 'bg-accent border-transparent text-on-accent font-semibold shadow-accent'
                      : 'bg-control border-control-border text-muted hover:text-foreground hover:bg-hover'
                  }`}
                >
                  {entry}
                </button>
              </Show>
            )}
          </For>
        </Show>
        <IconButton
          size="sm"
          variant="secondary"
          disabled={props.disabled || displayPage() >= totalPages()}
          onClick={() => go(displayPage() + 1)}
          aria-label={messages().nextPage}
          title={messages().nextPage}
        >
          <IconChevronRight size={14} />
        </IconButton>
      </div>
    </nav>
  )
}

export interface BreadcrumbItem {
  label: JSX.Element
  href?: string
  onClick?: () => void
  icon?: JSX.Element
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[]
  separator?: JSX.Element
  class?: string
}

export const Breadcrumb: Component<BreadcrumbProps> = props => (
  <nav aria-label="Breadcrumb" class={`flex items-center flex-wrap gap-1.5 text-xs ${props.class ?? ''}`}>
    <For each={props.items}>
      {(item, idx) => {
        const isLast = () => idx() === props.items.length - 1
        return (
          <>
            <Show when={idx() > 0}>
              <span aria-hidden="true" class="text-faint/70 flex items-center">
                {props.separator ?? <IconChevronRight size={12} />}
              </span>
            </Show>
            <Show
              when={!isLast() && (item.href || item.onClick)}
              fallback={
                <span
                  aria-current={isLast() ? 'page' : undefined}
                  class={`inline-flex items-center gap-1 ${isLast() ? 'font-medium text-foreground' : 'text-muted'}`}
                >
                  <Show when={item.icon}>
                    <span class="shrink-0">{item.icon}</span>
                  </Show>
                  <span>{item.label}</span>
                </span>
              }
            >
              <a
                href={item.href ?? '#'}
                onClick={e => {
                  if (item.onClick) {
                    if (!item.href) e.preventDefault()
                    item.onClick()
                  }
                }}
                class="inline-flex items-center gap-1 text-muted hover:text-accent transition-colors"
              >
                <Show when={item.icon}>
                  <span class="shrink-0">{item.icon}</span>
                </Show>
                <span>{item.label}</span>
              </a>
            </Show>
          </>
        )
      }}
    </For>
  </nav>
)
