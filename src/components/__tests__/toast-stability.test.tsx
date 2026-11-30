import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@solidjs/testing-library'
import { Toaster, clearToasts, toast } from '../../index'

afterEach(() => {
  cleanup()
  clearToasts()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('toast hover pause survives duplicate pushes', () => {
  it('keeps a hovered toast paused and its DOM row stable when re-pushed', () => {
    vi.useFakeTimers()
    const { getByText, queryByText } = render(() => <Toaster />)
    toast.error('Boom', { duration: 1000 })
    const messageEl = getByText('Boom')
    const row = messageEl.closest('.pointer-events-auto')!
    fireEvent.mouseEnter(row)

    vi.advanceTimersByTime(600)
    toast.error('Boom', { duration: 1000 })
    expect(getByText('Boom').closest('.pointer-events-auto')).toBe(row)

    vi.advanceTimersByTime(5000)
    expect(queryByText('Boom')).not.toBeNull()

    fireEvent.mouseLeave(row)
    vi.advanceTimersByTime(1100)
    expect(queryByText('Boom')).toBeNull()
  })

  it('keeps a focused close button attached to its own toast when an earlier toast expires', () => {
    vi.useFakeTimers()
    const { getByText, queryByText } = render(() => <Toaster />)
    toast.info('First', { duration: 500 })
    toast.info('Second', { duration: 5000 })
    toast.info('Third', { duration: 5000 })
    const secondClose = getByText('Second').closest('.pointer-events-auto')!.querySelector('button')!
    secondClose.focus()

    vi.advanceTimersByTime(600)
    expect(queryByText('First')).toBeNull()
    expect(document.activeElement).toBe(secondClose)
    fireEvent.click(secondClose)
    expect(queryByText('Second')).toBeNull()
    expect(queryByText('Third')).not.toBeNull()
  })
})
