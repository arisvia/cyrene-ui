import { type Component, type JSX, For, Show, createSignal, onCleanup, onMount } from 'solid-js'
import { useUILocale } from '../locale'
import { IconChevronLeft, IconChevronRight, IconMenu } from '../icons'
import { IconButton } from './Button'
import { Drawer, Tooltip } from './Overlay'

export type AppShellBreakpoint = 'sm' | 'md' | 'lg' | 'xl'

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
  ambient?: boolean
  backgroundLayer?: JSX.Element
  transparent?: boolean
  class?: string
  contentClass?: string
  children?: JSX.Element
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

export const AppShell: Component<AppShellProps> = props => {
  const { messages } = useUILocale()
  const [collapsed, setCollapsed] = createSignal(Boolean(props.defaultCollapsed))
  const [mobileOpen, setMobileOpen] = createSignal(false)
  const [scrolled, setScrolled] = createSignal(false)
  const bp = () => BREAKPOINT_CLASSES[props.breakpoint ?? 'lg']

  onMount(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    onCleanup(() => window.removeEventListener('scroll', onScroll))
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
                  <span class="shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-surface-inset text-muted border border-subtle/50">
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
                <div class="px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-faint select-none">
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
      class={`relative min-h-screen ${props.transparent ? 'bg-transparent' : 'bg-bg'} text-text flex flex-col ${bp().root} ${props.class ?? ''}`}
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
        class={`${bp().desktopSidebar} flex-col shrink-0 sticky top-0 h-screen app-sidebar z-30 transition-[width] duration-200 ease-(--ease-out-expo) ${
          collapsed() ? 'w-16' : 'w-(--sidebar-w)'
        }`}
      >
        <div
          class={`shrink-0 flex border-b border-subtle/50 ${
            collapsed()
              ? (props.collapsedBrand ? 'flex-col items-center gap-2 px-2 py-3' : 'items-center justify-center px-2 py-4')
              : 'items-center justify-between gap-2 px-3.5 py-4'
          }`}
        >
          <Show when={!collapsed()} fallback={props.collapsedBrand}>
            <div class="min-w-0 flex-1">{props.brand}</div>
          </Show>
          <Show when={props.collapsible !== false}>
            <IconButton
              size="sm"
              aria-label={collapsed() ? messages().expandSidebar : messages().collapseSidebar}
              title={collapsed() ? messages().expandSidebar : messages().collapseSidebar}
              onClick={() => setCollapsed(c => !c)}
            >
              {collapsed() ? <IconChevronRight size={14} /> : <IconChevronLeft size={14} />}
            </IconButton>
          </Show>
        </div>

        {renderNavList(collapsed)}

        <Show when={props.sidebarFooter && !collapsed()}>
          <div class="shrink-0 px-3 py-3 border-t border-subtle/50">{props.sidebarFooter}</div>
        </Show>
      </aside>

      {/* Mobile Header */}
      <header class={`${bp().mobileHeader} sticky top-0 z-30 glass-sticky border-b border-glass-border px-4 py-2.5 flex items-center justify-between gap-3`}>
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
      <main class={`relative z-10 flex-1 min-w-0 ${props.contentClass ?? 'p-4 sm:p-6'}`}>
        <Show when={props.topBar}>
          <div
            class={`${bp().desktopTopBar} items-center justify-end gap-2 mb-4 ${
              props.stickyTopBar ? 'sticky top-3 z-20 rounded-2xl glass-sticky px-4 py-2.5' : ''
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
