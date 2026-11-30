import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render } from '@solidjs/testing-library'
import { Divider, Tabs } from '../../index'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const items = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma', badge: 3 },
]

describe('Tabs pill glass thumb', () => {
  it('renders a sliding glass-segment thumb positioned over the active tab', async () => {
    const [value, setValue] = createSignal('a')
    const { getByRole } = render(() => <Tabs variant="pill" value={value()} onChange={setValue} items={items} />)
    const beta = getByRole('tab', { name: 'Beta' })
    vi.spyOn(beta, 'offsetLeft', 'get').mockReturnValue(88)
    vi.spyOn(beta, 'offsetWidth', 'get').mockReturnValue(80)
    fireEvent.click(beta)
    for (let i = 0; i < 6; i++) await Promise.resolve()
    const thumb = document.querySelector('.glass-segment[aria-hidden="true"]') as HTMLElement
    expect(thumb).toBeTruthy()
    expect(thumb.style.left).toBe('88px')
    expect(thumb.style.width).toBe('80px')
  })

  it('keeps underline variant free of the pill thumb and preserves keyboard nav', () => {
    const [value, setValue] = createSignal('a')
    const { getByRole } = render(() => <Tabs value={value()} onChange={setValue} items={items} />)
    expect(document.querySelector('.glass-segment[aria-hidden="true"]')).toBeNull()
    const first = getByRole('tab', { name: 'Alpha' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(value()).toBe('b')
    fireEvent.keyDown(getByRole('tab', { name: 'Beta' }), { key: 'End' })
    expect(value()).toBe('c')
  })

  it('pill variant supports arrow navigation and badge rendering', () => {
    const [value, setValue] = createSignal('a')
    const { getByRole } = render(() => <Tabs variant="pill" value={value()} onChange={setValue} items={items} />)
    const first = getByRole('tab', { name: 'Alpha' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(value()).toBe('b')
    expect(getByRole('tab', { name: /Gamma/ }).textContent).toContain('3')
  })
})

describe('Divider vertical sizing', () => {
  it('honors an explicit height class instead of stretching to the row', () => {
    const { container } = render(() => (
      <div class="flex items-center" style="height: 80px">
        <span>left</span>
        <Divider orientation="vertical" class="h-5" />
        <span>right</span>
      </div>
    ))
    const sep = container.querySelector('[role="separator"]') as HTMLElement
    expect(sep.classList.contains('h-5')).toBe(true)
    expect(sep.classList.contains('self-stretch')).toBe(false)
  })

  it('defaults to self-stretch only when no class is provided', () => {
    const { container } = render(() => <Divider orientation="vertical" />)
    const sep = container.querySelector('[role="separator"]') as HTMLElement
    expect(sep.classList.contains('self-stretch')).toBe(true)
  })
})