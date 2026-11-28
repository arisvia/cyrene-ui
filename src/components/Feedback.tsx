import { type Component, type JSX, For, Show, createSignal } from 'solid-js'
import { useToast, dismissToast, pauseToast, resumeToast } from '../lib/toast'
import { useUILocale } from '../locale'
import { IconAlertCircle, IconAlertTriangle, IconCheck, IconClose, IconInfo } from '../icons'
import { Button } from './Button'
import type { BadgeTone, ControlSize } from './types'

export interface BadgeProps {
  tone?: BadgeTone
  class?: string
  children?: JSX.Element
}

export const Badge: Component<BadgeProps> = props => {
  const tones: Record<BadgeTone, string> = {
    green: 'text-success bg-success/12 border-success/30',
    amber: 'text-warning bg-warning/12 border-warning/30',
    red: 'text-danger bg-danger/12 border-danger/30',
    blue: 'text-info bg-info/12 border-info/30',
    purple: 'text-accent bg-accent/12 border-accent/30',
    violet: 'text-accent bg-accent/12 border-accent/30',
    teal: 'text-accent-2 bg-accent-2/12 border-accent-2/30',
    rose: 'text-danger bg-danger/12 border-danger/30',
    orange: 'text-warning bg-warning/12 border-warning/30',
    indigo: 'text-accent bg-accent/12 border-accent/30',
    cyan: 'text-accent-2 bg-accent-2/12 border-accent-2/30',
    pink: 'text-danger bg-danger/12 border-danger/30',
    gray: 'text-muted bg-surface-inset border-subtle',
  }
  return (
    <span class={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${tones[props.tone ?? 'gray']} ${props.class ?? ''}`}>
      {props.children}
    </span>
  )
}

export interface EmptyProps {
  message?: string
  title?: string
  description?: string
  icon?: JSX.Element
  action?: JSX.Element
  class?: string
  children?: JSX.Element
}

export const Empty: Component<EmptyProps> = props => {
  return (
    <Show
      when={props.icon || props.title || props.description || props.action}
      fallback={
        <div class={`py-12 text-center text-sm text-faint ${props.class ?? ''}`}>
          {props.message}
          {props.children}
        </div>
      }
    >
      <div class={`text-center space-y-4 ${props.class ?? ''}`}>
        <Show when={props.icon}>
          <div class="w-12 h-12 rounded-2xl bg-accent/10 text-accent flex items-center justify-center mx-auto shadow-glass">
            {props.icon}
          </div>
        </Show>
        <div class="space-y-1">
          <Show when={props.title || props.message}>
            <h3 class="text-base font-semibold text-foreground">
              {props.title || props.message}
            </h3>
          </Show>
          <Show when={props.description}>
            <p class="text-xs text-faint max-w-md mx-auto leading-relaxed">
              {props.description}
            </p>
          </Show>
        </div>
        <Show when={props.action}>
          <div class="flex items-center justify-center gap-3 pt-2">
            {props.action}
          </div>
        </Show>
        {props.children}
      </div>
    </Show>
  )
}

export interface SpinnerProps {
  size?: ControlSize
  tone?: 'accent' | 'current'
  class?: string
}

export const Spinner: Component<SpinnerProps> = props => {
  const sizes = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-5 w-5' }
  const toneClass = () => (props.tone === 'current' ? 'border-current/25 border-t-current' : 'border-subtle border-t-accent')
  return (
    <div
      class={`${sizes[props.size ?? 'md']} shrink-0 rounded-full border-2 ${toneClass()} animate-spin ${props.class ?? ''}`}
      aria-hidden="true"
    />
  )
}

export interface StatusDotProps {
  status?: 'active' | 'paused' | 'error' | 'idle'
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'accent' | 'gray'
  size?: 'xs' | 'sm' | 'md'
  class?: string
}

export const StatusDot: Component<StatusDotProps> = props => {
  const isPulsing = () => props.status === 'active' || (!props.status && props.tone !== 'gray')
  const tone = () => {
    if (props.tone) return props.tone
    if (props.status === 'active') return 'accent'
    if (props.status === 'error') return 'red'
    if (props.status === 'paused') return 'gray'
    return 'green'
  }

  const dotColors: Record<string, string> = {
    accent: 'bg-accent',
    green: 'bg-success',
    amber: 'bg-warning',
    red: 'bg-danger',
    blue: 'bg-info',
    gray: 'bg-muted/60',
  }

  const pingColors: Record<string, string> = {
    accent: 'bg-accent/75',
    green: 'bg-success/75',
    amber: 'bg-warning/75',
    red: 'bg-danger/75',
    blue: 'bg-info/75',
    gray: 'bg-muted/40',
  }

  const sizeClasses: Record<string, string> = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
  }

  const sz = () => sizeClasses[props.size ?? 'sm']

  return (
    <span class={`relative inline-flex shrink-0 items-center justify-center self-center ${sz()} ${props.class ?? ''}`}>
      <Show when={isPulsing()}>
        <span class={`absolute inline-flex h-full w-full rounded-full animate-ping opacity-75 ${pingColors[tone()]}`} />
      </Show>
      <span class={`relative inline-flex rounded-full ${sz()} ${dotColors[tone()]}`} />
    </span>
  )
}

export function Toaster() {
  const { toasts } = useToast()
  const { messages } = useUILocale()

  const kindStyles = {
    success: {
      card: 'glass-float',
      iconWrap: 'bg-success/15 text-success',
    },
    error: {
      card: 'glass-float',
      iconWrap: 'bg-danger/15 text-danger',
    },
    warning: {
      card: 'glass-float',
      iconWrap: 'bg-warning/15 text-warning',
    },
    info: {
      card: 'glass-float',
      iconWrap: 'bg-accent/15 text-accent',
    },
  }

  return (
    <div class="fixed top-4 right-4 z-130 w-[calc(100%-2rem)] max-w-sm pointer-events-none flex flex-col gap-2.5" role="status" aria-live="polite">
      <For each={toasts()}>
        {toastItem => {
          const style = () => kindStyles[toastItem.kind] || kindStyles.info
          return (
            <div
              onMouseEnter={() => pauseToast(toastItem.id)}
              onMouseLeave={() => resumeToast(toastItem.id)}
              class={`pointer-events-auto relative w-full p-3 rounded-xl shadow-glass-hover backdrop-blur-lg transition-all duration-200 animate-slide-up flex items-start gap-3 select-none ${style().card}`}
            >
              <div class={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${style().iconWrap}`}>
                <Show when={toastItem.kind === 'success'}>
                  <IconCheck size="sm" class="w-3.5 h-3.5" />
                </Show>
                <Show when={toastItem.kind === 'error'}>
                  <IconAlertCircle size="sm" class="w-3.5 h-3.5" />
                </Show>
                <Show when={toastItem.kind === 'warning'}>
                  <IconAlertTriangle size="sm" class="w-3.5 h-3.5" />
                </Show>
                <Show when={toastItem.kind === 'info'}>
                  <IconInfo size="sm" class="w-3.5 h-3.5" />
                </Show>
              </div>

              <div class="flex-1 min-w-0 pt-0.5">
                <Show when={toastItem.title}>
                  <div class="text-xs font-semibold text-foreground mb-0.5 leading-snug">
                    {toastItem.title}
                  </div>
                </Show>
                <div class="text-xs text-muted leading-relaxed wrap-break-word whitespace-pre-wrap">
                  {toastItem.message}
                </div>
              </div>

              <button
                type="button"
                aria-label={messages().close}
                onClick={() => dismissToast(toastItem.id)}
                class="text-faint hover:text-foreground p-1 rounded-md hover:bg-hover transition-colors shrink-0 -mr-1 -mt-1 cursor-pointer"
              >
                <IconClose size="xs" class="w-3.5 h-3.5" />
              </button>
            </div>
          )
        }}
      </For>
    </div>
  )
}

