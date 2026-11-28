export type BadgeTone =
  | 'green'
  | 'amber'
  | 'red'
  | 'blue'
  | 'purple'
  | 'violet'
  | 'teal'
  | 'rose'
  | 'orange'
  | 'indigo'
  | 'cyan'
  | 'pink'
  | 'gray'

export const controlSizes = {
  sm: 'h-8 text-xs',
  md: 'h-9 text-sm',
  lg: 'h-11 text-base',
} as const

export type ControlSize = keyof typeof controlSizes
