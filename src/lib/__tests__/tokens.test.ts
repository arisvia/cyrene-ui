import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { OVERLAY_MARGIN, OVERLAY_MIN_HEIGHT, MENU_MIN_WIDTH, SELECT_MIN_WIDTH, SELECT_MAX_WIDTH, zIndex, duration, COPY_RESET_MS } from '../tokens'

const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8')

function cssVar(name: string): string {
  const m = css.match(new RegExp(`--${name}:\\s*([^;]+);`))
  expect(m, `--${name} missing in theme.css`).toBeTruthy()
  return m![1].trim()
}

describe('design tokens stay in sync between TS and CSS', () => {
  it('geometry tokens match theme.css', () => {
    expect(cssVar('overlay-margin')).toBe(`${OVERLAY_MARGIN}px`)
    expect(cssVar('overlay-min-height')).toBe(`${OVERLAY_MIN_HEIGHT}px`)
    expect(cssVar('menu-min-width')).toBe(`${MENU_MIN_WIDTH}px`)
    expect(cssVar('select-min-width')).toBe(`${SELECT_MIN_WIDTH}px`)
    expect(cssVar('select-max-width')).toBe(`${SELECT_MAX_WIDTH}px`)
  })

  it('z-index ladder matches theme.css and stays strictly ordered', () => {
    const map: Record<string, string> = {
      raised: 'z-raised',
      sticky: 'z-sticky',
      shell: 'z-shell',
      savebar: 'z-savebar',
      dialog: 'z-dialog',
      select: 'z-select',
      popover: 'z-popover',
      menu: 'z-menu',
      modalHost: 'z-modal-host',
      palette: 'z-palette',
      toast: 'z-toast',
      tooltip: 'z-tooltip',
    }
    for (const [key, varName] of Object.entries(map)) {
      expect(cssVar(varName)).toBe(String(zIndex[key as keyof typeof zIndex]))
    }
    const values = Object.values(zIndex)
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1])
    }
  })

  it('motion tokens match theme.css', () => {
    expect(cssVar('duration-fast')).toBe(`${duration.fast}ms`)
    expect(cssVar('duration')).toBe(`${duration.base}ms`)
    expect(cssVar('duration-slow')).toBe(`${duration.slow}ms`)
    expect(cssVar('duration-theme')).toBe(`${duration.theme}ms`)
    expect(COPY_RESET_MS).toBeGreaterThan(duration.slow)
  })

  it('typography and radii tokens are defined once without circular references', () => {
    expect(cssVar('type-micro')).toBe('0.625rem')
    expect(cssVar('type-tiny')).toBe('0.6875rem')
    expect(cssVar('round-box')).toBe('4px')
    expect(cssVar('round-chip')).toBe('5px')
    expect(cssVar('round-control')).toBe('10px')
    expect(cssVar('round-panel')).toBe('18px')
    expect(css).not.toMatch(/--([\w-]+):\s*var\(--\1\)/)
  })
})