import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import {
  AppShell,
  Button,
  CommandPalette,
  ContextMenu,
  Drawer,
  Dropdown,
  InfoTip,
  Modal,
  MultiSelect,
  Popover,
  Tooltip,
  applyStoredTheme,
  generateThemeInitScript,
} from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
  document.documentElement.className = ''
  document.documentElement.style.cssText = ''
  delete document.documentElement.dataset.themeColor
})

describe('Tooltip Portal & Dropdown upward flip', () => {
  it('mounts Tooltip inside document.body Portal when hovered', () => {
    const { container, getByRole } = render(() => (
      <div class="overflow-hidden">
        <Tooltip content="Portal tip">
          <button type="button">Hover me</button>
        </Tooltip>
      </div>
    ))
    fireEvent.mouseEnter(getByRole('button', { name: 'Hover me' }).parentElement!)
    const tip = within(document.body).getByRole('tooltip')
    expect(tip.textContent).toContain('Portal tip')
    expect(container.contains(tip)).toBe(false)
  })

  it('clamps multi-line Tooltip inside viewport edges, flips dynamically by measured height, wires aria-describedby, and handles Escape & touch/click', async () => {
    vi.stubGlobal('innerWidth', 320)
    vi.stubGlobal('innerHeight', 400)

    const protoSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute('role') === 'tooltip') {
        return new DOMRect(0, 0, 240, 80)
      }
      if (this.dataset.anchor === 'left-top') {
        return new DOMRect(10, 60, 24, 24)
      }
      if (this.dataset.anchor === 'right-bottom') {
        return new DOMRect(290, 340, 20, 20)
      }
      return new DOMRect(0, 0, 0, 0)
    })

    const modalClose = vi.fn()
    render(() => (
      <Modal open onClose={modalClose} title="Tip Host">
        <Tooltip content="Very wide multi-line tooltip content">
          <button type="button" aria-describedby="existing-hint">LeftTop</button>
        </Tooltip>
        <InfoTip text="Info details" />
      </Modal>
    ))

    const body = within(document.body)
    const leftBtn = body.getByRole('button', { name: 'LeftTop' })
    const leftAnchor = leftBtn.parentElement!
    leftAnchor.dataset.anchor = 'left-top'

    fireEvent.mouseEnter(leftAnchor)
    await Promise.resolve()
    const tip = body.getByRole('tooltip')
    // Top space (60 - 8 - 8 = 44) < measured tip height (80), so flips below anchor (60 + 24 + 8 = 92)
    expect(tip.style.top).toBe('92px')
    // Clamped to viewport left margin instead of overflowing negatively
    expect(tip.style.left).toBe('8px')
    // aria-describedby preserves existing token and links tooltip id
    expect(leftBtn.getAttribute('aria-describedby')).toBe(`existing-hint ${tip.id}`)

    // Escape closes tooltip without closing enclosing Modal
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(body.queryByRole('tooltip')).toBeNull()
    expect(leftBtn.getAttribute('aria-describedby')).toBe('existing-hint')
    expect(modalClose).not.toHaveBeenCalled()

    // Touch tap ignores synthetic mouseEnter and toggles tooltip open/closed
    fireEvent.touchStart(leftAnchor)
    fireEvent.mouseEnter(leftAnchor)
    expect(body.queryByRole('tooltip')).toBeNull()
    fireEvent.click(leftAnchor)
    expect(body.getByRole('tooltip')).toBeTruthy()
    fireEvent.click(leftAnchor)
    expect(body.queryByRole('tooltip')).toBeNull()

    // InfoTip supports click toggle and right-edge clamping
    const infoBtn = body.getByRole('button', { name: 'Info details' })
    infoBtn.parentElement!.dataset.anchor = 'right-bottom'
    fireEvent.click(infoBtn)
    await Promise.resolve()
    const infoTipEl = body.getByRole('tooltip')
    // 320 - 8 - 240 = 72px max left so right edge stays within viewport
    expect(infoTipEl.style.left).toBe('72px')
    expect(infoBtn.getAttribute('aria-describedby')).toBe(infoTipEl.id)
    fireEvent.pointerDown(document.body)
    expect(body.queryByRole('tooltip')).toBeNull()

    protoSpy.mockRestore()
  })

  it('flips Dropdown upward when trigger sits near viewport bottom', () => {
    vi.stubGlobal('innerHeight', 400)
    render(() => (
      <Dropdown
        trigger={<Button>Drop</Button>}
        items={[{ label: 'Action 1', onSelect: () => {} }]}
      />
    ))
    const body = within(document.body)
    const btn = body.getByRole('button', { name: 'Drop' })
    vi.spyOn(btn.parentElement!, 'getBoundingClientRect').mockReturnValue(new DOMRect(40, 350, 100, 36))
    fireEvent.click(btn)
    const menu = body.getByRole('menu')
    expect(menu.style.bottom).not.toBe('')
    expect(menu.style.top).toBe('')
  })

  it('clamps Dropdown, string-width Popover, and ContextMenu using measured panel width', () => {
    vi.stubGlobal('innerWidth', 400)
    vi.stubGlobal('innerHeight', 500)

    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute('role') === 'menu') return new DOMRect(0, 0, 280, 120)
      if (this.getAttribute('role') === 'dialog') return new DOMRect(0, 0, 352, 160)
      if (this.dataset.dropAnchor) return new DOMRect(350, 40, 40, 32)
      return new DOMRect(0, 0, 0, 0)
    })

    const { getByText } = render(() => (
      <>
        <Dropdown
          trigger={<Button>WideDrop</Button>}
          items={[{ label: 'Very Long Menu Action Name', onSelect: () => {} }]}
        />
        <Popover
          width="22rem"
          trigger={<Button>WidePop</Button>}
          content={<div>Wide content</div>}
        />
        <ContextMenu items={[{ label: 'Wide Context Action', onSelect: () => {} }]}>
          <div>Ctx Target</div>
        </ContextMenu>
      </>
    ))

    const body = within(document.body)
    const dropBtn = body.getByRole('button', { name: 'WideDrop' })
    dropBtn.parentElement!.dataset.dropAnchor = '1'
    fireEvent.click(dropBtn)
    expect(body.getByRole('menu').style.left).toBe('112px')
    fireEvent.keyDown(window, { key: 'Escape' })

    const popBtn = body.getByRole('button', { name: 'WidePop' })
    popBtn.parentElement!.dataset.dropAnchor = '1'
    fireEvent.click(popBtn)
    expect(body.getByRole('dialog', { name: 'Popover' }).style.left).toBe('40px')
    fireEvent.keyDown(window, { key: 'Escape' })

    fireEvent.contextMenu(getByText('Ctx Target'), { clientX: 360, clientY: 60 })
    expect(body.getByRole('menu').style.left).toBe('112px')

    spy.mockRestore()
  })
})

