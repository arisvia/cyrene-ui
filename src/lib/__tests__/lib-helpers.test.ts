import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyToClipboard } from '../clipboard'
import { formatBytes } from '../format'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('formatBytes', () => {
  it('formats base units and zero/negative/non-finite values', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(-5)).toBe('0 B')
    expect(formatBytes(NaN)).toBe('0 B')
    expect(formatBytes(Infinity)).toBe('0 B')
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1024)).toBe('1 KB')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(1024 * 1024)).toBe('1 MB')
  })

  it('promotes to the next unit when 2-decimal rounding reaches 1024', () => {
    expect(formatBytes(1024 * 1024 - 1)).toBe('1 MB')
    expect(formatBytes(1024 ** 3 - 1)).toBe('1 GB')
    expect(formatBytes(1024 ** 4 - 1)).toBe('1 TB')
  })

  it('keeps fractional bytes in B instead of a negative unit index', () => {
    expect(formatBytes(0.5)).toBe('0.5 B')
    expect(formatBytes(0.001)).toBe('0 B')
    expect(formatBytes(1.25)).toBe('1.25 B')
  })

  it('caps at TB for extremely large values without overflowing units', () => {
    expect(formatBytes(1024 ** 5)).toBe('1024 TB')
    expect(formatBytes(Number.MAX_SAFE_INTEGER)).toMatch(/ TB$/)
  })
})

describe('copyToClipboard execCommand fallback', () => {
  it('restores focus and removes the helper textarea after copying', async () => {
    vi.stubGlobal('navigator', { clipboard: undefined })
    const execCommand = vi.fn(() => true)
    Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true })

    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()
    expect(document.activeElement).toBe(input)

    const ok = await copyToClipboard('hello')
    expect(ok).toBe(true)
    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(document.body.querySelector('textarea')).toBeNull()
    expect(document.activeElement).toBe(input)
    input.remove()
  })

  it('cleans up the helper textarea even when execCommand throws', async () => {
    vi.stubGlobal('navigator', { clipboard: undefined })
    Object.defineProperty(document, 'execCommand', {
      value: () => {
        throw new Error('denied')
      },
      configurable: true,
    })

    const ok = await copyToClipboard('hello')
    expect(ok).toBe(false)
    expect(document.body.querySelector('textarea')).toBeNull()
  })
})