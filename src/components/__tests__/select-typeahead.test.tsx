import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import { MultiSelect, Select } from '../../index'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'apricot', label: 'Apricot' },
  { value: 'banana', label: 'Banana' },
  { value: 'blueberry', label: 'Blueberry' },
  { value: 'cherry', label: 'Cherry' },
]

describe('Select typeahead', () => {
  it('opens on a printable char and highlights the matching option', () => {
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={fruits} searchable={false} onChange={setValue} ariaLabel="Fruit" />
    ))
    const trigger = getByRole('combobox')
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'b' })
    const body = within(document.body)
    expect(body.getByRole('listbox')).toBeTruthy()
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('banana')
  })

  it('accumulates multi-char prefixes within the timeout window', () => {
    vi.useFakeTimers()
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={fruits} searchable={false} onChange={setValue} ariaLabel="Fruit" />
    ))
    const trigger = getByRole('combobox')
    fireEvent.click(trigger)
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'b' })
    vi.advanceTimersByTime(200)
    fireEvent.keyDown(trigger, { key: 'l' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('blueberry')
  })

  it('repeating one char cycles through options starting with it', () => {
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={fruits} searchable={false} onChange={setValue} ariaLabel="Fruit" />
    ))
    const trigger = getByRole('combobox')
    fireEvent.click(trigger)
    trigger.focus()
    // Open effect highlights Apple (idx 0); first 'a' advances to Apricot (idx 1).
    fireEvent.keyDown(trigger, { key: 'a' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('apricot')

    fireEvent.click(trigger)
    trigger.focus()
    // Reopen highlights the selected Apricot; 'a' wraps to Apple, second 'a' cycles to Apricot.
    fireEvent.keyDown(trigger, { key: 'a' })
    fireEvent.keyDown(trigger, { key: 'a' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('apricot')
  })

  it('resets the buffer after the timeout so a later char starts fresh', () => {
    vi.useFakeTimers()
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={fruits} searchable={false} onChange={setValue} ariaLabel="Fruit" />
    ))
    const trigger = getByRole('combobox')
    fireEvent.click(trigger)
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'b' })
    vi.advanceTimersByTime(600)
    fireEvent.keyDown(trigger, { key: 'c' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(value()).toBe('cherry')
  })

  it('does not hijack typing inside the search input', () => {
    const [value, setValue] = createSignal('')
    const { getByRole } = render(() => (
      <Select value={value()} options={fruits} searchable onChange={setValue} ariaLabel="Fruit" />
    ))
    fireEvent.click(getByRole('combobox'))
    const search = within(document.body).getByRole('textbox') as HTMLInputElement
    search.focus()
    fireEvent.input(search, { target: { value: 'ban' } })
    fireEvent.keyDown(search, { key: 'b' })
    // Search filters to Banana; typeahead must not move focus or commit.
    expect(value()).toBe('')
    expect(document.activeElement).toBe(search)
  })
})

describe('MultiSelect typeahead', () => {
  it('highlights and toggles the matched option via Enter', () => {
    const [values, setValues] = createSignal<string[]>([])
    const { getByRole } = render(() => (
      <MultiSelect values={values()} options={fruits} searchable={false} onChange={setValues} ariaLabel="Fruits" />
    ))
    const trigger = getByRole('combobox')
    fireEvent.click(trigger)
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'c' })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(values()).toEqual(['cherry'])
  })
})