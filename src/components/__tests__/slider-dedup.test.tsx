import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, fireEvent, render } from '@solidjs/testing-library'
import { Slider } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('Slider controlled reset re-notification', () => {
  it('re-notifies onChange when dragging back to a value the parent rejected', () => {
    const [value, setValue] = createSignal(20)
    const onChange = vi.fn((v: number) => {
      // Parent rejects 50 and keeps 20.
      if (v !== 50) setValue(v)
    })
    const { getByRole } = render(() => <Slider label="Gain" value={value()} onChange={onChange} />)
    const range = getByRole('slider') as HTMLInputElement
    fireEvent.input(range, { target: { value: '50' } })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(value()).toBe(20)

    fireEvent.input(range, { target: { value: '50' } })
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(50)
  })

  it('dedups the trailing change event for non-echoing consumers', () => {
    const onChange = vi.fn()
    const { getByRole } = render(() => <Slider label="Gain" value={20} onChange={onChange} />)
    const range = getByRole('slider') as HTMLInputElement
    fireEvent.input(range, { target: { value: '50' } })
    fireEvent.change(range, { target: { value: '50' } })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(50)
  })
})
