import { cacheLife } from 'next/cache'

import { FONT_CHARSET, FONT_WEIGHTS, FONTS, type FontKey } from './fonts'

// Google Fonts picks the file format from the user agent; a current browser's gets WOFF2, the smallest.
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

/** A Google Fonts stylesheet for the family's weights, subset to `text`. */
function googleFontsUrl(family: string, weights: number[], text: string) {
  const params = new URLSearchParams({ family: `${family}:wght@${weights.join(';')}`, text, display: 'block' })
  return `https://fonts.googleapis.com/css2?${params}`
}

const MIME: Record<string, string> = {
  woff2: 'font/woff2',
  woff: 'font/woff',
  truetype: 'font/ttf',
  opentype: 'font/otf',
}

/**
 * `@font-face` rules for a card font with the files inlined as data URIs. An SVG shown through <img>
 * (as GitHub does) can't load anything external, so the font has to travel inside the card.
 * Resolves to an empty string when Google Fonts can't be reached; the card then uses fallback fonts.
 */
export async function getFontFaces(key: FontKey): Promise<string> {
  'use cache: remote'
  const { family } = FONTS[key]
  try {
    const res = await fetch(googleFontsUrl(family, FONT_WEIGHTS, FONT_CHARSET), {
      headers: { 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`fonts.googleapis.com responded ${res.status}`)
    const css = await res.text()

    const faces = await Promise.all(
      [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(async ([, body]) => {
        const weight = Number(body.match(/font-weight:\s*(\d+)/)?.[1])
        const src = body.match(/url\((https:[^)]+)\)\s*format\(['"]?(\w+)['"]?\)/)
        if (!weight || !src) return null
        const file = await fetch(src[1])
        if (!file.ok) throw new Error(`font file responded ${file.status}`)
        const data = Buffer.from(await file.arrayBuffer()).toString('base64')
        return { weight, format: src[2], data }
      })
    )

    // A variable font comes back as the same file once per weight; embed it once, across the range.
    const files = new Map<string, { format: string; weights: number[] }>()
    for (const face of faces) {
      if (!face) continue
      const file = files.get(face.data) ?? { format: face.format, weights: [] }
      file.weights.push(face.weight)
      files.set(face.data, file)
    }
    const rules = [...files].map(([data, { format, weights }]) => {
      const range =
        Math.min(...weights) === Math.max(...weights) ? weights[0] : `${Math.min(...weights)} ${Math.max(...weights)}`
      const url = `data:${MIME[format] ?? 'font/woff2'};base64,${data}`
      return `@font-face{font-family:'${family}';font-weight:${range};src:url(${url}) format('${format}')}`
    })
    cacheLife('max')
    return rules.join('')
  } catch (error) {
    console.error(`card font "${key}":`, error)
    cacheLife('minutes')
    return ''
  }
}
