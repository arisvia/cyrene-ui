import { type Component, type JSX, Show, createSignal, onCleanup, splitProps } from 'solid-js'
import { copyToClipboard } from '../lib/clipboard'
import { useUILocale } from '../locale'
import { IconCheck, IconClipboard } from '../icons'
import { controlSizes, type ControlSize } from './types'
import { Spinner } from './Feedback'
import { COPY_RESET_MS } from '../lib/tokens'

const buttonBase =
  'ui-control inline-flex items-center justify-center border font-medium leading-none [&>svg]:block [&>svg]:shrink-0 select-none whitespace-nowrap shrink-0 disabled:opacity-50 disabled:pointer-events-none cursor-pointer rounded-control'

const buttonVariants = {
  primary: 'bg-accent border-transparent text-on-accent hover:bg-accent-hover shadow-accent',
  secondary: 'bg-control border-control-border text-text hover:bg-hover hover:border-glass-border-hover',
  ghost: 'border-transparent text-muted hover:text-foreground hover:bg-hover',
  danger: 'bg-danger/10 border-danger/20 text-danger hover:bg-danger/20',
}

export interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'secondary'
  size?: ControlSize
  disabled?: boolean
  loading?: boolean
  onClick?: (e: MouseEvent) => void
  type?: 'button' | 'submit' | 'reset'
  title?: string
  children?: JSX.Element
  class?: string
  ref?: HTMLButtonElement | ((el: HTMLButtonElement) => void)
}

export const Button: Component<ButtonProps> = props => {
  const [local, others] = splitProps(props, ['variant', 'size', 'disabled', 'loading', 'children', 'class', 'ref', 'type'])
  const sizes: Record<ControlSize, string> = {
    sm: `${controlSizes.sm} px-3 min-w-fit gap-1.5`,
    md: `${controlSizes.md} px-4 min-w-fit gap-2`,
    lg: `${controlSizes.lg} px-5 min-w-fit gap-2.5`,
  }
  return (
    <button
      ref={local.ref}
      type={local.type ?? 'button'}
      class={`${buttonBase} ${sizes[local.size ?? 'md']} ${buttonVariants[local.variant ?? 'secondary']} ${local.class ?? ''}`}
      disabled={local.disabled || local.loading}
      aria-busy={local.loading || undefined}
      {...others}
    >
      <Show when={local.loading}>
        <Spinner size={local.size} tone="current" />
      </Show>
      {local.children}
    </button>
  )
}

export interface IconButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'secondary'
  size?: 'xs' | ControlSize
  disabled?: boolean
  loading?: boolean
  onClick?: (e: MouseEvent) => void
  type?: 'button' | 'submit' | 'reset'
  title?: string
  children?: JSX.Element
  class?: string
  ref?: HTMLButtonElement | ((el: HTMLButtonElement) => void)
}

export const IconButton: Component<IconButtonProps> = props => {
  const [local, others] = splitProps(props, ['variant', 'size', 'disabled', 'loading', 'children', 'class', 'ref', 'type'])
  const iconSizes: Record<'xs' | ControlSize, string> = {
    xs: 'w-6 h-6 text-xs',
    sm: `w-8 ${controlSizes.sm}`,
    md: `w-9 ${controlSizes.md}`,
    lg: `w-11 ${controlSizes.lg}`,
  }
  return (
    <button
      ref={local.ref}
      type={local.type ?? 'button'}
      class={`${buttonBase} ${iconSizes[local.size ?? 'md']} ${buttonVariants[local.variant ?? 'ghost']} ${local.class ?? ''}`}
      disabled={local.disabled || local.loading}
      aria-busy={local.loading || undefined}
      {...others}
    >
      <Show when={local.loading} fallback={local.children}>
        <Spinner size={local.size === 'xs' || local.size === 'sm' ? 'sm' : 'md'} tone="current" />
      </Show>
    </button>
  )
}

export interface CopyButtonProps {
  text: string
  label?: string
  copiedLabel?: string
  size?: 'xs' | 'sm' | 'md'
  variant?: 'ghost' | 'secondary' | 'primary'
  disabled?: boolean
  resetAfterMs?: number
  onCopied?: (ok: boolean) => void
  class?: string
  title?: string
  ariaLabel?: string
}

export const CopyButton: Component<CopyButtonProps> = props => {
  const { messages } = useUILocale()
  const [copied, setCopied] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false

  onCleanup(() => {
    disposed = true
    if (timer) clearTimeout(timer)
  })

  async function handleCopy(e: MouseEvent) {
    e.stopPropagation()
    if (props.disabled) return
    const ok = await copyToClipboard(props.text)
    if (disposed) return
    props.onCopied?.(ok)
    if (!ok) return
    setCopied(true)
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      if (!disposed) setCopied(false)
    }, props.resetAfterMs ?? COPY_RESET_MS)
  }

  const labelText = () => (copied() ? (props.copiedLabel ?? messages().copied) : (props.label ?? messages().copy))
  const iconTitle = () => (copied() ? (props.copiedLabel ?? messages().copied) : (props.title ?? props.ariaLabel ?? labelText()))
  const iconAriaLabel = () => props.ariaLabel ?? (copied() ? labelText() : (props.title ?? labelText()))

  return (
    <Show
      when={props.label || props.copiedLabel}
      fallback={
        <IconButton
          size={props.size ?? 'sm'}
          variant={props.variant ?? 'ghost'}
          disabled={props.disabled}
          onClick={handleCopy}
          title={iconTitle()}
          aria-label={iconAriaLabel()}
          class={props.class}
        >
          <Show when={copied()} fallback={<IconClipboard size={props.size === 'xs' ? 12 : 14} />}>
            <IconCheck size={props.size === 'xs' ? 12 : 14} class="text-success animate-scale-in" />
          </Show>
        </IconButton>
      }
    >
      <Button
        size={props.size === 'xs' ? 'sm' : (props.size ?? 'sm')}
        variant={props.variant ?? 'secondary'}
        disabled={props.disabled}
        onClick={handleCopy}
        title={props.title}
        aria-label={props.ariaLabel ?? labelText()}
        class={props.class}
      >
        <Show when={copied()} fallback={<IconClipboard size={13} />}>
          <IconCheck size={13} class="text-success animate-scale-in" />
        </Show>
        <span>{labelText()}</span>
      </Button>
    </Show>
  )
}

export const Kbd: Component<{ children?: JSX.Element; class?: string }> = props => (
  <kbd
    class={`inline-flex items-center justify-center px-1.5 py-0.5 min-w-5 rounded-md border border-subtle bg-surface-inset font-mono text-3xs font-medium text-muted leading-none shadow-2xs select-none ${props.class ?? ''}`}
  >
    {props.children}
  </kbd>
)
