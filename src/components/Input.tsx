import { type Component, type JSX, Show, createSignal } from 'solid-js'
import { isComposingEvent } from '../lib/dom'
import { useUILocale } from '../locale'
import { IconClose, IconEye, IconEyeOff, IconMinus, IconPlus } from '../icons'
import { controlSizes, type ControlSize } from './types'

export interface InputProps {
  id?: string
  name?: string
  value?: string | number
  placeholder?: string
  type?: string
  size?: ControlSize
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  min?: number | string
  max?: number | string
  step?: number | string
  prefix?: JSX.Element
  suffix?: JSX.Element
  clearable?: boolean
  passwordToggle?: boolean
  onInput?: (v: string) => void
  onKeyDown?: (e: KeyboardEvent) => void
  onBlur?: (e: FocusEvent) => void
  onFocus?: (e: FocusEvent) => void
  class?: string
  ariaLabel?: string
}

export const Input: Component<InputProps> = props => {
  const { messages } = useUILocale()
  const [revealed, setRevealed] = createSignal(false)

  const sizes: Record<ControlSize, string> = {
    sm: `${controlSizes.sm} min-h-8 px-2.5`,
    md: `${controlSizes.md} min-h-9 px-3`,
    lg: `${controlSizes.lg} min-h-11 px-4`,
  }

  const effectiveType = () => {
    if (props.type === 'password' && props.passwordToggle && revealed()) return 'text'
    return props.type ?? 'text'
  }

  const hasSlots = () =>
    Boolean(props.prefix || props.suffix || props.clearable || (props.type === 'password' && props.passwordToggle))

  const hasValue = () => props.value !== undefined && props.value !== null && String(props.value).length > 0

  return (
    <Show
      when={hasSlots()}
      fallback={
        <input
          id={props.id}
          name={props.name}
          type={effectiveType()}
          value={props.value ?? ''}
          placeholder={props.placeholder}
          disabled={props.disabled}
          readOnly={props.readOnly}
          aria-invalid={props.invalid || undefined}
          min={props.min}
          max={props.max}
          step={props.step}
          aria-label={props.ariaLabel}
          onInput={e => props.onInput?.(e.currentTarget.value)}
          onKeyDown={props.onKeyDown}
          onBlur={props.onBlur}
          onFocus={props.onFocus}
          class={`w-full min-w-0 ${sizes[props.size ?? 'md']} ui-field rounded-control ${
            props.invalid ? 'border-danger! focus-visible:ring-danger/20' : ''
          } disabled:opacity-50 disabled:cursor-not-allowed ${props.class ?? ''}`}
        />
      }
    >
      <div
        class={`ui-field w-full min-w-0 flex items-center gap-1.5 rounded-control ${
          props.size === 'sm' ? 'h-8 px-2.5 text-xs' : props.size === 'lg' ? 'h-11 px-3.5 text-base' : 'h-9 px-3 text-sm'
        } focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--ring-soft)] ${
          props.invalid ? 'border-danger!' : ''
        } ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''} ${props.class ?? ''}`}
      >
        <Show when={props.prefix}>
          <span class="shrink-0 text-faint flex items-center">{props.prefix}</span>
        </Show>
        <input
          id={props.id}
          name={props.name}
          type={effectiveType()}
          value={props.value ?? ''}
          placeholder={props.placeholder}
          disabled={props.disabled}
          readOnly={props.readOnly}
          aria-invalid={props.invalid || undefined}
          min={props.min}
          max={props.max}
          step={props.step}
          aria-label={props.ariaLabel}
          onInput={e => props.onInput?.(e.currentTarget.value)}
          onKeyDown={props.onKeyDown}
          onBlur={props.onBlur}
          onFocus={props.onFocus}
          class="flex-1 min-w-0 bg-transparent text-text outline-none placeholder:text-faint disabled:cursor-not-allowed"
        />
        <Show when={props.clearable && hasValue() && !props.disabled && !props.readOnly}>
          <button
            type="button"
            aria-label={messages().clear}
            onClick={() => props.onInput?.('')}
            class="shrink-0 p-0.5 rounded text-faint hover:text-foreground hover:bg-hover transition-colors cursor-pointer"
          >
            <IconClose size={13} />
          </button>
        </Show>
        <Show when={props.type === 'password' && props.passwordToggle && !props.disabled}>
          <button
            type="button"
            aria-label={revealed() ? messages().hidePassword : messages().showPassword}
            onClick={() => setRevealed(r => !r)}
            class="shrink-0 p-0.5 rounded text-faint hover:text-foreground hover:bg-hover transition-colors cursor-pointer"
          >
            <Show when={revealed()} fallback={<IconEye size={14} />}>
              <IconEyeOff size={14} />
            </Show>
          </button>
        </Show>
        <Show when={props.suffix}>
          <span class="shrink-0 text-faint flex items-center">{props.suffix}</span>
        </Show>
      </div>
    </Show>
  )
}

export interface TextareaProps {
  id?: string
  name?: string
  value?: string | number
  placeholder?: string
  rows?: number
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  maxLength?: number
  showCount?: boolean
  onInput?: (v: string) => void
  onKeyDown?: (e: KeyboardEvent) => void
  class?: string
  ariaLabel?: string
}

