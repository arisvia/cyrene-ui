import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@solidjs/testing-library'
import { AppShell } from '../../index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
  window.sessionStorage.clear()
})

describe('AppShell scroll persistence', () => {
  it('persists content-mode scrollTop and restores it on remount', () => {
    const shell = () => (
      <AppShell brand="B" nav={[]} scrollMode="content" scrollStorageKey="shell-scroll">
        <div style="height: 2000px">Tall</div>
      </AppShell>
    )
    const first = render(shell)
    const main = first.container.querySelector('main') as HTMLElement
    main.scrollTop = 320
    fireEvent.scroll(main)
    expect(window.sessionStorage.getItem('shell-scroll')).toBe('320')

    first.unmount()
    const second = render(shell)
    const main2 = second.container.querySelector('main') as HTMLElement
    expect(main2.scrollTop).toBe(320)
  })

  it('flushes the offset on unmount even without a trailing scroll event', () => {
    const view = render(() => (
      <AppShell brand="B" nav={[]} scrollMode="content" scrollStorageKey="flush-scroll">
        <div>Content</div>
      </AppShell>
    ))
    const main = view.container.querySelector('main') as HTMLElement
    main.scrollTop = 150
    view.unmount()
    expect(window.sessionStorage.getItem('flush-scroll')).toBe('150')
  })

  it('does not clobber a stored offset when remounted content cannot restore it yet', () => {
    window.sessionStorage.setItem('keep-scroll', '480')
    const view = render(() => (
      <AppShell brand="B" nav={[]} scrollMode="content" scrollStorageKey="keep-scroll">
        <div>Short</div>
      </AppShell>
    ))
    const main = view.container.querySelector('main') as HTMLElement
    // happy-dom accepts the assignment; the guard matters when real layout clamps it back to 0.
    main.scrollTop = 0
    view.unmount()
    expect(window.sessionStorage.getItem('keep-scroll')).toBe('480')
  })

  it('persists window-mode scrollY through sessionStorage', () => {
    const view = render(() => (
      <AppShell brand="B" nav={[]} scrollStorageKey="win-scroll">
        <div>Content</div>
      </AppShell>
    ))
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(260)
    fireEvent.scroll(window)
    expect(window.sessionStorage.getItem('win-scroll')).toBe('260')
    view.unmount()
  })

  it('ignores invalid stored values', () => {
    window.sessionStorage.setItem('bad-scroll', 'not-a-number')
    const view = render(() => (
      <AppShell brand="B" nav={[]} scrollMode="content" scrollStorageKey="bad-scroll">
        <div>Content</div>
      </AppShell>
    ))
    const main = view.container.querySelector('main') as HTMLElement
    expect(main.scrollTop).toBe(0)
    view.unmount()
  })
})