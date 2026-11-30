import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import { Button, ContextMenu, Dropdown } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('menu keyboard & context menu robustness', () => {
  it('ignores IME composition and already-handled keys in Dropdown menus', () => {
    const onSelect = vi.fn()
    const { getByRole } = render(() => (
      <Dropdown trigger={<Button>Actions</Button>} items={[{ label: 'Delete', onSelect }]} />
    ))
    fireEvent.click(getByRole('button', { name: 'Actions' }))
    const menu = within(document.body).getByRole('menu')

    fireEvent.keyDown(window, { key: 'Enter', isComposing: true })
    expect(onSelect).not.toHaveBeenCalled()
    expect(menu.isConnected).toBe(true)

    const prevented = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    prevented.preventDefault()
    window.dispatchEvent(prevented)
    expect(onSelect).not.toHaveBeenCalled()

    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('closes ContextMenu on outside scroll but keeps it open for internal scrolling', () => {
    const { getByText } = render(() => (
      <ContextMenu items={[{ label: 'Rename', onSelect: () => {} }]}>
        <div>Right click zone</div>
      </ContextMenu>
    ))
    fireEvent.contextMenu(getByText('Right click zone'), { clientX: 40, clientY: 40 })
    const body = within(document.body)
    const menu = body.getByRole('menu')

    fireEvent.scroll(menu)
    expect(body.queryByRole('menu')).not.toBeNull()

    fireEvent.scroll(window)
    expect(body.queryByRole('menu')).toBeNull()
  })

})
