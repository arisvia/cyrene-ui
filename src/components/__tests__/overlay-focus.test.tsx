import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import { CommandPalette, Modal, ModalHost, modal } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('nested dialog focus management', () => {
  it('keeps Tab inside the topmost ModalHost when a Modal is open underneath', async () => {
    const [baseOpen, setBaseOpen] = createSignal(true)
    render(() => (
      <>
        <Modal open={baseOpen()} onClose={() => setBaseOpen(false)} title="Base">
          <button type="button">Base action</button>
        </Modal>
        <ModalHost />
      </>
    ))
    const body = within(document.body)
    const p = modal.confirm({ message: 'Nested?' })
    const alert = body.getByRole('alertdialog')
    const cancelBtn = within(alert).getByRole('button', { name: '取消' })
    const confirmBtn = within(alert).getByRole('button', { name: '确认' })
    await Promise.resolve()

    confirmBtn.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(cancelBtn)
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(confirmBtn)

    fireEvent.click(confirmBtn)
    expect(await p).toBe(true)
    await Promise.resolve()
    // With the top dialog gone, the underlying Modal owns Tab again.
    const baseDialog = body.getByRole('dialog', { name: 'Base' })
    document.body.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(baseDialog.contains(document.activeElement)).toBe(true)
    expect(document.activeElement).not.toBe(confirmBtn)
    expect(document.activeElement).not.toBe(cancelBtn)
  })

  it('traps Tab inside CommandPalette instead of walking the obscured page', async () => {
    const [open, setOpen] = createSignal(false)
    render(() => (
      <>
        <button type="button">Outside</button>
        <CommandPalette
          open={open()}
          onOpen={() => setOpen(true)}
          onClose={() => setOpen(false)}
          enableShortcut
          items={[
            { id: 'a', label: 'Alpha', onSelect: () => {} },
            { id: 'b', label: 'Beta', onSelect: () => {} },
          ]}
        />
      </>
    ))
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const input = within(document.body).getByRole('textbox') as HTMLInputElement
    await Promise.resolve()
    input.focus()
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(within(document.body).getByRole('option', { name: /Beta/ }))
    fireEvent.keyDown(window, { key: 'Tab' })
    expect(document.activeElement).toBe(input)
  })

  it('palette restores focus to its trigger after Tab moved focus onto an option, then Escape', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    const [open, setOpen] = createSignal(false)
    render(() => (
      <CommandPalette
        open={open()}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        enableShortcut
        items={[{ id: 'a', label: 'Alpha', onSelect: () => {} }]}
      />
    ))
    trigger.focus()
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    for (let i = 0; i < 6; i++) await Promise.resolve()
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true })
    expect((document.activeElement as HTMLElement).getAttribute('role')).toBe('option')
    fireEvent.keyDown(window, { key: 'Escape' })
    await Promise.resolve()
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })

  it('a ModalHost confirm opened above the palette owns Enter, not the palette', async () => {
    const onSelect = vi.fn()
    const [open, setOpen] = createSignal(false)
    render(() => (
      <>
        <CommandPalette
          open={open()}
          onOpen={() => setOpen(true)}
          onClose={() => setOpen(false)}
          enableShortcut
          items={[{ id: 'a', label: 'Alpha', onSelect }]}
        />
        <ModalHost />
      </>
    ))
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    await Promise.resolve()
    void modal.confirm({ message: 'Sure?' })
    await Promise.resolve()
    const confirmBtn = within(within(document.body).getByRole('alertdialog')).getByRole('button', { name: '确认' })
    confirmBtn.focus()
    fireEvent.keyDown(confirmBtn, { key: 'Enter' })
    expect(onSelect).not.toHaveBeenCalled()
    expect(open()).toBe(true)
  })

  it('does not steal focus back when onClose already moved it elsewhere', async () => {
    const outside = document.createElement('input')
    document.body.appendChild(outside)
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const [open, setOpen] = createSignal(true)
    const close = () => {
      setOpen(false)
      outside.focus()
    }
    render(() => (
      <Modal open={open()} onClose={close} title="Redirect">
        <button type="button">Inside</button>
      </Modal>
    ))
    await Promise.resolve()
    fireEvent.click(within(document.body).getAllByRole('button', { name: '关闭' })[1])
    expect(document.activeElement).toBe(outside)
    outside.remove()
    trigger.remove()
  })
})
