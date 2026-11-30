import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import {
  Button,
  ModalHost,
  Toaster,
  UIProvider,
  clearToasts,
  createThemeStore,
  modal,
  pauseToast,
  resumeToast,
  setUILocale,
  toast,
} from '../../index'

afterEach(() => {
  cleanup()
  clearToasts()
  setUILocale('zh-CN')
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.style.overflow = ''
  document.documentElement.className = ''
  delete document.documentElement.dataset.themeColor
})

describe('modal.confirm & modal.alert FIFO queue', () => {
  it('resolves concurrent confirm and alert dialogs sequentially', async () => {
    render(() => <ModalHost />)
    const body = within(document.body)

    const p1 = modal.confirm({ title: 'First', message: 'Confirm first?' })
    const p2 = modal.alert('Second notice', 'Second')

    const dialog1 = body.getByRole('alertdialog')
    expect(dialog1.textContent).toContain('Confirm first?')
    fireEvent.click(within(dialog1).getByRole('button', { name: '确认' }))
    expect(await p1).toBe(true)

    const dialog2 = body.getByRole('alertdialog')
    expect(dialog2.textContent).toContain('Second notice')
    expect(within(dialog2).queryByRole('button', { name: '取消' })).toBeNull()
    fireEvent.click(within(dialog2).getByRole('button', { name: '确定' }))
    expect(await p2).toBe(true)

    expect(body.queryByRole('alertdialog')).toBeNull()
  })

  it('traps Tab inside ModalHost alertdialog even when focus is on panel or outside', async () => {
    render(() => <ModalHost />)
    const body = within(document.body)
    const p = modal.confirm({ title: 'Trap', message: 'Check focus trap' })
    const dialog = body.getByRole('alertdialog')
    const cancelBtn = within(dialog).getByRole('button', { name: '取消' })
    const confirmBtn = within(dialog).getByRole('button', { name: '确认' })

    dialog.focus()
    fireEvent.keyDown(window, { key: 'Tab' })
    expect(document.activeElement).toBe(cancelBtn)

    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(confirmBtn)

    fireEvent.click(confirmBtn)
    expect(await p).toBe(true)
  })
})

describe('Toast hover pause/resume & UIProvider locale', () => {
  it('pauses auto-dismiss while hovered and resumes afterward', () => {
    vi.useFakeTimers()
    const { getByText, queryByText } = render(() => <Toaster />)

    const id = toast.success('Saved settings', { duration: 1000 })
    const el = getByText('Saved settings')

    vi.advanceTimersByTime(600)
    pauseToast(id)
    vi.advanceTimersByTime(2000)
    expect(el.isConnected).toBe(true)

    resumeToast(id)
    vi.advanceTimersByTime(450)
    expect(queryByText('Saved settings')).toBeNull()
  })

  it('respects UIProvider locale and message overrides', () => {
    const { getByRole } = render(() => (
      <UIProvider locale="en-US" messages={{ copy: 'Copy Token' }}>
        <Button onClick={() => {}} aria-label="dummy" />
        <Toaster />
      </UIProvider>
    ))
    toast.info('Hello')
    expect(getByRole('button', { name: 'Close' })).toBeTruthy()
  })

  it('deduplicates only identical kind+title+message toasts without dropping substring matches', () => {
    toast.info('Token OK')
    toast.info('OK')
    toast.error('Timeout', 'OpenAI')
    toast.error('Timeout', 'Gemini')
    toast.error('Timeout', 'Gemini')
    expect(toast.toasts().map(t => `${t.kind}:${t.title ?? ''}:${t.message}`)).toEqual([
      'info::Token OK',
      'info::OK',
      'error:OpenAI:Timeout',
      'error:Gemini:Timeout',
    ])
  })
})

describe('createThemeStore', () => {
  it('persists theme mode and color under custom storagePrefix', () => {
    const mockStorage: Record<string, string> = {}
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mockStorage[k] ?? null,
      setItem: (k: string, v: string) => { mockStorage[k] = v },
      removeItem: (k: string) => { delete mockStorage[k] },
    })

    const store = createThemeStore({ storagePrefix: 'subrefine', defaultMode: 'dark', defaultColor: 'cyan' })
    expect(store.mode()).toBe('dark')
    expect(store.color()).toBe('cyan')

    store.setMode('light')
    store.setColor('mint')

    expect(mockStorage['subrefine-theme']).toBe('light')
    expect(mockStorage['subrefine-theme-color']).toBe('mint')
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.dataset.themeColor).toBe('mint')
  })
})
