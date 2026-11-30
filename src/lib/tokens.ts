/**
 * Design tokens for values consumed in TS (inline styles, positioning math, timers).
 * CSS-side counterparts live in src/styles/theme.css — keep both in sync
 * (guarded by src/lib/__tests__/tokens.test.ts).
 */

/** Overlay viewport margin in px (`--overlay-margin`). */
export const OVERLAY_MARGIN = 8
/** Minimum floating-panel height in px (`--overlay-min-height`). */
export const OVERLAY_MIN_HEIGHT = 120
/** Dropdown/context-menu minimum width in px (`--menu-min-width`). */
export const MENU_MIN_WIDTH = 200
/** Select/MultiSelect popover minimum width in px (`--select-min-width`). */
export const SELECT_MIN_WIDTH = 240
/** Select/MultiSelect popover maximum width in px (`--select-max-width`). */
export const SELECT_MAX_WIDTH = 520

/** Semantic z-index ladder (`--z-*`). Use the z-* utilities in class strings instead when possible. */
export const zIndex = {
  raised: 10,
  sticky: 20,
  shell: 30,
  savebar: 40,
  dialog: 100,
  select: 110,
  popover: 112,
  menu: 115,
  modalHost: 120,
  palette: 125,
  toast: 130,
  tooltip: 140,
} as const

export type ZLayer = keyof typeof zIndex

/** Motion durations in ms (`--duration*`). */
export const duration = {
  fast: 160,
  base: 180,
  slow: 240,
  theme: 420,
} as const

/** CopyButton "copied" state reset delay in ms. */
export const COPY_RESET_MS = 1800