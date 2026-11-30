import { createSignal, createRoot, type Accessor } from 'solid-js'

export type ThemeMode = 'dark' | 'light'
export type ThemeColorId = 'indigo' | 'cyan' | 'mint' | 'violet'

export interface ThemeColorOption {
  id: ThemeColorId
  label: string
  labelEn: string
  description: string
  descriptionEn: string
  primary: string
  secondary: string
  gradient: string
}

export const THEME_COLOR_OPTIONS: ThemeColorOption[] = [
  {
    id: 'indigo',
    label: '星际蓝紫',
    labelEn: 'Indigo',
    description: '深邃冷静的经典蓝紫主色调',
    descriptionEn: 'Calm cosmic indigo and violet accent',
    primary: '#6366f1',
    secondary: '#06b6d4',
    gradient: 'from-[#6366f1] via-[#818cf8] to-[#8b5cf6]',
  },
  {
    id: 'cyan',
    label: '赛博青蓝',
    labelEn: 'Cyan',
    description: '通透清冽的高对比度青蓝渐变',
    descriptionEn: 'Crisp high-contrast cyber cyan accent',
    primary: '#06b6d4',
    secondary: '#2dd4bf',
    gradient: 'from-[#06b6d4] via-[#22d3ee] to-[#2dd4bf]',
  },
  {
    id: 'mint',
    label: '清新薄荷',
    labelEn: 'Mint',
    description: '轻量柔和的翠绿薄荷视觉主题',
    descriptionEn: 'Fresh emerald mint accent',
    primary: '#2dd4bf',
    secondary: '#06b6d4',
    gradient: 'from-[#2dd4bf] via-[#34d399] to-[#06b6d4]',
  },
  {
    id: 'violet',
    label: '极光深紫',
    labelEn: 'Violet',
    description: '高饱和电光紫搭配玫红高光',
    descriptionEn: 'Electric violet with magenta highlight',
    primary: '#8b5cf6',
    secondary: '#6366f1',
    gradient: 'from-[#8b5cf6] via-[#a855f7] to-[#ec4899]',
  },
]

export interface TransitionOrigin {
  x: number
  y: number
}

export type ThemeToggleEvent = MouseEvent | TransitionOrigin | undefined

export interface CreateThemeStoreOptions {
  storagePrefix?: string
  defaultMode?: ThemeMode
  defaultColor?: ThemeColorId
}

export interface ThemeStore {
  mode: Accessor<ThemeMode>
  color: Accessor<ThemeColorId>
  setMode: (mode: ThemeMode, event?: ThemeToggleEvent) => void
  toggleMode: (event?: ThemeToggleEvent) => void
  setColor: (color: ThemeColorId) => void
  colorOptions: ThemeColorOption[]
}

function safeGetItem(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key)
    }
  } catch {}
  return null
}

function safeSetItem(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value)
    }
  } catch {}
}

let themeTransitionGeneration = 0

export function createThemeStore(options: CreateThemeStoreOptions = {}): ThemeStore {
  const prefix = options.storagePrefix ?? 'cyrene'
  const modeKey = `${prefix}-theme`
  const colorKey = `${prefix}-theme-color`
  const fallbackMode = options.defaultMode ?? 'dark'
  const fallbackColor = options.defaultColor ?? 'indigo'

  function getStoredMode(): ThemeMode {
    if (typeof document === 'undefined') return fallbackMode
    const saved = safeGetItem(modeKey)
    if (saved === 'light' || saved === 'dark') return saved
    if (document.documentElement?.classList?.contains('light')) return 'light'
    return fallbackMode
  }

  function getStoredColor(): ThemeColorId {
    if (typeof document === 'undefined') return fallbackColor
    const saved = safeGetItem(colorKey)
    if (saved === 'indigo' || saved === 'cyan' || saved === 'mint' || saved === 'violet') {
      return saved
    }
    return fallbackColor
  }

  return createRoot(() => {
    const [mode, setModeSignal] = createSignal<ThemeMode>(getStoredMode())
    const [color, setColorSignal] = createSignal<ThemeColorId>(getStoredColor())

    function applyMode(newMode: ThemeMode) {
      setModeSignal(newMode)
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.classList.toggle('light', newMode === 'light')
        safeSetItem(modeKey, newMode)
      }
    }

    function setMode(newMode: ThemeMode, event?: ThemeToggleEvent) {
      if (newMode === mode()) return

      const hasDoc = typeof document !== 'undefined'
      const doc = hasDoc ? document : null
      const win = typeof window !== 'undefined' ? window : null
      const hasStartVT = Boolean(doc && 'startViewTransition' in doc && typeof doc.startViewTransition === 'function')
      const prefersReducedMotion = Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)

      if (!doc || !hasStartVT || prefersReducedMotion) {
        applyMode(newMode)
        return
      }

      let x = win ? win.innerWidth / 2 : 0
      let y = win ? win.innerHeight / 2 : 0

      if (event) {
        if ('currentTarget' in event && event.currentTarget instanceof HTMLElement) {
          const rect = event.currentTarget.getBoundingClientRect()
          x = rect.left + rect.width / 2
          y = rect.top + rect.height / 2
        } else if ('clientX' in event && typeof event.clientX === 'number' && (event.clientX !== 0 || event.clientY !== 0)) {
          x = event.clientX
          y = event.clientY
        } else if ('x' in event && typeof event.x === 'number') {
          x = event.x
          y = event.y
        }
      }

      const maxW = win ? Math.max(x, win.innerWidth - x) : x
      const maxH = win ? Math.max(y, win.innerHeight - y) : y
      const endRadius = Math.hypot(maxW, maxH)

      doc.documentElement.style.setProperty('--theme-switch-x', `${x}px`)
      doc.documentElement.style.setProperty('--theme-switch-y', `${y}px`)
      doc.documentElement.style.setProperty('--theme-switch-r', `${endRadius}px`)

      const generation = ++themeTransitionGeneration
      const cleanup = () => {
        // A newer toggle owns the switch vars now; only the latest transition may clear them.
        if (generation !== themeTransitionGeneration) return
        doc.documentElement.style.removeProperty('--theme-switch-x')
        doc.documentElement.style.removeProperty('--theme-switch-y')
        doc.documentElement.style.removeProperty('--theme-switch-r')
      }

      try {
        const transition = doc.startViewTransition(() => {
          applyMode(newMode)
        })
        transition.ready.catch(() => {})
        transition.finished.then(cleanup, cleanup)
      } catch {
        cleanup()
        applyMode(newMode)
      }
    }

    function toggleMode(event?: ThemeToggleEvent) {
      setMode(mode() === 'light' ? 'dark' : 'light', event)
    }

    function setColor(newColor: ThemeColorId) {
      setColorSignal(newColor)
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.dataset.themeColor = newColor
        safeSetItem(colorKey, newColor)
      }
    }

    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.classList.toggle('light', mode() === 'light')
      document.documentElement.dataset.themeColor = color()
    }

    return {
      mode,
      color,
      setMode,
      toggleMode,
      setColor,
      colorOptions: THEME_COLOR_OPTIONS,
    }
  })
}

