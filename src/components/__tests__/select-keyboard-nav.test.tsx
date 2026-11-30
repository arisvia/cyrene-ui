import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import { Select } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('Select full-list keyboard navigation', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }))

  it('End jumps to the true last option beyond the render window and Enter commits it', () => {
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={many} searchable={false} onChange={setValue} ariaLabel="Pick" />
    ))
    const trigger = getByRole('combobox')
    trigger.focus()
    fireEvent.click(trigger)
    const body = within(document.body)
    expect(body.queryByRole('option', { name: 'Option 59' })).toBeNull()

    fireEvent.keyDown(trigger, { key: 'End' })
    const last = body.getByRole('option', { name: 'Option 59' })
    expect(last.getAttribute('aria-selected') !== null || last.id.endsWith('-opt-59')).toBe(true)
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('v59')
  })

  it('Home reveals the first enabled option when the leading options are all disabled', () => {
    const disabledPrefix = Array.from({ length: 60 }, (_, i) => ({
      value: `v${i}`,
      label: `Option ${i}`,
      disabled: i < 45,
    }))
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={disabledPrefix} searchable={false} onChange={setValue} ariaLabel="Pick" />
    ))
    const trigger = getByRole('combobox')
    trigger.focus()
    fireEvent.click(trigger)
    const body = within(document.body)
    // Initial open already highlights + reveals Option 45 (first enabled, past the 40 window).
    expect(body.getByRole('option', { name: 'Option 45' })).toBeTruthy()
    fireEvent.keyDown(trigger, { key: 'End' })
    fireEvent.keyDown(trigger, { key: 'Home' })
    expect(body.getByRole('option', { name: 'Option 45' })).toBeTruthy()
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('v45')
  })

  it('ArrowUp from the first option wraps to the true last option', () => {
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={many} searchable={false} onChange={setValue} ariaLabel="Pick" />
    ))
    const trigger = getByRole('combobox')
    trigger.focus()
    fireEvent.click(trigger)
    fireEvent.keyDown(trigger, { key: 'ArrowUp' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('v59')
  })
})
