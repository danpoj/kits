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
  success: '#4c1',
  important: '#fe7d37',
  critical: '#e05d44',
  informational: '#007ec6',
  inactive: '#9f9f9f',
} as const

const HEX_COLOR = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Accepts a named color or a hex value with or without '#'. Returns null when invalid. */
export function resolveColor(input: string): string | null {
  const value = input.trim().toLowerCase()
  if (value in NAMED_COLORS) return NAMED_COLORS[value as keyof typeof NAMED_COLORS]
  const match = HEX_COLOR.exec(value)
  return match ? `#${match[1]}` : null
}

/** Bright backgrounds get dark text so it stays readable. */
export function isBright(hex: string) {
  let digits = hex.slice(1)
  if (digits.length === 3) digits = [...digits].map((d) => d + d).join('')
  const r = parseInt(digits.slice(0, 2), 16)
  const g = parseInt(digits.slice(2, 4), 16)
  const b = parseInt(digits.slice(4, 6), 16)
  // YIQ perceived brightness
  return (r * 299 + g * 587 + b * 114) / 1000 >= 160
}
