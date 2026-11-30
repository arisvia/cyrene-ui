import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render, within } from '@solidjs/testing-library'
import { MultiSelect } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('MultiSelect focus lifecycle', () => {
  const opts = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
  ]

  it('closes the menu on Tab so a later Escape elsewhere cannot steal focus', () => {
    const [values, setValues] = createSignal<string[]>([])
    const { getByRole } = render(() => (
      <MultiSelect values={values()} options={opts} searchable={false} onChange={setValues} ariaLabel="Tags" />
    ))
    const trigger = getByRole('combobox')
    fireEvent.click(trigger)
    const body = within(document.body)
    expect(body.getByRole('listbox')).toBeTruthy()

    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'Tab' })
    expect(body.queryByRole('listbox')).toBeNull()

    const outside = document.createElement('input')
    document.body.appendChild(outside)
    outside.focus()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(document.activeElement).toBe(outside)
    outside.remove()
  })

  it('clear-all closes the menu and moves focus to the trigger instead of body', () => {
    const [values, setValues] = createSignal(['a', 'b'])
    const { getByRole } = render(() => (
      <MultiSelect values={values()} options={opts} searchable={false} onChange={setValues} ariaLabel="Tags" />
    ))
    const trigger = getByRole('combobox')
    fireEvent.click(trigger)
    const body = within(document.body)
    fireEvent.click(body.getByRole('button', { name: '清空全部' }))
    expect(values()).toEqual([])
    expect(body.queryByRole('listbox')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })
})