export function applyStoredTheme(options: { storagePrefix?: string; wallpaperConfigKey?: string } = {}): void {
  if (typeof document === 'undefined' || !document.documentElement) return
  const prefix = options.storagePrefix ?? 'cyrene'
  const modeKey = `${prefix}-theme`
  const colorKey = `${prefix}-theme-color`
  const wallpaperKey = options.wallpaperConfigKey ?? `${prefix}_wallpaper_config`

  const savedMode = safeGetItem(modeKey)
  if (savedMode === 'light') {
    document.documentElement.classList.add('light')
  } else if (savedMode === 'dark') {
    document.documentElement.classList.remove('light')
  }

  const savedColor = safeGetItem(colorKey)
  if (savedColor) {
    document.documentElement.dataset.themeColor = savedColor
  }

  try {
    const rawBg = safeGetItem(wallpaperKey)
    if (!rawBg) return
    const bgCfg = JSON.parse(rawBg) as {
      enabled?: boolean
      surfaceAlpha?: number | string
      glassBlur?: number | string
    } | null
    if (bgCfg?.enabled) {
      document.documentElement.classList.add('custom-background')
      if (bgCfg.surfaceAlpha !== undefined && bgCfg.surfaceAlpha !== null) {
        document.documentElement.style.setProperty('--app-surface-alpha', String(bgCfg.surfaceAlpha))
      }
      if (bgCfg.glassBlur !== undefined) {
        const blur = `${bgCfg.glassBlur}px`
        document.documentElement.style.setProperty('--app-glass-blur', blur)
        document.documentElement.style.setProperty('--glass-blur', blur)
        document.documentElement.style.setProperty('--blur-lg', blur)
        document.documentElement.style.setProperty('--blur-md', blur)
      }
    }
  } catch {}
}

export function generateThemeInitScript(options: { storagePrefix?: string; wallpaperConfigKey?: string } = {}): string {
  const prefix = JSON.stringify(options.storagePrefix ?? 'cyrene')
  const wallpaperKey = JSON.stringify(options.wallpaperConfigKey ?? `${options.storagePrefix ?? 'cyrene'}_wallpaper_config`)
  return [
    '(function () {',
    '  try {',
    `    var p = ${prefix};`,
    `    var wk = ${wallpaperKey};`,
    '    if (localStorage.getItem(p + "-theme") === "light") document.documentElement.classList.add("light");',
    "    if (localStorage.getItem(p + \"-theme\") === \"dark\") document.documentElement.classList.remove(\"light\");",
    '    var tc = localStorage.getItem(p + "-theme-color");',
    '    if (tc) document.documentElement.dataset.themeColor = tc;',
    '    var bgCfg = JSON.parse(localStorage.getItem(wk) || "{}");',
    '    if (bgCfg && bgCfg.enabled) {',
    '      document.documentElement.classList.add("custom-background");',
    '      if (bgCfg.surfaceAlpha !== undefined && bgCfg.surfaceAlpha !== null) document.documentElement.style.setProperty("--app-surface-alpha", String(bgCfg.surfaceAlpha));',
    '      if (bgCfg.glassBlur !== undefined) {',
    '        var blur = bgCfg.glassBlur + "px";',
    '        document.documentElement.style.setProperty("--app-glass-blur", blur);',
    '        document.documentElement.style.setProperty("--glass-blur", blur);',
    '        document.documentElement.style.setProperty("--blur-lg", blur);',
    '        document.documentElement.style.setProperty("--blur-md", blur);',
    '      }',
    '    }',
    '  } catch (e) {}',
    '})();',
  ].join('\n')
}

let _defaultThemeStore: ThemeStore | null = null

export function useThemeStore(): ThemeStore {
  if (!_defaultThemeStore) {
    _defaultThemeStore = createThemeStore()
  }
  return _defaultThemeStore
}
