import { type Accessor, type Component, type JSX, type Setter, For, Show, createMemo, createSignal, untrack } from 'solid-js'
import { useUILocale } from '../locale'
import { IconArrowUpDown, IconChevronDown, IconChevronUp } from '../icons'
import { CopyButton } from './Button'
import { Empty, Skeleton } from './Feedback'

export interface TableColumn<T> {
  key: string
  header: JSX.Element
  sortable?: boolean
  align?: 'left' | 'center' | 'right'
  width?: string
  cell: (row: T, index: number) => JSX.Element
}

export interface TableProps<T> {
  columns: Array<TableColumn<T>>
  data: T[]
  keyField?: keyof T | ((row: T, index: number) => string | number)
  loading?: boolean
  skeletonRows?: number
  emptyMessage?: string
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  onSort?: (key: string, nextDir: 'asc' | 'desc') => void
  compact?: boolean
  onRowClick?: (row: T) => void
  class?: string
}

interface KeyedRow<T> {
  key: string | number
  row: Accessor<T>
  setRow: Setter<T>
  index: Accessor<number>
  setIndex: Setter<number>
}

export function Table<T>(props: TableProps<T>): JSX.Element {
  const { messages } = useUILocale()
  const pad = () => (props.compact ? 'px-3 py-2' : 'px-4 py-3')

  const alignClass = (align?: 'left' | 'center' | 'right') => {
    if (align === 'right') return 'text-right'
    if (align === 'center') return 'text-center'
    return 'text-left'
  }

  const keyedEntries = createMemo<KeyedRow<T>[]>(prev => {
    const kf = props.keyField
    if (!kf) return []
    const prevMap = new Map((prev ?? []).map(e => [e.key, e]))
    const nextEntries: KeyedRow<T>[] = []
    const seen = new Set<string | number>()
    props.data.forEach((item, idx) => {
      let key = typeof kf === 'function' ? kf(item, idx) : (item[kf] as string | number)
      if (seen.has(key)) key = `${String(key)}#${idx}`
      seen.add(key)
      const existing = prevMap.get(key)
      if (existing) {
        untrack(() => {
          existing.setRow(() => item)
          existing.setIndex(idx)
        })
        nextEntries.push(existing)
      } else {
        const [row, setRow] = createSignal<T>(item)
        const [index, setIndex] = createSignal<number>(idx)
        nextEntries.push({ key, row, setRow, index, setIndex })
      }
    })
    return nextEntries
  })

  const isInteractiveTarget = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    Boolean(target.closest('button, a[href], input, select, textarea, label, [role="button"], [role="checkbox"], [role="switch"]'))

  const renderRow = (getRow: () => T, getIdx: () => number) => (
    <tr
      tabIndex={props.onRowClick ? 0 : undefined}
      onClick={e => {
        if (!props.onRowClick || isInteractiveTarget(e.target)) return
        props.onRowClick(getRow())
      }}
      onKeyDown={e => {
        if (!props.onRowClick || e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          props.onRowClick(getRow())
        }
      }}
      class={`transition-colors ${
        props.onRowClick
          ? 'hover:bg-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/40'
          : 'hover:bg-hover/50'
      }`}
    >
      <For each={props.columns}>
        {col => (
          <td class={`${pad()} text-foreground ${alignClass(col.align)}`}>
            {col.cell(getRow(), getIdx())}
          </td>
        )}
      </For>
    </tr>
  )

  return (
    <div class={`w-full overflow-x-auto rounded-card glass-card ${props.class ?? ''}`}>
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-subtle bg-surface-inset/60 text-faint">
            <For each={props.columns}>
              {col => {
                const isSorted = () => props.sortBy === col.key
                return (
                  <th
                    scope="col"
                    style={col.width ? { width: col.width } : undefined}
                    class={`${pad()} font-medium whitespace-nowrap ${alignClass(col.align)}`}
                  >
                    <Show
                      when={col.sortable && props.onSort}
                      fallback={col.header}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextDir = isSorted() && props.sortDir === 'asc' ? 'desc' : 'asc'
                          props.onSort?.(col.key, nextDir)
                        }}
                        class="inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                      >
                        <span>{col.header}</span>
                        <Show
                          when={isSorted()}
                          fallback={<IconArrowUpDown size={12} class="opacity-50" />}
                        >
                          <Show when={props.sortDir === 'asc'} fallback={<IconChevronDown size={12} class="text-accent" />}>
                            <IconChevronUp size={12} class="text-accent" />
                          </Show>
                        </Show>
                      </button>
                    </Show>
                  </th>
                )
              }}
            </For>
          </tr>
        </thead>
        <tbody class="divide-y divide-subtle/60">
          <Show
            when={!props.loading}
            fallback={
              <For each={Array.from({ length: props.skeletonRows ?? 4 })}>
                {() => (
                  <tr>
                    <For each={props.columns}>
                      {() => (
                        <td class={pad()}>
                          <Skeleton class="h-4 w-3/4" />
                        </td>
                      )}
                    </For>
                  </tr>
                )}
              </For>
            }
          >
            <Show
              when={props.data.length > 0}
              fallback={
                <tr>
                  <td colSpan={props.columns.length}>
                    <Empty message={props.emptyMessage ?? messages().noData} class="py-8" />
                  </td>
                </tr>
              }
            >
              <Show
                when={props.keyField}
                fallback={
                  <For each={props.data}>
                    {(row, idx) => renderRow(() => row, idx)}
                  </For>
                }
              >
                <For each={keyedEntries()}>
                  {entry => renderRow(entry.row, entry.index)}
                </For>
              </Show>
            </Show>
          </Show>
        </tbody>
      </table>
    </div>
  )
}