export const Textarea: Component<TextareaProps> = props => {
  const len = () => String(props.value ?? '').length
  return (
    <div class="w-full space-y-1">
      <textarea
        id={props.id}
        name={props.name}
        value={props.value ?? ''}
        placeholder={props.placeholder}
        rows={props.rows}
        disabled={props.disabled}
        readOnly={props.readOnly}
        maxLength={props.maxLength}
        aria-invalid={props.invalid || undefined}
        aria-label={props.ariaLabel}
        onInput={e => props.onInput?.(e.currentTarget.value)}
        onKeyDown={props.onKeyDown}
        class={`w-full px-3 py-2 text-sm ui-field rounded-control ${
          props.invalid ? 'border-danger!' : ''
        } disabled:opacity-50 disabled:cursor-not-allowed ${props.class ?? ''}`}
      />
      <Show when={props.showCount}>
        <div class="flex justify-end text-[11px] font-mono text-faint tabular-nums">
          {props.maxLength ? `${len()} / ${props.maxLength}` : `${len()}`}
        </div>
      </Show>
    </div>
  )
}

export interface FormFieldProps {
  label: string
  for?: string
  hint?: string
  error?: string
  required?: boolean
  class?: string
  children?: JSX.Element
}

export const FormField: Component<FormFieldProps> = props => (
  <div class={`block space-y-1.5 ${props.class ?? ''}`}>
    <label
      for={props.for}
      class="inline-flex items-center gap-1 text-xs font-medium text-muted/90 select-none"
    >
      <span>{props.label}</span>
      <Show when={props.required}>
        <span class="text-danger" aria-hidden="true">*</span>
      </Show>
    </label>
    <div>{props.children}</div>
    <Show when={props.error} fallback={
      <Show when={props.hint}>
        <span class="block text-[11px] text-faint leading-relaxed">{props.hint}</span>
      </Show>
    }>
      <span role="alert" class="block text-[11px] text-danger leading-relaxed">{props.error}</span>
    </Show>
  </div>
)

export interface NumberInputProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  size?: ControlSize
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  ariaLabel?: string
  class?: string
}

export const NumberInput: Component<NumberInputProps> = props => {
  const { messages } = useUILocale()
  const step = () => (props.step && props.step > 0 ? props.step : 1)

  function clamp(n: number): number {
    let v = n
    if (props.min !== undefined && v < props.min) v = props.min
    if (props.max !== undefined && v > props.max) v = props.max
    return v
  }

  function stepBy(delta: number) {
    if (props.disabled) return
    const next = clamp(Number((props.value + delta).toFixed(10)))
    props.onChange(next)
  }

  function commitInputValue(input: HTMLInputElement) {
    const raw = input.value.trim()
    const parsed = raw ? Number(raw) : Number.NaN
    const next = Number.isNaN(parsed) ? clamp(props.value) : clamp(parsed)
    input.value = String(next)
    if (next !== props.value) props.onChange(next)
  }

  const atMin = () => props.min !== undefined && props.value <= props.min
  const atMax = () => props.max !== undefined && props.value >= props.max
  const btnSize = () => (props.size === 'sm' ? 'w-7' : props.size === 'lg' ? 'w-10' : 'w-8')

  return (
    <div
      class={`ui-field inline-flex items-stretch rounded-control overflow-hidden focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--ring-soft)] ${controlSizes[props.size ?? 'md']} ${
        props.invalid ? 'border-danger!' : ''
      } ${
        props.disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${props.class ?? ''}`}
    >
      <button
        type="button"
        aria-label={messages().decrease}
        disabled={props.disabled || atMin()}
        onClick={() => stepBy(-step())}
        class={`${btnSize()} shrink-0 flex items-center justify-center border-r border-control-border text-muted hover:text-foreground hover:bg-hover disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer`}
      >
        <IconMinus size={13} />
      </button>
      <input
        type="number"
        value={props.value}
        min={props.min}
        max={props.max}
        step={step()}
        disabled={props.disabled}
        aria-invalid={props.invalid || undefined}
        placeholder={props.placeholder}
        aria-label={props.ariaLabel}
        onInput={e => {
          const raw = e.currentTarget.value.trim()
          if (!raw) return
          const parsed = Number(raw)
          if (Number.isNaN(parsed)) return
          if ((props.min === undefined || parsed >= props.min) && (props.max === undefined || parsed <= props.max)) {
            props.onChange(parsed)
          }
        }}
        onBlur={e => commitInputValue(e.currentTarget)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !isComposingEvent(e)) commitInputValue(e.currentTarget)
        }}
        class="w-16 flex-1 min-w-0 bg-transparent px-2 text-center font-mono text-text outline-none tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label={messages().increase}
        disabled={props.disabled || atMax()}
        onClick={() => stepBy(step())}
        class={`${btnSize()} shrink-0 flex items-center justify-center border-l border-control-border text-muted hover:text-foreground hover:bg-hover disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer`}
      >
        <IconPlus size={13} />
      </button>
    </div>
  )
}
