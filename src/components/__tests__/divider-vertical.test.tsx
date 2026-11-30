import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@solidjs/testing-library'
import { Divider } from '../../index'

afterEach(() => {
  cleanup()
})

describe('Divider vertical sizing', () => {
  it('honors an explicit height class instead of stretching to the row', () => {
    const { container } = render(() => (
      <div class="flex items-center" style="height: 80px">
        <span>left</span>
        <Divider orientation="vertical" class="h-5" />
        <span>right</span>
      </div>
    ))
    const sep = container.querySelector('[role="separator"]') as HTMLElement
    expect(sep.classList.contains('h-5')).toBe(true)
    expect(sep.classList.contains('self-stretch')).toBe(false)
  })

  it('defaults to self-stretch only when no class is provided', () => {
    const { container } = render(() => <Divider orientation="vertical" />)
    const sep = container.querySelector('[role="separator"]') as HTMLElement
    expect(sep.classList.contains('self-stretch')).toBe(true)
  })
})