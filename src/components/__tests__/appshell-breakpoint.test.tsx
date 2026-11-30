import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import { AppShell } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('AppShell mobile drawer breakpoint crossing', () => {
  it('closes the drawer when the viewport grows past the breakpoint', () => {
    let listener: ((e: { matches: boolean }) => void) | undefined
    const mql = {
      matches: false,
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        listener = cb
      },
      removeEventListener: () => {
        listener = undefined
      },
    }
    vi.stubGlobal('matchMedia', vi.fn(() => mql))
    const { getByRole } = render(() => (
      <AppShell brand="Brand" nav={[{ id: 'home', label: 'Home', icon: <span>H</span> }]}>
        <div>Content</div>
      </AppShell>
    ))
    fireEvent.click(getByRole('button', { name: '打开菜单' }))
    const drawer = within(document.body).getByRole('dialog')
    expect(drawer).toBeTruthy()
    expect(document.body.style.overflow).toBe('hidden')

    listener?.({ matches: true })
    expect(within(document.body).queryByRole('dialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
  })
})
