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

describe('Select search box stability', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }))

  it('keeps the search box mounted when options shrink below the threshold while open', async () => {
    const [options, setOptions] = createSignal(many)
    const { getByRole } = render(() => (
      <Select value="" options={options()} onChange={() => {}} ariaLabel="Pick" />
    ))
    fireEvent.click(getByRole('combobox'))
    const body = within(document.body)
    const search = body.getByRole('textbox')
    await Promise.resolve()
    setOptions(many.slice(0, 3))
    expect(body.getByRole('textbox')).toBe(search)
    expect(search.isConnected).toBe(true)
  })
})
