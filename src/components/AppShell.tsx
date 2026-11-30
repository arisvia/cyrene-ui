import { type Component, type JSX, For, Show, createEffect, createSignal, onCleanup } from 'solid-js'
import { useUILocale } from '../locale'
import { IconChevronLeft, IconChevronRight, IconMenu } from '../icons'
import { IconButton } from './Button'
import { Drawer, Tooltip } from './Overlay'

export type AppShellBreakpoint = 'sm' | 'md' | 'lg' | 'xl'
export type AppShellScrollMode = 'window' | 'content'

export interface AppShellNavItem {
  id: string
  label: JSX.Element
  icon?: JSX.Element
  href?: string
  badge?: JSX.Element
  active?: boolean
  disabled?: boolean
  group?: string
  onClick?: () => void
}

export interface AppShellNavRenderContext {
  item: AppShellNavItem
  collapsed: boolean
  class: string
  children: JSX.Element
  closeDrawer?: () => void
  onClick: (e: MouseEvent) => void
}

export interface AppShellProps {
  brand?: JSX.Element
  collapsedBrand?: JSX.Element
  nav: AppShellNavItem[]
  renderNavLink?: (ctx: AppShellNavRenderContext) => JSX.Element
  sidebarFooter?: JSX.Element
  topBar?: JSX.Element
  topBarClass?: string
  stickyTopBar?: boolean
  breakpoint?: AppShellBreakpoint
  collapsible?: boolean
  defaultCollapsed?: boolean
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  collapseStorageKey?: string
  scrollMode?: AppShellScrollMode
  /** sessionStorage key persisting the scroll offset across remounts (per tab session). */
  scrollStorageKey?: string
  ambient?: boolean
  backgroundLayer?: JSX.Element
  transparent?: boolean
  class?: string
  contentClass?: string
  children?: JSX.Element
}

function readStoredCollapsed(key: string | undefined): boolean | undefined {
  if (!key || typeof window === 'undefined') return undefined
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === 'true' || raw === '1') return true
    if (raw === 'false' || raw === '0') return false
  } catch {
    // Ignore storage access restrictions
  }
  return undefined
}

function writeStoredCollapsed(key: string | undefined, value: boolean) {
  if (!key || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, String(value))
  } catch {
    // Ignore storage quota or security errors
  }
}

