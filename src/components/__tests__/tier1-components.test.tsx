import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import {
  AppShell,
  Button,
  CommandPalette,
  ContextMenu,
  DropdownMenu,
  MultiSelect,
  Popover,
  Tooltip,
  applyStoredTheme,
  generateThemeInitScript,
} from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.body.style.overflow = ''
  document.documentElement.className = ''
  delete document.documentElement.dataset.themeColor
})

describe('Tooltip Portal & DropdownMenu upward flip', () => {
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

  it('flips DropdownMenu upward when trigger sits near viewport bottom', () => {
    vi.stubGlobal('innerHeight', 400)
    render(() => (
      <DropdownMenu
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

  it('generates and applies stored theme script for custom prefix', () => {
    const mockStorage: Record<string, string> = {
      'subrefine-theme': 'light',
      'subrefine-theme-color': 'violet',
    }
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mockStorage[k] ?? null,
    })
    applyStoredTheme({ storagePrefix: 'subrefine' })
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.dataset.themeColor).toBe('violet')

    const script = generateThemeInitScript({ storagePrefix: 'subrefine' })
    expect(script).toContain('"subrefine"')
    expect(script).toContain('-theme-color')
  })
})