export interface AlertProps {
  variant?: 'info' | 'success' | 'warning' | 'danger'
  title?: string
  children?: JSX.Element
  closable?: boolean
  onClose?: () => void
  class?: string
}

export const Alert: Component<AlertProps> = props => {
  const { messages } = useUILocale()
  const [closed, setClosed] = createSignal(false)
  const variant = () => props.variant ?? 'info'

  const styles = {
    info: { box: 'bg-info/10 text-foreground shadow-xs', iconWrap: 'text-info' },
    success: { box: 'bg-success/10 text-foreground shadow-xs', iconWrap: 'text-success' },
    warning: { box: 'bg-warning/10 text-foreground shadow-xs', iconWrap: 'text-warning' },
    danger: { box: 'bg-danger/10 text-foreground shadow-xs', iconWrap: 'text-danger' },
  }

  const s = () => styles[variant()] || styles.info

  return (
    <Show when={!closed()}>
      <div
        role="alert"
        class={`relative flex items-start gap-3 p-3.5 rounded-xl backdrop-blur-md text-xs transition-all duration-150 ${s().box} ${props.class ?? ''}`}
      >
        <div class={`shrink-0 mt-0.5 ${s().iconWrap}`}>
          <Show when={variant() === 'success'}>
            <IconCheck size="sm" class="w-4 h-4" />
          </Show>
          <Show when={variant() === 'danger'}>
            <IconAlertCircle size="sm" class="w-4 h-4" />
          </Show>
          <Show when={variant() === 'warning'}>
            <IconAlertTriangle size="sm" class="w-4 h-4" />
          </Show>
          <Show when={variant() === 'info'}>
            <IconInfo size="sm" class="w-4 h-4" />
          </Show>
        </div>

        <div class="flex-1 min-w-0">
          <Show when={props.title}>
            <div class="font-semibold text-foreground mb-0.5 leading-snug">
              {props.title}
            </div>
          </Show>
          <div class="text-muted leading-relaxed wrap-break-word">
            {props.children}
          </div>
        </div>

        <Show when={props.closable}>
          <button
            type="button"
            aria-label={messages().close}
            onClick={() => {
              setClosed(true)
              props.onClose?.()
            }}
            class="text-faint hover:text-foreground p-1 rounded-md hover:bg-hover transition-colors shrink-0 -mr-1 -mt-1 cursor-pointer"
          >
            <IconClose size="xs" class="w-3.5 h-3.5" />
          </button>
        </Show>
      </div>
    </Show>
  )
}

