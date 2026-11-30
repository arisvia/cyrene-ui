import { type Component, Show, createSignal } from 'solid-js'
import { formatBytes } from '../lib/format'
import { useUILocale } from '../locale'
import { IconClose, IconFile, IconImage, IconUpload } from '../icons'
import { Button, IconButton } from './Button'

/** Mirrors the native input `accept` semantics for the drag-and-drop path. */
function fileMatchesAccept(file: File, accept?: string): boolean {
  if (!accept) return true
  const tokens = accept.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
  if (tokens.length === 0) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return tokens.some(token => {
    if (token === '*/*') return true
    if (token.startsWith('.')) return name.endsWith(token)
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1))
    return type === token
  })
}

export interface FileUploadProps {
  accept?: string
  value?: File | null
  onChange?: (file: File | null) => void
  label?: string
  hint?: string
  placeholder?: string
  disabled?: boolean
  compact?: boolean
  class?: string
}

export const FileUpload: Component<FileUploadProps> = props => {
  let fileInputRef: HTMLInputElement | undefined
  const [dragOver, setDragOver] = createSignal(false)
  const { messages } = useUILocale()

  function handleFile(f?: File) {
    if (props.disabled || !f) return
    if (!fileMatchesAccept(f, props.accept)) return
    props.onChange?.(f)
  }

  function openPicker() {
    if (!props.disabled) fileInputRef?.click()
  }

  return (
    <div class={`w-full ${props.class ?? ''}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept={props.accept}
        disabled={props.disabled}
        class="hidden"
        onChange={e => {
          const f = e.currentTarget.files?.[0]
          handleFile(f)
          e.currentTarget.value = ''
        }}
      />
      <Show
        when={!props.compact}
        fallback={
          <Button
            disabled={props.disabled}
            onClick={openPicker}
            class="w-full min-w-0 group"
          >
            <IconImage size={15} class="text-muted group-hover:text-foreground transition-colors shrink-0" />
            <span class="truncate font-medium">
              {props.value ? props.value.name : (props.placeholder ?? messages().chooseFile)}
            </span>
          </Button>
        }
      >
        <Show
          when={props.value}
          fallback={
            <div
              role="button"
              tabIndex={props.disabled ? -1 : 0}
              aria-disabled={props.disabled ?? false}
              aria-label={props.label ?? props.placeholder ?? messages().chooseFile}
              onClick={openPicker}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  openPicker()
                }
              }}
              onDragOver={e => {
                e.preventDefault()
                if (!props.disabled) setDragOver(true)
              }}
              onDragLeave={e => {
                if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return
                setDragOver(false)
              }}
              onDrop={e => {
                e.preventDefault()
                setDragOver(false)
                const f = e.dataTransfer?.files?.[0]
                handleFile(f)
              }}
              class={`ui-control rounded-2xl border-2 border-dashed p-5 text-center ${
                props.disabled
                  ? 'opacity-50 cursor-not-allowed border-control-border bg-surface-inset'
                  : dragOver()
                    ? 'cursor-pointer border-accent bg-accent/10'
                    : 'cursor-pointer border-control-border hover:border-glass-border-hover bg-surface-inset hover:bg-hover'
              }`}
            >
              <div class="flex flex-col items-center gap-2">
                <div class="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                  <IconUpload size={20} />
                </div>
                <div class="text-xs font-semibold text-foreground">
                  {props.placeholder ?? messages().dragOrClickFile}
                </div>
                <div class="text-[11px] text-faint">
                  {props.hint ?? (props.accept ? `${messages().supportedFormats}: ${props.accept}` : '')}
                </div>
              </div>
            </div>
          }
        >
          <div class="flex items-center justify-between p-3.5 rounded-2xl bg-card/60 border border-accent/30 shadow-2xs">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent shrink-0">
                <IconFile size={18} />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-semibold text-foreground truncate">{props.value!.name}</div>
                <div class="text-[11px] text-faint font-mono mt-0.5">{formatBytes(props.value!.size)}</div>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="ghost"
                disabled={props.disabled}
                onClick={openPicker}
              >
                {messages().change}
              </Button>
              <IconButton
                size="sm"
                variant="danger"
                disabled={props.disabled}
                onClick={() => {
                  if (props.disabled) return
                  if (fileInputRef) fileInputRef.value = ''
                  props.onChange?.(null)
                }}
                title={messages().clear}
                aria-label={messages().clear}
              >
                <IconClose size={14} />
              </IconButton>
            </div>
          </div>
        </Show>
      </Show>
    </div>
  )
}