function readStoredScroll(key: string | undefined): number {
  if (!key || typeof window === 'undefined') return 0
  try {
    const raw = window.sessionStorage.getItem(key)
    const value = raw === null ? 0 : Number(raw)
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch {
    // Ignore storage access restrictions
    return 0
  }
}

function writeStoredScroll(key: string | undefined, value: number) {
  if (!key || typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(key, String(Math.round(value)))
  } catch {
    // Ignore storage quota or security errors
  }
}

const BREAKPOINT_CLASSES: Record<
  AppShellBreakpoint,
  { root: string; desktopSidebar: string; mobileHeader: string; desktopTopBar: string }
> = {
  sm: {
    root: 'sm:flex-row',
    desktopSidebar: 'hidden sm:flex',
    mobileHeader: 'sm:hidden',
    desktopTopBar: 'hidden sm:flex',
  },
  md: {
    root: 'md:flex-row',
    desktopSidebar: 'hidden md:flex',
    mobileHeader: 'md:hidden',
    desktopTopBar: 'hidden md:flex',
  },
  lg: {
    root: 'lg:flex-row',
    desktopSidebar: 'hidden lg:flex',
    mobileHeader: 'lg:hidden',
    desktopTopBar: 'hidden lg:flex',
  },
  xl: {
    root: 'xl:flex-row',
    desktopSidebar: 'hidden xl:flex',
    mobileHeader: 'xl:hidden',
    desktopTopBar: 'hidden xl:flex',
  },
}

const BREAKPOINT_MEDIA: Record<AppShellBreakpoint, string> = {
  sm: '(min-width: 40rem)',
  md: '(min-width: 48rem)',
  lg: '(min-width: 64rem)',
  xl: '(min-width: 80rem)',
}

export const AppShell: Component<AppShellProps> = props => {
  const { messages } = useUILocale()
  const [internalCollapsed, setInternalCollapsed] = createSignal(
    readStoredCollapsed(props.collapseStorageKey) ?? Boolean(props.defaultCollapsed),
  )
  const [mobileOpen, setMobileOpen] = createSignal(false)
  const [scrolled, setScrolled] = createSignal(false)
  const bp = () => BREAKPOINT_CLASSES[props.breakpoint ?? 'lg']
  const isCollapsed = () => (props.collapsed !== undefined ? Boolean(props.collapsed) : internalCollapsed())
  const isContentScroll = () => props.scrollMode === 'content'
  let mainRef: HTMLElement | undefined

  function toggleCollapsed() {
    const next = !isCollapsed()
    if (props.collapsed === undefined) setInternalCollapsed(next)
    writeStoredCollapsed(props.collapseStorageKey, next)
    props.onCollapsedChange?.(next)
  }

  createEffect(() => {
    const storageKey = props.scrollStorageKey
    if (isContentScroll()) {
      const el = mainRef
      if (!el) return
      const restore = readStoredScroll(storageKey)
      if (restore > 0) el.scrollTop = restore
      const onScroll = () => {
        setScrolled(el.scrollTop > 8)
        writeStoredScroll(storageKey, el.scrollTop)
      }
      el.addEventListener('scroll', onScroll, { passive: true })
      setScrolled(el.scrollTop > 8)
      onCleanup(() => {
        el.removeEventListener('scroll', onScroll)
        // Flush the latest offset on unmount (SPA navigation) without clobbering it during mount.
        if (el.scrollTop > 0 || readStoredScroll(storageKey) === 0) writeStoredScroll(storageKey, el.scrollTop)
      })
      return
    }
    const restore = readStoredScroll(storageKey)
    if (restore > 0) window.scrollTo(0, restore)
    const onScroll = () => {
      setScrolled(window.scrollY > 8)
      writeStoredScroll(storageKey, window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    setScrolled(window.scrollY > 8)
    onCleanup(() => {
      window.removeEventListener('scroll', onScroll)
      if (window.scrollY > 0 || readStoredScroll(storageKey) === 0) writeStoredScroll(storageKey, window.scrollY)
    })
  })

  // Growing past the breakpoint hides the hamburger; close the drawer so it can't strand the UI.
  createEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mql = window.matchMedia(BREAKPOINT_MEDIA[props.breakpoint ?? 'lg'])
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false)
    }
    if (mql.matches) setMobileOpen(false)
    mql.addEventListener('change', onChange)
    onCleanup(() => mql.removeEventListener('change', onChange))
  })

  const renderNavList = (isCollapsed: () => boolean, closeDrawer?: () => void) => (
    <nav aria-label="Primary navigation" class="flex-1 min-h-0 overflow-y-auto px-2.5 py-2 space-y-1">
      <For each={props.nav}>
        {(item, idx) => {
          const showGroup = () => {
            if (!item.group || isCollapsed()) return false
            const prev = props.nav[idx() - 1]
            return !prev || prev.group !== item.group
          }
          const body = (
            <>
              <Show when={item.icon}>
                <span class="shrink-0 flex items-center justify-center">{item.icon}</span>
              </Show>
              <Show when={!isCollapsed()}>
                <span class="flex-1 min-w-0 truncate">{item.label}</span>
                <Show when={item.badge !== undefined}>
                  <span class="shrink-0 text-3xs font-mono px-1.5 py-0.5 rounded-full bg-surface-inset text-muted border border-subtle/50">
                    {item.badge}
                  </span>
                </Show>
              </Show>
            </>
          )
          const linkClass = () => `nav-link ${item.active ? 'nav-active' : ''} ${
            isCollapsed() ? 'justify-center px-2!' : ''
          } ${item.disabled ? 'opacity-45 pointer-events-none' : ''}`

          const entry = () => {
            if (item.href !== undefined) {
              if (props.renderNavLink) {
                return props.renderNavLink({
                  item,
                  collapsed: isCollapsed(),
                  class: linkClass(),
                  children: body,
                  closeDrawer,
                  onClick: e => {
                    if (item.disabled) {
                      e.preventDefault()
                      return
                    }
                    item.onClick?.()
                    closeDrawer?.()
                  },
                })
              }
              return (
                <a
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  aria-disabled={item.disabled || undefined}
                  onClick={e => {
                    if (item.disabled) {
                      e.preventDefault()
                      return
                    }
                    if (item.onClick) {
                      e.preventDefault()
                      item.onClick()
                    }
                    closeDrawer?.()
                  }}
                  class={linkClass()}
                >
                  {body}
                </a>
              )
            }
            return (
              <button
                type="button"
                disabled={item.disabled}
                aria-current={item.active ? 'page' : undefined}
                onClick={() => {
                  item.onClick?.()
                  closeDrawer?.()
                }}
                class={`w-full text-left cursor-pointer ${linkClass()}`}
              >
                {body}
              </button>
            )
          }

          return (
            <>
              <Show when={showGroup()}>
                <div class="px-3 pt-3 pb-1 text-3xs font-semibold uppercase tracking-wider text-faint select-none">
                  {item.group}
                </div>
              </Show>
              <Show when={isCollapsed()} fallback={entry()}>
                <Tooltip content={item.label} placement="right" class="w-full">
                  {entry()}
                </Tooltip>
              </Show>
            </>
          )
        }}
      </For>
    </nav>
  )

  return (
    <div
      data-scrolled={scrolled() ? 'true' : undefined}
      class={`relative ${isContentScroll() ? 'h-dvh overflow-hidden' : 'min-h-screen'} ${props.transparent ? 'bg-transparent' : 'bg-bg'} text-text flex flex-col ${bp().root} ${props.class ?? ''}`}
    >
      <Show when={props.ambient}>
        <div class="app-ambient" aria-hidden="true" />
      </Show>
      <Show when={props.backgroundLayer}>
        <div class="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
          {props.backgroundLayer}
        </div>
      </Show>

      {/* Desktop Sidebar */}
      <aside
        class={`${bp().desktopSidebar} flex-col shrink-0 ${isContentScroll() ? 'h-full' : 'sticky top-0 h-screen'} app-sidebar z-shell transition-[width] duration-200 ease-(--ease-out-expo) ${
          isCollapsed() ? 'w-16' : 'w-(--sidebar-w)'
        }`}
      >
        <div
          class={`shrink-0 flex border-b border-subtle/50 ${
            isCollapsed()
              ? (props.collapsedBrand ? 'flex-col items-center gap-2 px-2 py-3' : 'items-center justify-center px-2 py-4')
              : 'items-center justify-between gap-2 px-3.5 py-4'
          }`}
        >
          <Show when={!isCollapsed()} fallback={props.collapsedBrand}>
            <div class="min-w-0 flex-1">{props.brand}</div>
          </Show>
          <Show when={props.collapsible !== false}>
            <IconButton
              size="sm"
              aria-label={isCollapsed() ? messages().expandSidebar : messages().collapseSidebar}
              title={isCollapsed() ? messages().expandSidebar : messages().collapseSidebar}
              onClick={toggleCollapsed}
            >
              {isCollapsed() ? <IconChevronRight size={14} /> : <IconChevronLeft size={14} />}
            </IconButton>
          </Show>
        </div>

        {renderNavList(isCollapsed)}

        <Show when={props.sidebarFooter && !isCollapsed()}>
          <div class="shrink-0 px-3 py-3 border-t border-subtle/50">{props.sidebarFooter}</div>
        </Show>
      </aside>

      {/* Mobile Header */}
      <header class={`${bp().mobileHeader} shrink-0 sticky top-0 z-shell glass-sticky border-b border-glass-border px-4 py-2.5 flex items-center justify-between gap-3`}>
        <div class="flex items-center gap-2.5 min-w-0">
          <IconButton
            size="sm"
            variant="secondary"
            aria-label={messages().openMenu}
            onClick={() => setMobileOpen(true)}
          >
            <IconMenu size={16} />
          </IconButton>
          <div class="min-w-0 truncate">{props.brand}</div>
        </div>
        <Show when={props.topBar}>
          <div class="flex items-center gap-2 shrink-0">{props.topBar}</div>
        </Show>
      </header>

      <Drawer
        open={mobileOpen()}
        side="left"
        size="sm"
        onClose={() => setMobileOpen(false)}
        header={props.brand}
        bodyClass="p-0 flex flex-col"
        footer={props.sidebarFooter}
      >
        {renderNavList(() => false, () => setMobileOpen(false))}
      </Drawer>

      {/* Main Content */}
      <main
        ref={mainRef}
        class={`relative z-raised flex-1 min-w-0 ${isContentScroll() ? 'min-h-0 overflow-y-auto' : ''} ${props.contentClass ?? 'p-4 sm:p-6'}`}
      >
        <Show when={props.topBar}>
          <div
            class={`${bp().desktopTopBar} items-center justify-end gap-2 mb-4 ${
              props.stickyTopBar ? 'sticky top-3 z-sticky rounded-2xl glass-sticky px-4 py-2.5' : ''
            } ${props.topBarClass ?? ''}`}
          >
            {props.topBar}
          </div>
        </Show>
        {props.children}
      </main>
    </div>
  )
}
