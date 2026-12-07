export const NAMED_COLORS = {
  brightgreen: '#4c1',
  green: '#97ca00',
  yellowgreen: '#a4a61d',
  yellow: '#dfb317',
  orange: '#fe7d37',
  red: '#e05d44',
  blue: '#007ec6',
  grey: '#555',
  gray: '#555',
  lightgrey: '#9f9f9f',
  lightgray: '#9f9f9f',
  black: '#000',
  white: '#fff',
} as const

const HEX_COLOR = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Accepts a named color or a hex value with or without '#'. Returns null when invalid. */
export function resolveColor(input: string): string | null {
  const value = input.trim().toLowerCase()
  if (value in NAMED_COLORS) return NAMED_COLORS[value as keyof typeof NAMED_COLORS]
  const match = HEX_COLOR.exec(value)
  return match ? `#${match[1]}` : null
}
