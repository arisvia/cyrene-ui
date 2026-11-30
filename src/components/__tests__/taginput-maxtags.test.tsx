import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render } from '@solidjs/testing-library'
import { TagInput } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('TagInput maxTags keyboard path', () => {
  it('keeps the input enabled at the cap so Backspace still removes tags', () => {
    const [values, setValues] = createSignal(['a'])
    const { getByRole } = render(() => (
      <TagInput values={values()} maxTags={2} onChange={setValues} ariaLabel="Tags" />
    ))
    const input = getByRole('textbox') as HTMLInputElement
    fireEvent.input(input, { target: { value: 'b' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(values()).toEqual(['a', 'b'])
    expect(input.disabled).toBe(false)

    fireEvent.keyDown(input, { key: 'Backspace' })
    expect(values()).toEqual(['a'])
  })
})
