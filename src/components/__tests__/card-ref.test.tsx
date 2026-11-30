import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@solidjs/testing-library'
import { Card } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('Card callback ref', () => {
  it('invokes callback refs with the rendered element', () => {
    const ref = vi.fn()
    render(() => <Card ref={ref}>Body</Card>)
    expect(ref).toHaveBeenCalledTimes(1)
    expect(ref.mock.calls[0][0]).toBeInstanceOf(HTMLDivElement)
  })
})