export interface CodeBlockProps {
  code: string
  language?: string
  title?: string
  copyable?: boolean
  wrap?: boolean
  maxHeight?: string
  class?: string
}

export const CodeBlock: Component<CodeBlockProps> = props => (
  <div class={`rounded-xl border border-subtle bg-code-bg overflow-hidden ${props.class ?? ''}`}>
    <Show when={props.title || props.language || props.copyable !== false}>
      <div class="flex items-center justify-between gap-2 px-3 py-2 border-b border-subtle/60 bg-surface-inset/50">
        <div class="flex items-center gap-2 min-w-0">
          <Show when={props.title}>
            <span class="text-xs font-medium text-foreground truncate">{props.title}</span>
          </Show>
          <Show when={props.language}>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-inset text-muted border border-subtle/50 uppercase">
              {props.language}
            </span>
          </Show>
        </div>
        <Show when={props.copyable !== false}>
          <CopyButton text={props.code} size="xs" />
        </Show>
      </div>
    </Show>
    <pre
      class={`p-3.5 m-0 font-mono text-xs leading-relaxed text-text overflow-auto ${
        props.wrap ? 'whitespace-pre-wrap wrap-break-word' : 'whitespace-pre'
      }`}
      style={props.maxHeight ? { 'max-height': props.maxHeight } : undefined}
    >
      <code>{props.code}</code>
    </pre>
  </div>
)

export interface AccordionItem {
  id: string
  title: JSX.Element
  subtitle?: JSX.Element
  icon?: JSX.Element
  content: JSX.Element
  disabled?: boolean
}

export interface AccordionProps {
  items: AccordionItem[]
  multiple?: boolean
  defaultOpen?: string[]
  class?: string
}

export const Accordion: Component<AccordionProps> = props => {
  const [openIds, setOpenIds] = createSignal<string[]>(props.defaultOpen ?? [])

  const isOpen = (id: string) => openIds().includes(id)

  function toggle(id: string) {
    setOpenIds(prev => {
      if (prev.includes(id)) return prev.filter(item => item !== id)
      return props.multiple ? [...prev, id] : [id]
    })
  }

  return (
    <div class={`divide-y divide-subtle rounded-card glass-card overflow-hidden ${props.class ?? ''}`}>
      <For each={props.items}>
        {item => {
          const expanded = () => isOpen(item.id)
          return (
            <div>
              <button
                type="button"
                disabled={item.disabled}
                aria-expanded={expanded()}
                onClick={() => !item.disabled && toggle(item.id)}
                class="ui-control w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-hover disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <div class="flex items-center gap-2.5 min-w-0 flex-1">
                  <Show when={item.icon}>
                    <span class="shrink-0 text-accent">{item.icon}</span>
                  </Show>
                  <div class="min-w-0 flex-1">
                    <div class="text-xs sm:text-sm font-medium text-foreground truncate">{item.title}</div>
                    <Show when={item.subtitle}>
                      <div class="text-[11px] text-faint truncate mt-0.5">{item.subtitle}</div>
                    </Show>
                  </div>
                </div>
                <IconChevronDown
                  size={15}
                  class={`shrink-0 text-faint transition-transform duration-200 ${expanded() ? 'rotate-180 text-accent' : ''}`}
                />
              </button>
              <Show when={expanded()}>
                <div class="px-4 pb-3.5 pt-1 text-xs text-muted leading-relaxed animate-fade-in">
                  {item.content}
                </div>
              </Show>
            </div>
          )
        }}
      </For>
    </div>
  )
}