describe('Popover & ContextMenu', () => {
  it('opens Popover and closes via render-prop close or Escape', () => {
    render(() => (
      <Popover
        trigger={<Button>Filters</Button>}
        content={close => (
          <div>
            <span>Filter Body</span>
            <button type="button" onClick={close}>Apply</button>
          </div>
        )}
      />
    ))
    const body = within(document.body)
    fireEvent.click(body.getByRole('button', { name: 'Filters' }))
    expect(body.getByRole('dialog', { name: 'Popover' }).textContent).toContain('Filter Body')
    fireEvent.click(body.getByRole('button', { name: 'Apply' }))
    expect(body.queryByRole('dialog', { name: 'Popover' })).toBeNull()

    fireEvent.click(body.getByRole('button', { name: 'Filters' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(body.queryByRole('dialog', { name: 'Popover' })).toBeNull()
  })

  it('opens ContextMenu on right-click and invokes item handler', () => {
    const onDelete = vi.fn()
    const { getByText } = render(() => (
      <ContextMenu items={[{ label: 'Delete Item', danger: true, onSelect: onDelete }]}>
        <div>Target Card</div>
      </ContextMenu>
    ))
    fireEvent.contextMenu(getByText('Target Card'), { clientX: 80, clientY: 90 })
    const body = within(document.body)
    const menu = body.getByRole('menu')
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Delete Item' }))
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(body.queryByRole('menu')).toBeNull()
  })
})

describe('MultiSelect', () => {
  const opts = [
    { group: 'OAuth', value: 'qoder-cn', label: 'Qoder CN' },
    { group: 'OAuth', value: 'codebuddy-cn', label: 'CodeBuddy CN' },
    { group: 'API', value: 'deepseek', label: 'DeepSeek' },
  ]

  it('toggles multiple values, filters via search, removes chip and clears all', async () => {
    const [vals, setVals] = createSignal<string[]>(['qoder-cn'])
    render(() => (
      <MultiSelect values={vals()} onChange={setVals} options={opts} searchable placeholder="Select relays" />
    ))
    const body = within(document.body)
    const trigger = body.getByRole('combobox')
    fireEvent.click(trigger)
    await Promise.resolve()

    fireEvent.click(body.getByRole('option', { name: 'DeepSeek' }))
    expect(vals()).toEqual(['qoder-cn', 'deepseek'])

    fireEvent.input(body.getByRole('textbox'), { target: { value: 'CodeBuddy' } })
    expect(body.getAllByRole('option')).toHaveLength(1)

    fireEvent.click(body.getByRole('button', { name: '清空全部' }))
    expect(vals()).toEqual([])
  })

  it('avoids nested interactive elements inside MultiSelect combobox and clears search on close', async () => {
    const [vals, setVals] = createSignal<string[]>(['qoder-cn', 'deepseek'])
    render(() => (
      <MultiSelect values={vals()} onChange={setVals} options={opts} searchable placeholder="Select relays" />
    ))
    const body = within(document.body)
    const combo = body.getByRole('combobox')
    expect(combo.querySelector('button, [role="button"]')).toBeNull()

    fireEvent.click(body.getByRole('button', { name: '清除 Qoder CN' }))
    expect(vals()).toEqual(['deepseek'])
    expect(body.queryByRole('listbox')).toBeNull()

    fireEvent.click(combo)
    await Promise.resolve()
    const search = body.getByRole('textbox') as HTMLInputElement
    fireEvent.input(search, { target: { value: 'Code' } })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(body.queryByRole('listbox')).toBeNull()

    fireEvent.click(combo)
    await Promise.resolve()
    expect((body.getByRole('textbox') as HTMLInputElement).value).toBe('')
  })
})

describe('CommandPalette & AppShell & Theme Init', () => {
  it('filters commands, executes on Enter, and toggles with Ctrl+K', async () => {
    const onSettings = vi.fn()
    const [open, setOpen] = createSignal(false)
    render(() => (
      <CommandPalette
        open={open()}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        enableShortcut
        items={[
          { id: 'home', label: 'Go Home', group: 'Nav', onSelect: () => {} },
          { id: 'cfg', label: 'Open Settings', group: 'Nav', onSelect: onSettings },
        ]}
      />
    ))
    const body = within(document.body)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(body.getByRole('dialog')).toBeTruthy()

    const search = body.getByRole('textbox')
    fireEvent.input(search, { target: { value: 'Settings' } })
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onSettings).toHaveBeenCalledTimes(1)
    expect(body.queryByRole('dialog')).toBeNull()
  })

  it('handles AppShell nav click, sidebar collapse, and mobile drawer', () => {
    const onNav = vi.fn()
    const { getByRole, getAllByText } = render(() => (
      <AppShell
        brand={<span>Cyrene</span>}
        nav={[
          { id: 'overview', label: 'Overview', active: true, onClick: onNav },
          { id: 'logs', label: 'Logs', onClick: onNav },
        ]}
      >
        <div>Workspace Content</div>
      </AppShell>
    ))
    expect(getAllByText('Workspace Content').length).toBeGreaterThan(0)
    fireEvent.click(getByRole('button', { name: 'Logs' }))
    expect(onNav).toHaveBeenCalledTimes(1)

    const collapseBtn = getByRole('button', { name: '收起侧边栏' })
    fireEvent.click(collapseBtn)
    expect(getByRole('button', { name: '展开侧边栏' })).toBeTruthy()
  })

  it('supports AppShell custom backgroundLayer, transparent shell, breakpoint, stickyTopBar, and renderNavLink', () => {
    const onRouterClick = vi.fn()
    const onDisabledClick = vi.fn()
    const { container, getAllByRole, getByText } = render(() => (
      <AppShell
        transparent
        breakpoint="md"
        stickyTopBar
        backgroundLayer={<div data-testid="wallpaper">BG</div>}
        topBar={<span>Top Actions</span>}
        renderNavLink={({ item, class: cls, children, onClick }) => (
          <a
            data-router-link={item.id}
            href={item.href}
            class={`${cls} ${item.active ? 'router-active' : ''}`}
            onClick={e => {
              e.preventDefault()
              onRouterClick(item.id)
              onClick(e)
            }}
          >
            {children}
          </a>
        )}
        nav={[
          { id: 'home', label: 'Home', href: '/', active: true },
          { id: 'locked', label: 'Locked', href: '/locked', disabled: true, onClick: onDisabledClick },
        ]}
      >
        <div>Body</div>
      </AppShell>
    ))

    const root = container.firstElementChild as HTMLElement
    expect(root.classList.contains('bg-transparent')).toBe(true)
    expect(root.classList.contains('bg-bg')).toBe(false)
    expect(root.classList.contains('md:flex-row')).toBe(true)
    expect(root.classList.contains('lg:flex-row')).toBe(false)
    expect(getByText('BG').parentElement?.classList.contains('z-0')).toBe(true)

    const aside = container.querySelector('aside')!
    expect(aside.classList.contains('md:flex')).toBe(true)
    expect(aside.classList.contains('lg:flex')).toBe(false)

    const stickyTopBar = container.querySelector('main > div')!
    expect(stickyTopBar.classList.contains('sticky')).toBe(true)
    expect(stickyTopBar.classList.contains('glass-sticky')).toBe(true)
    expect(stickyTopBar.classList.contains('md:flex')).toBe(true)

    const homeLinks = getAllByRole('link', { name: 'Home' })
    expect(homeLinks[0].getAttribute('data-router-link')).toBe('home')
    fireEvent.click(homeLinks[0])
    expect(onRouterClick).toHaveBeenCalledWith('home')

    const lockedLink = container.querySelector('a[data-router-link="locked"]')!
    fireEvent.click(lockedLink)
    expect(onDisabledClick).not.toHaveBeenCalled()
  })

  it('generates and applies stored theme script for custom prefix including zero surfaceAlpha', () => {
    const mockStorage: Record<string, string> = {
      'subrefine-theme': 'light',
      'subrefine-theme-color': 'violet',
      subrefine_wallpaper_config: JSON.stringify({ enabled: true, surfaceAlpha: 0, glassBlur: 12 }),
    }
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mockStorage[k] ?? null,
    })
    applyStoredTheme({ storagePrefix: 'subrefine' })
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.dataset.themeColor).toBe('violet')
    expect(document.documentElement.style.getPropertyValue('--app-surface-alpha')).toBe('0')

    document.documentElement.className = ''
    document.documentElement.style.cssText = ''
    delete document.documentElement.dataset.themeColor

    const script = generateThemeInitScript({ storagePrefix: 'subrefine' })
    expect(script).toContain('"subrefine"')
    expect(script).toContain('-theme-color')
    new Function(script)()
    expect(document.documentElement.style.getPropertyValue('--app-surface-alpha')).toBe('0')
    expect(document.documentElement.style.getPropertyValue('--app-glass-blur')).toBe('12px')

    // Verify theme-init.js handles surfaceAlpha: 0 as well
    document.documentElement.className = ''
    document.documentElement.style.cssText = ''
    delete document.documentElement.dataset.themeColor
    const defaultStorage: Record<string, string> = {
      cyrene_wallpaper_config: JSON.stringify({ enabled: true, surfaceAlpha: 0 }),
    }
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => defaultStorage[k] ?? null,
    })
    const initScript = readFileSync(resolve(process.cwd(), 'src/theme/theme-init.js'), 'utf8')
    new Function(initScript)()
    expect(document.documentElement.classList.contains('custom-background')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--app-surface-alpha')).toBe('0')
  })

  it('keeps .app-ambient free of hue-rotate distortion, visible in light mode, and supports custom-background descendant scroll sticky', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8')
    expect(css).not.toContain('hue-rotate(')
    expect(css).not.toContain('--ambient-hue')
    expect(css).toContain(".custom-background [data-scrolled='true'] .glass-sticky")
    const lightBlock = css.match(/\.light\s*\{[\s\S]*?\}/)?.[0] ?? ''
    const opacityMatch = lightBlock.match(/--ambient-opacity:\s*([0-9.]+)/)
    expect(opacityMatch).toBeTruthy()
    expect(Number(opacityMatch![1])).toBeGreaterThanOrEqual(0.15)
  })

  it('maintains reference-counted scroll lock, LIFO Escape stacking, and CommandPalette focus restoration', async () => {
    const [drawerOpen, setDrawerOpen] = createSignal(true)
    const [modalOpen, setModalOpen] = createSignal(true)
    const [popOpen, setPopOpen] = createSignal(false)
    const [cmdOpen, setCmdOpen] = createSignal(false)

    const { getByRole } = render(() => (
      <>
        <button type="button" onClick={() => setCmdOpen(true)}>Launch Cmd</button>
        <Drawer open={drawerOpen()} onClose={() => setDrawerOpen(false)} title="Base Drawer">
          <span>Drawer Body</span>
        </Drawer>
        <Modal open={modalOpen()} onClose={() => setModalOpen(false)} title="Top Modal">
          <Popover
            open={popOpen()}
            onOpenChange={setPopOpen}
            trigger={<button type="button">Pop Trigger</button>}
            content={
              <Tooltip content="Nested tip">
                <button type="button">Tip Trigger</button>
              </Tooltip>
            }
          />
        </Modal>
        <CommandPalette
          open={cmdOpen()}
          onOpen={() => setCmdOpen(true)}
          onClose={() => setCmdOpen(false)}
          items={[{ id: 'a', label: 'Alpha', onSelect: () => {} }]}
        />
      </>
    ))

    expect(document.body.style.overflow).toBe('hidden')
    // Closing underlying Drawer while Modal is still open must NOT unlock body scroll
    setDrawerOpen(false)
    expect(document.body.style.overflow).toBe('hidden')

    const body = within(document.body)
    setPopOpen(true)
    await Promise.resolve()
    const tipTrigger = body.getByRole('button', { name: 'Tip Trigger' })
    fireEvent.mouseEnter(tipTrigger.parentElement!)
    expect(body.getByRole('tooltip')).toBeTruthy()

    // Escape closes in strict LIFO order: Tooltip -> Popover -> Modal
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(body.queryByRole('tooltip')).toBeNull()
    expect(popOpen()).toBe(true)
    expect(modalOpen()).toBe(true)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(popOpen()).toBe(false)
    expect(modalOpen()).toBe(true)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(modalOpen()).toBe(false)
    expect(document.body.style.overflow).toBe('')

    // CommandPalette restores previous focus when dismissed with Escape
    const launchBtn = getByRole('button', { name: 'Launch Cmd' })
    launchBtn.focus()
    fireEvent.click(launchBtn)
    await Promise.resolve()
    expect(body.getByRole('dialog')).toBeTruthy()
    // IME composition Escape must not dismiss CommandPalette
    fireEvent.keyDown(window, { key: 'Escape', isComposing: true })
    expect(cmdOpen()).toBe(true)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(cmdOpen()).toBe(false)
    expect(document.activeElement).toBe(launchBtn)
  })

  it('keeps AppShell <nav> DOM stable on collapse and avoids Popup reposition on internal scroll', async () => {
    const { container, getByRole } = render(() => (
      <AppShell
        brand={<span>Brand</span>}
        nav={[{ id: 'n1', label: 'Nav 1', onClick: () => {} }]}
      >
        <Popover
          trigger={<button type="button">PopScroll</button>}
          content={<div style={{ height: '400px' }}>Scrollable body</div>}
        />
      </AppShell>
    ))

    const asideNav = container.querySelector('aside nav')
    fireEvent.click(getByRole('button', { name: '收起侧边栏' }))
    expect(container.querySelector('aside nav')).toBe(asideNav)

    const body = within(document.body)
    const popBtn = body.getByRole('button', { name: 'PopScroll' })
    const anchorSpy = vi.spyOn(popBtn.parentElement!, 'getBoundingClientRect')
    fireEvent.click(popBtn)
    await Promise.resolve()
    const callsAfterOpen = anchorSpy.mock.calls.length

    const popDialog = body.getByRole('dialog', { name: 'Popover' })
    fireEvent.scroll(popDialog)
    expect(anchorSpy.mock.calls.length).toBe(callsAfterOpen)

    fireEvent.scroll(document)
    expect(anchorSpy.mock.calls.length).toBeGreaterThan(callsAfterOpen)
  })
})