export interface SkeletonProps {
  class?: string
}

export const Skeleton: Component<SkeletonProps> = props => (
  <div class={`animate-pulse rounded-control bg-hover ${props.class ?? 'h-4 w-full'}`} aria-hidden="true" />
)

export interface AsyncStateProps {
  ready: boolean
  error: boolean
  onRetry: () => void
  fallback: JSX.Element
  children?: JSX.Element
}

export const AsyncState: Component<AsyncStateProps> = props => {
  const { messages } = useUILocale()
  return (
    <>
      <Show when={props.error}>
        <Alert variant="danger" class="mb-3">
          <div class="flex items-center justify-between gap-3">
            <span>{messages().loadFailed}</span>
            <Button size="sm" onClick={props.onRetry}>{messages().retry}</Button>
          </div>
        </Alert>
      </Show>
      <Show
        when={props.ready}
        fallback={
          <Show when={!props.error}>
            <div role="status" aria-label={messages().loading} aria-busy="true">{props.fallback}</div>
          </Show>
        }
      >
        {props.children}
      </Show>
    </>
  )
}

export type ProgressTone = 'accent' | 'success' | 'warning' | 'danger' | 'info'

export interface ProgressProps {
  value?: number
  max?: number
  tone?: ProgressTone
  size?: 'sm' | 'md' | 'lg'
  label?: string
  showValue?: boolean
  indeterminate?: boolean
  class?: string
}

const PROGRESS_TONES: Record<ProgressTone, string> = {
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
}

export const Progress: Component<ProgressProps> = props => {
  const max = () => (props.max && props.max > 0 ? props.max : 100)
  const pct = () => Math.min(100, Math.max(0, ((props.value ?? 0) / max()) * 100))
  const heights = { sm: 'h-1.5', md: 'h-2', lg: 'h-3' }

  return (
    <div class={`w-full space-y-1.5 ${props.class ?? ''}`}>
      <Show when={props.label || props.showValue}>
        <div class="flex items-center justify-between text-xs">
          <span class="font-medium text-muted truncate">{props.label ?? ''}</span>
          <Show when={props.showValue && !props.indeterminate}>
            <span class="font-mono text-[11px] text-foreground tabular-nums">{Math.round(pct())}%</span>
          </Show>
        </div>
      </Show>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max()}
        aria-valuenow={props.indeterminate ? undefined : Math.round(props.value ?? 0)}
        aria-label={props.label}
        class={`w-full overflow-hidden rounded-full bg-control-border/70 ${heights[props.size ?? 'md']}`}
      >
        <div
          class={`h-full rounded-full transition-[width] duration-200 ${PROGRESS_TONES[props.tone ?? 'accent']} ${
            props.indeterminate ? 'w-2/5 animate-pulse' : ''
          }`}
          style={props.indeterminate ? undefined : { width: `${pct()}%` }}
        />
      </div>
    </div>
  )
}

export interface CircularProgressProps {
  value: number
  max?: number
  size?: number
  strokeWidth?: number
  tone?: ProgressTone
  showValue?: boolean
  label?: string
  class?: string
}

const CIRCULAR_STROKES: Record<ProgressTone, string> = {
  accent: 'text-accent',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  info: 'text-info',
}

export const CircularProgress: Component<CircularProgressProps> = props => {
  const size = () => props.size ?? 56
  const stroke = () => props.strokeWidth ?? 5
  const max = () => (props.max && props.max > 0 ? props.max : 100)
  const pct = () => Math.min(100, Math.max(0, (props.value / max()) * 100))
  const radius = () => (size() - stroke()) / 2
  const circumference = () => 2 * Math.PI * radius()
  const offset = () => circumference() * (1 - pct() / 100)

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max()}
      aria-valuenow={Math.round(props.value)}
      aria-label={props.label}
      class={`relative inline-flex items-center justify-center shrink-0 ${props.class ?? ''}`}
      style={{ width: `${size()}px`, height: `${size()}px` }}
    >
      <svg width={size()} height={size()} class="-rotate-90">
        <circle
          cx={size() / 2}
          cy={size() / 2}
          r={radius()}
          fill="none"
          stroke="currentColor"
          stroke-width={stroke()}
          class="text-control-border/70"
        />
        <circle
          cx={size() / 2}
          cy={size() / 2}
          r={radius()}
          fill="none"
          stroke="currentColor"
          stroke-width={stroke()}
          stroke-linecap="round"
          stroke-dasharray={`${circumference()}`}
          stroke-dashoffset={`${offset()}`}
          class={`transition-[stroke-dashoffset] duration-200 ${CIRCULAR_STROKES[props.tone ?? 'accent']}`}
        />
      </svg>
      <Show when={props.showValue !== false}>
        <span class="absolute font-mono text-[11px] font-semibold text-foreground tabular-nums">
          {Math.round(pct())}%
        </span>
      </Show>
    </div>
  )
}
