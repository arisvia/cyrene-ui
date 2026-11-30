import { For, type Component, type JSX, Show, createEffect, createSignal, onCleanup } from 'solid-js'
import { InfoTip } from './Overlay'
import type { BadgeTone } from './types'

export interface CardProps {
  class?: string
  hover?: boolean
  onClick?: () => void
  children?: JSX.Element
  ref?: HTMLDivElement | ((el: HTMLDivElement) => void)
}

export const Card: Component<CardProps> = props => (
  <div
    ref={el => {
      if (typeof props.ref === 'function') props.ref(el)
      else if (props.ref) (props as unknown as { ref: HTMLDivElement }).ref = el
    }}
    class={`rounded-card glass-card ${props.hover ? 'hover:bg-card-hover hover:border-glass-border-hover hover:shadow-glass-hover' : ''} transition-[background-color,border-color,box-shadow] duration-200 ${props.class ?? ''}`}
    onClick={props.onClick}
  >
    {props.children}
  </div>
)

export interface PageHeaderProps {
  title: string | JSX.Element
  subtitle?: string | JSX.Element
  badge?: JSX.Element
  actions?: JSX.Element
  children?: JSX.Element
  class?: string
  sticky?: boolean
  stickyTop?: string
}

export const PageHeader: Component<PageHeaderProps> = props => {
  const isSticky = () => props.sticky === true
  const [scrolled, setScrolled] = createSignal(false)

  createEffect(() => {
    if (!isSticky() || typeof window === 'undefined') {
      setScrolled(false)
      return
    }
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    onCleanup(() => window.removeEventListener('scroll', onScroll))
  })

  return (
    <header
      data-scrolled={isSticky() && scrolled() ? 'true' : undefined}
      class={`${isSticky() ? `sticky ${props.stickyTop ?? 'top-3'} z-20 rounded-2xl glass-sticky px-5 py-4` : 'relative'} space-y-3 ${props.class ?? ''}`}
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2.5 flex-wrap">
            <h1 class="text-2xl font-semibold tracking-tight text-foreground wrap-break-word">{props.title}</h1>
            {props.badge}
          </div>
          <Show when={props.subtitle}>
            <p class="text-sm text-muted mt-1 wrap-break-word">{props.subtitle}</p>
          </Show>
        </div>
        <Show when={props.actions}>
          <div class="flex items-center gap-2.5 flex-wrap sm:justify-end">
            {props.actions}
          </div>
        </Show>
      </div>
      <Show when={props.children}>
        <div class="pt-0.5">
          {props.children}
        </div>
      </Show>
    </header>
  )
}

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  label?: JSX.Element
  class?: string
}

export const Divider: Component<DividerProps> = props => {
  const vertical = () => props.orientation === 'vertical'
  return (
    <Show
      when={!vertical()}
      fallback={<div role="separator" aria-orientation="vertical" class={`inline-block w-px self-stretch bg-subtle shrink-0 ${props.class ?? 'h-4'}`} />}
    >
      <Show
        when={props.label}
        fallback={<hr class={`border-0 border-t border-subtle my-0 ${props.class ?? ''}`} />}
      >
        <div role="separator" class={`flex items-center gap-3 ${props.class ?? ''}`}>
          <div class="flex-1 border-t border-subtle" />
          <span class="text-[11px] font-medium text-faint shrink-0">{props.label}</span>
          <div class="flex-1 border-t border-subtle" />
        </div>
      </Show>
    </Show>
  )
}

const STAT_TREND_CLASSES: Record<BadgeTone, string> = {
  green: 'text-success bg-success/12 border-success/25',
  amber: 'text-warning bg-warning/12 border-warning/25',
  red: 'text-danger bg-danger/12 border-danger/25',
  blue: 'text-info bg-info/12 border-info/25',
  purple: 'text-accent bg-accent/12 border-accent/25',
  violet: 'text-accent bg-accent/12 border-accent/25',
  teal: 'text-accent-2 bg-accent-2/12 border-accent-2/25',
  rose: 'text-danger bg-danger/12 border-danger/25',
  orange: 'text-warning bg-warning/12 border-warning/25',
  indigo: 'text-accent bg-accent/12 border-accent/25',
  cyan: 'text-accent-2 bg-accent-2/12 border-accent-2/25',
  pink: 'text-danger bg-danger/12 border-danger/25',
  gray: 'text-muted bg-surface-inset border-subtle',
}

export interface StatCardProps {
  label: string
  value: JSX.Element
  hint?: string
  icon?: JSX.Element
  trend?: { label: string; tone?: BadgeTone }
  loading?: boolean
  class?: string
  onClick?: () => void
}

export const StatCard: Component<StatCardProps> = props => (
  <Card hover={Boolean(props.onClick)} onClick={props.onClick} class={`p-4 ${props.onClick ? 'cursor-pointer' : ''} ${props.class ?? ''}`}>
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 text-xs font-medium text-muted">
          <span class="truncate">{props.label}</span>
          <Show when={props.hint}>
            <span onClick={e => e.stopPropagation()} class="inline-flex items-center">
              <InfoTip text={props.hint!} />
            </span>
          </Show>
        </div>
        <Show
          when={!props.loading}
          fallback={<div class="mt-2 h-7 w-24 animate-pulse rounded-control bg-hover" aria-hidden="true" />}
        >
          <div class="mt-1.5 flex items-baseline gap-2 flex-wrap">
            <div class="text-xl sm:text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {props.value}
            </div>
            <Show when={props.trend}>
              <span class={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${STAT_TREND_CLASSES[props.trend!.tone ?? 'gray']}`}>
                {props.trend!.label}
              </span>
            </Show>
          </div>
        </Show>
      </div>
      <Show when={props.icon}>
        <div class="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center shrink-0">
          {props.icon}
        </div>
      </Show>
    </div>
  </Card>
)

export interface DescriptionItem {
  label: string
  value: JSX.Element
  span?: 1 | 2 | 3
}

export interface DescriptionsProps {
  items: DescriptionItem[]
  columns?: 1 | 2 | 3
  class?: string
}

export const Descriptions: Component<DescriptionsProps> = props => {
  const colsClass = () => {
    if (props.columns === 1) return 'grid-cols-1'
    if (props.columns === 3) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
    return 'grid-cols-1 sm:grid-cols-2'
  }
  const spanClass = (span?: 1 | 2 | 3) => {
    if (props.columns === 1) return ''
    if (props.columns === 3 && span === 3) return 'sm:col-span-2 lg:col-span-3'
    if (span === 2 || span === 3) return 'sm:col-span-2'
    return ''
  }
  return (
    <dl class={`grid ${colsClass()} gap-x-4 gap-y-3 ${props.class ?? ''}`}>
      <For each={props.items}>
        {item => (
          <div class={`min-w-0 rounded-xl border border-subtle/60 bg-surface-inset/50 px-3 py-2.5 ${spanClass(item.span)}`}>
            <dt class="text-[11px] font-medium text-faint truncate">{item.label}</dt>
            <dd class="mt-1 text-xs font-medium text-foreground wrap-break-word">{item.value}</dd>
          </div>
        )}
      </For>
    </dl>
  )
}
