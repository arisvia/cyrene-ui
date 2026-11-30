import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import { Button, Dropdown } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('floating panel viewport clamping', () => {
  it('clamps the 120px-floor menu inside tiny viewports', () => {
    vi.stubGlobal('innerHeight', 200)
    const { getByRole } = render(() => (
      <Dropdown trigger={<Button>Tiny</Button>} items={[{ label: 'One', onSelect: () => {} }]} />
    ))
    const btn = getByRole('button', { name: 'Tiny' })
    // Tall trigger near the bottom: both sides have <120px, above (96) wins.
    const rectSpy = vi
      .spyOn(btn.parentElement!, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(10, 110, 80, 80))
    fireEvent.click(btn)
    const menu = within(document.body).getByRole('menu')
    // Natural bottom offset would be 96px, leaving only 104px above; the floor forces 72px.
    expect(menu.style.bottom).toBe('72px')
    expect(menu.style.maxHeight).toBe('120px')
    rectSpy.mockRestore()
  })
})
