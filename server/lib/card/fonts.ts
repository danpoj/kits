// Shared by the API and the playground, so keep this file free of server-only imports.

/**
 * Typefaces for the card's main text: the name, stat values and language names. Labels stay in Geist Mono.
 * `width` scales the Verdana metrics used to estimate text width (SVG in <img> can't measure), and errs
 * a little wide so long names truncate early rather than overflow. Monospace faces are measured per glyph.
 */
export const FONTS = {
  inter: { name: 'Inter', family: 'Inter', fallback: 'sans-serif', width: 0.92 },
  geist: { name: 'Geist', family: 'Geist', fallback: 'sans-serif', width: 0.9 },
  plex: { name: 'IBM Plex Sans', family: 'IBM Plex Sans', fallback: 'sans-serif', width: 0.9 },
  grotesk: { name: 'Space Grotesk', family: 'Space Grotesk', fallback: 'sans-serif', width: 0.94 },
  manrope: { name: 'Manrope', family: 'Manrope', fallback: 'sans-serif', width: 0.95 },
  dm: { name: 'DM Sans', family: 'DM Sans', fallback: 'sans-serif', width: 0.9 },
  sora: { name: 'Sora', family: 'Sora', fallback: 'sans-serif', width: 1 },
  newsreader: { name: 'Newsreader', family: 'Newsreader', fallback: 'serif', width: 0.82 },
  jetbrains: { name: 'JetBrains Mono', family: 'JetBrains Mono', fallback: 'monospace', width: 'mono' },
  pixel: { name: 'Pixelify Sans', family: 'Pixelify Sans', fallback: 'sans-serif', width: 0.98 },
} as const satisfies Record<string, { name: string; family: string; fallback: string; width: number | 'mono' }>

export type FontKey = keyof typeof FONTS

export const FONT_KEYS = Object.keys(FONTS) as [FontKey, ...FontKey[]]

export const DEFAULT_FONT: FontKey = 'inter'

/** The weights the card uses: language names, stat values and the name. */
export const FONT_WEIGHTS = [400, 500, 600]

/**
 * The glyphs embedded with the card: printable ASCII plus the separators the card draws. Text outside it,
 * such as a Hangul name, falls back to the viewer's own fonts.
 */
export const FONT_CHARSET = String.fromCharCode(...Array.from({ length: 95 }, (_, i) => i + 32)) + '·…'
