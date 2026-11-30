import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal } from 'solid-js'
import { cleanup, render } from '@solidjs/testing-library'
import { Pagination } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('Pagination out-of-range display', () => {
  it('clamps summary, highlight, and arrow states for out-of-range page values', () => {
    const [page, setPage] = createSignal(0)
    const { getByText, getByRole } = render(() => (
      <Pagination page={page()} totalPages={5} onChange={() => {}} showSummary />
    ))
    expect(getByText('1 / 5')).toBeTruthy()
    expect(getByRole('button', { name: '1' }).getAttribute('aria-current')).toBe('page')
    expect((getByRole('button', { name: '上一页' }) as HTMLButtonElement).disabled).toBe(true)

    setPage(8)
    expect(getByText('5 / 5')).toBeTruthy()
    expect(getByRole('button', { name: '5' }).getAttribute('aria-current')).toBe('page')
    expect((getByRole('button', { name: '下一页' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
