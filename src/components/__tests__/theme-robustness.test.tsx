import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup } from '@solidjs/testing-library'
import { createThemeStore, generateThemeInitScript } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
  document.documentElement.className = ''
  document.documentElement.style.cssText = ''
  delete document.documentElement.dataset.themeColor
})

describe('theme bootstrap & view transition robustness', () => {
  it('clears a hardcoded light class when stored mode is dark (static + generated scripts)', () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'cyrene-theme' ? 'dark' : null) })
    document.documentElement.classList.add('light')
    const initScript = readFileSync(resolve(process.cwd(), 'src/theme/theme-init.js'), 'utf8')
    new Function(initScript)()
    expect(document.documentElement.classList.contains('light')).toBe(false)

    document.documentElement.classList.add('light')
    new Function(generateThemeInitScript())()
    expect(document.documentElement.classList.contains('light')).toBe(false)
  })

  it('keeps switch vars owned by the newest transition when an earlier one is skipped', async () => {
    const { promise: firstFinished, resolve: finishFirst } = Promise.withResolvers<void>()
    const first = {
      ready: Promise.resolve(),
      finished: firstFinished,
    }
    const second = { ready: Promise.resolve(), finished: Promise.resolve() }
    const startViewTransition = vi
      .fn()
      .mockImplementationOnce((cb: () => void) => {
        cb()
        return first
      })
      .mockImplementationOnce((cb: () => void) => {
        cb()
        return second
      })
    Object.defineProperty(document, 'startViewTransition', { value: startViewTransition, configurable: true })

    const store = createThemeStore({ storagePrefix: 'vt-test' })
    store.setMode('light')
    store.setMode('dark')
    expect(document.documentElement.style.getPropertyValue('--theme-switch-x')).not.toBe('')

    // Let the second (already finished) transition run its cleanup first.
    for (let i = 0; i < 6; i++) await Promise.resolve()
    expect(document.documentElement.style.getPropertyValue('--theme-switch-x')).toBe('')

    // Re-arm vars as if a transition were running, then resolve the stale first one.
    document.documentElement.style.setProperty('--theme-switch-x', '10px')
    finishFirst()
    for (let i = 0; i < 6; i++) await Promise.resolve()
    // The stale first transition must not wipe vars owned by a newer generation.
    expect(document.documentElement.style.getPropertyValue('--theme-switch-x')).toBe('10px')
  })
})
