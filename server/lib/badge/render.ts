import { isBright } from './colors'
import { hasWideChars, measureText } from './text-width'

export type BadgeStyle = 'flat' | 'flat-square'

export type BadgeOptions = {
  label?: string
  message: string
  /** Resolved hex color, e.g. '#4c1' */
  color: string
  /** Resolved hex color, e.g. '#555' */
  labelColor: string
  style: BadgeStyle
}

const HEIGHT = 20
const FONT_SIZE = 11
const PADDING_X = 6
const FONT_FAMILY = 'Verdana,Geneva,DejaVu Sans,sans-serif'

export function escapeXml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function round(n: number) {
  return Math.round(n * 10) / 10
}

type Section = { text: string; color: string; x: number; width: number; textWidth: number }

function renderText({ text, color, x, width, textWidth }: Section) {
  const center = round(x + width / 2)
  // textLength pins Verdana text to the measured width. Fallback fonts (CJK, emoji) would get
  // stretched letter spacing, so they keep their natural width instead.
  const length = hasWideChars(text) ? '' : ` textLength="${round(textWidth)}"`
  const bright = isBright(color)
  const fill = bright ? '#333' : '#fff'
  const shadow = bright ? '#fff' : '#010101'
  const escaped = escapeXml(text)
  return (
    `<text x="${center}" y="15" fill="${shadow}" fill-opacity=".3"${length}>${escaped}</text>` +
    `<text x="${center}" y="14" fill="${fill}"${length}>${escaped}</text>`
  )
}

export function renderBadge({ label, message, color, labelColor, style }: BadgeOptions) {
  const sections: Section[] = []
  let x = 0

  for (const [text, fill] of [
    [label, labelColor],
    [message, color],
  ] as const) {
    if (!text) continue
    const textWidth = measureText(text, FONT_SIZE)
    const width = Math.round(textWidth + PADDING_X * 2)
    sections.push({ text, color: fill, x, width, textWidth })
    x += width
  }

  const totalWidth = x
  const title = escapeXml(label ? `${label}: ${message}` : message)
  const radius = style === 'flat' ? 3 : 0

  const gradient =
    style === 'flat'
      ? '<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>'
      : ''
  const gloss = style === 'flat' ? `<rect width="${totalWidth}" height="${HEIGHT}" fill="url(#s)"/>` : ''

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${HEIGHT}" role="img" aria-label="${title}">`,
    `<title>${title}</title>`,
    gradient,
    `<clipPath id="r"><rect width="${totalWidth}" height="${HEIGHT}" rx="${radius}" fill="#fff"/></clipPath>`,
    `<g clip-path="url(#r)">`,
    ...sections.map((s) => `<rect x="${s.x}" width="${s.width}" height="${HEIGHT}" fill="${s.color}"/>`),
    gloss,
    `</g>`,
    `<g text-anchor="middle" font-family="${FONT_FAMILY}" text-rendering="geometricPrecision" font-size="${FONT_SIZE}">`,
    ...sections.map(renderText),
    `</g>`,
    `</svg>`,
  ].join('')
}
