import { escapeXml } from '../badge/render'
import { measureText } from '../badge/text-width'
import { formatCount } from '../format'
import type { Profile } from './data'
import type { CardOptions } from './schema'
import { STATS, type StatKey } from './stats'

const SANS = `Inter,'Geist',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`
const MONO = `'Geist Mono','JetBrains Mono','SF Mono',ui-monospace,Menlo,Consolas,monospace`

const PALETTES = {
  dark: { bg: '#0a0a0a', fg: '#fafafa' },
  light: { bg: '#ffffff', fg: '#0a0a0a' },
}

const PAD = 24
/** Row height per stat layout. */
const STAT_HEIGHT = { stacked: 80, inline: 48 }
const LETTER_SPACING = 0.08

const r = (n: number) => Math.round(n * 100) / 100

// ─── Text fitting ──────────────────────────────────────────────────────────────
// SVG served through <img> can't measure text, so widths are estimated. The Verdana table
// overestimates Inter by ~10%, which errs on the side of truncating a little early.

const sansWidth = (text: string, size: number) => measureText(text, size) * 0.92
/** Monospace glyphs are 0.6em, plus the letter spacing used on labels. */
const monoWidth = (text: string, size: number, spacing = LETTER_SPACING) => [...text].length * size * (0.6 + spacing)

function fit(text: string, max: number, width: (s: string) => number) {
  if (width(text) <= max) return text
  const chars = [...text]
  while (chars.length > 1 && width(chars.join('') + '…') > max) chars.pop()
  return chars.join('').trimEnd() + '…'
}

/** Greedy word wrap into at most `lines` lines; the last line is truncated. */
function wrap(text: string, max: number, size: number, lines: number) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ')
  const out: string[] = []
  let line = ''
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i]
    if (sansWidth(next, size) <= max || !line) {
      line = next
      continue
    }
    out.push(line)
    line = words[i]
    if (out.length === lines - 1) {
      line = words.slice(i).join(' ')
      break
    }
  }
  if (line) out.push(line)
  return out.slice(0, lines).map((l, i) => (i === lines - 1 ? fit(l, max, (s) => sansWidth(s, size)) : l))
}

// ─── Pieces ────────────────────────────────────────────────────────────────────

function text(x: number, y: number, cls: string, content: string, extra = '') {
  return `<text x="${r(x)}" y="${r(y)}" class="${cls}"${extra}>${escapeXml(content)}</text>`
}

function hline(y: number, width: number) {
  return `<line x1="0" y1="${r(y) + 0.5}" x2="${width}" y2="${r(y) + 0.5}" class="ln"/>`
}

function vline(x: number, y1: number, y2: number) {
  return `<line x1="${r(x) + 0.5}" y1="${r(y1)}" x2="${r(x) + 0.5}" y2="${r(y2)}" class="ln"/>`
}

/** Fade-in wrapper; `delay` staggers sections when animation is on. */
function group(content: string, animate: boolean, delay: number) {
  if (!animate) return `<g>${content}</g>`
  return `<g class="a" style="animation-delay:${delay}ms">${content}</g>`
}

function formatStat(key: StatKey, profile: Profile, format: CardOptions['format']) {
  if (key === 'joined') return { value: String(new Date(profile.createdAt).getUTCFullYear()) }
  const n = profile.stats[key]
  const value = format === 'compact' ? formatCount(n) : n.toLocaleString('en-US')
  if (key === 'streak' || key === 'longest') return { value, unit: n === 1 ? 'day' : 'days' }
  return { value }
}

/**
 * With no explicit `cols`: inline rows read best in one or two columns; stacked cells pick
 * the column count that leaves the fewest empty cells (3 wins ties).
 */
function columnsFor(count: number, o: CardOptions) {
  if (o.cols) return o.cols
  if (o.layout === 'inline') return count > 1 && o.width >= 480 ? 2 : 1
  if (count <= 4) return Math.max(count, 1)
  const empty = (c: number) => (c - (count % c)) % c
  return empty(4) < empty(3) ? 4 : 3
}

type Section = { svg: string; height: number }

function header(profile: Profile, o: CardOptions, width: number): Section {
  const avatarSize = 48
  const textX = o.avatar && profile.avatar ? PAD + avatarSize + 16 : PAD
  const title = (o.title ?? 'GitHub Stats').toUpperCase()
  const since = `SINCE ${new Date(profile.createdAt).getUTCFullYear()}`
  const rightWidth = Math.max(monoWidth(title, 10), monoWidth(since, 10))
  const textMax = width - textX - PAD - rightWidth - 20

  const parts: string[] = []
  if (o.avatar && profile.avatar) {
    parts.push(
      `<image x="${PAD}" y="${PAD}" width="${avatarSize}" height="${avatarSize}" href="${profile.avatar}" preserveAspectRatio="xMidYMid slice"/>`,
      `<rect x="${PAD + 0.5}" y="${PAD + 0.5}" width="${avatarSize - 1}" height="${avatarSize - 1}" class="ln" fill="none"/>`
    )
  }

  const name = fit(profile.name || profile.login, textMax, (s) => sansWidth(s, 18))
  const sub = fit([`@${profile.login}`, profile.location].filter(Boolean).join(' · '), textMax, (s) =>
    monoWidth(s, 11, 0)
  )
  parts.push(text(textX, PAD + 21, 's fg name', name), text(textX, PAD + 41, 'm mu sub', sub))
  parts.push(
    text(width - PAD, PAD + 15, 'm sb label', title, ' text-anchor="end"'),
    text(width - PAD, PAD + 41, 'm sb label', since, ' text-anchor="end"')
  )

  let height = PAD + avatarSize + PAD
  if (o.bio && profile.bio) {
    const lines = wrap(profile.bio, width - PAD * 2, 13, 2)
    const top = PAD + avatarSize + 18
    lines.forEach((line, i) => parts.push(text(PAD, top + 13 + i * 20, 's mu bio', line)))
    height = top + lines.length * 20 + PAD - 4
  }
  return { svg: parts.join(''), height }
}

function statGrid(profile: Profile, o: CardOptions, width: number, animate: boolean): Section {
  const cols = columnsFor(o.stats.length, o)
  const rows = Math.ceil(o.stats.length / cols)
  const height = STAT_HEIGHT[o.layout]
  const cellWidth = width / cols
  const narrow = cols >= 4 || cellWidth < 140
  // Inline rows sit a little tighter to the cell edges than stacked cells.
  const inset = o.layout === 'inline' ? (narrow ? 12 : 18) : narrow ? 16 : PAD
  const room = cellWidth - inset * 2
  const parts: string[] = []

  o.stats.forEach((key, i) => {
    const x = (i % cols) * cellWidth
    const y = Math.floor(i / cols) * height
    const { value, unit } = formatStat(key, profile, o.format)
    const valueText = unit
      ? `<tspan>${escapeXml(value)}</tspan><tspan class="m sb unit" dx="5">${unit.toUpperCase()}</tspan>`
      : escapeXml(value)

    let cell: string
    if (o.layout === 'inline') {
      // Label on the left, value pinned to the right edge; the label gives way when space runs out.
      const valueWidth = sansWidth(value, 14) + (unit ? 5 + monoWidth(unit, 10) : 0)
      const label = fit(STATS[key].label.toUpperCase(), room - valueWidth - 12, (s) => monoWidth(s, 10))
      cell =
        text(x + inset, y + 29, 'm mu label', label) +
        `<text x="${r(x + cellWidth - inset)}" y="${y + 29}" class="s fg value-inline" text-anchor="end">${valueText}</text>`
    } else {
      const label = fit(STATS[key].label.toUpperCase(), room, (s) => monoWidth(s, 10))
      cell =
        text(x + inset, y + 28, 'm mu label', label) +
        `<text x="${r(x + inset)}" y="${y + 61}" class="s fg value">${valueText}</text>`
    }
    parts.push(group(cell, animate, 120 + i * 50))
  })

  // Leftover cells in the last row get a hatch instead of looking unfinished.
  for (let i = o.stats.length; i < rows * cols; i++) {
    const x = (i % cols) * cellWidth
    const y = Math.floor(i / cols) * height
    parts.push(`<rect x="${r(x)}" y="${y}" width="${r(cellWidth)}" height="${height}" fill="url(#hatch)"/>`)
  }
  for (let c = 1; c < cols; c++) parts.push(vline(c * cellWidth, 0, rows * height))
  for (let row = 1; row < rows; row++) parts.push(hline(row * height, width))

  return { svg: parts.join(''), height: rows * height }
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

function graph(profile: Profile, o: CardOptions, width: number, animate: boolean): Section {
  const days = profile.calendar
  // Columns are weeks starting on Sunday, like GitHub's own graph.
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay()
  const weeks = Math.ceil((offset + days.length) / 7)
  const step = (width - PAD * 2 + 2) / weeks
  const gap = Math.max(1, Math.min(3, step * 0.2))
  const size = step - gap
  const top = 44
  const total = profile.stats.contributions
  const totalText = `${o.format === 'compact' ? formatCount(total) : total.toLocaleString('en-US')} IN THE LAST YEAR`

  const parts: string[] = [
    text(PAD, 28, 'm mu label', 'CONTRIBUTIONS'),
    text(width - PAD, 28, 'm sb label', totalText.toUpperCase(), ' text-anchor="end"'),
  ]

  const columns: string[][] = Array.from({ length: weeks }, () => [])
  days.forEach((day, i) => {
    const slot = offset + i
    const week = Math.floor(slot / 7)
    const x = PAD + week * step
    const y = top + (slot % 7) * step
    columns[week].push(
      `<rect x="${r(x)}" y="${r(y)}" width="${r(size)}" height="${r(size)}" class="l${day.level}"><title>${day.count} on ${day.date}</title></rect>`
    )
  })
  columns.forEach((cells, week) => parts.push(group(cells.join(''), animate, 250 + week * 10)))

  // Month labels under the week each month starts in, skipping any that would collide.
  const labelY = top + 7 * step - gap + 18
  let lastX = -Infinity
  days.forEach((day, i) => {
    if (!day.date.endsWith('-01')) return
    const x = PAD + Math.floor((offset + i) / 7) * step
    if (x - lastX < monoWidth('MMM', 9) + 8 || x + monoWidth('MMM', 9) > width - PAD) return
    parts.push(text(x, labelY, 'm sb month', MONTHS[Number(day.date.slice(5, 7)) - 1]))
    lastX = x
  })

  return { svg: parts.join(''), height: labelY + 20 }
}

function languages(profile: Profile, o: CardOptions, width: number, animate: boolean): Section {
  const all = profile.languages
  const total = all.reduce((sum, l) => sum + l.size, 0)
  const shown = all.slice(0, o.langs)
  const rest = total - shown.reduce((sum, l) => sum + l.size, 0)
  const items = rest > 0 ? [...shown, { name: 'Other', color: '#858585', size: rest }] : shown

  const parts: string[] = [
    text(PAD, 28, 'm mu label', 'TOP LANGUAGES'),
    text(width - PAD, 28, 'm sb label', 'BY CODE SIZE', ' text-anchor="end"'),
  ]

  // Stacked bar with hairline gaps between segments.
  const barTop = 42
  const barWidth = width - PAD * 2
  const segments: string[] = []
  let x = PAD
  items.forEach((lang, i) => {
    const w = (lang.size / total) * barWidth
    const gap = i < items.length - 1 ? 2 : 0
    segments.push(
      `<rect x="${r(x)}" y="${barTop}" width="${r(Math.max(w - gap, 1))}" height="8" fill="${escapeXml(lang.color)}"/>`
    )
    x += w
  })
  parts.push(animate ? `<g class="grow">${segments.join('')}</g>` : segments.join(''))

  const cols = width >= 480 ? 3 : 2
  const colWidth = barWidth / cols
  const legendTop = barTop + 8 + 28
  items.forEach((lang, i) => {
    const cx = PAD + (i % cols) * colWidth
    const cy = legendTop + Math.floor(i / cols) * 22
    const pct = `${((lang.size / total) * 100).toFixed(1)}%`
    const nameMax = colWidth - 16 - monoWidth(pct, 10, 0) - 20
    parts.push(
      group(
        `<rect x="${r(cx)}" y="${cy - 8}" width="8" height="8" fill="${escapeXml(lang.color)}"/>` +
          text(
            cx + 16,
            cy,
            's fg lang',
            fit(lang.name, nameMax, (s) => sansWidth(s, 12))
          ) +
          text(cx + colWidth - 16, cy, 'm sb pct', pct, ' text-anchor="end"'),
        animate,
        400 + i * 40
      )
    )
  })

  const legendRows = Math.ceil(items.length / cols)
  return { svg: parts.join(''), height: legendTop + (legendRows - 1) * 22 + 22 }
}

function footer(profile: Profile, width: number): Section {
  const date = profile.fetchedAt.slice(0, 10)
  return {
    svg:
      text(PAD, 23, 'm sb foot', `GITHUB.COM/${profile.login.toUpperCase()}`) +
      text(width - PAD, 23, 'm sb foot', `UPDATED ${date}`, ' text-anchor="end"'),
    height: 36,
  }
}

// ─── Frame ─────────────────────────────────────────────────────────────────────

function styles(o: CardOptions) {
  const palette = (theme: keyof typeof PALETTES) => {
    const p = PALETTES[theme]
    return `--bg:${o.bg ?? p.bg};--fg:${o.text ?? p.fg};--accent:${o.accent ?? o.text ?? p.fg};`
  }
  const vars =
    o.theme === 'auto'
      ? `svg{${palette('light')}}@media (prefers-color-scheme:dark){svg{${palette('dark')}}}`
      : `svg{${palette(o.theme)}}`
  // Lines and muted text are derived from the foreground so custom colors stay coherent.
  const line = o.border ? `stroke:${o.border}` : 'stroke:var(--fg);stroke-opacity:.14'
  return [
    vars,
    `.s{font-family:${SANS}}.m{font-family:${MONO}}`,
    `.fg{fill:var(--fg)}.mu{fill:var(--fg);fill-opacity:.62}.sb{fill:var(--fg);fill-opacity:.42}`,
    `.ln{${line};stroke-width:1;shape-rendering:crispEdges}`,
    `.bg{fill:var(--bg)}`,
    `.name{font-size:18px;font-weight:600;letter-spacing:-.01em}`,
    `.sub{font-size:11px}.bio{font-size:13px}`,
    `.label{font-size:10px;letter-spacing:${LETTER_SPACING}em}`,
    `.value{font-size:26px;font-weight:500;letter-spacing:-.025em;font-variant-numeric:tabular-nums}`,
    `.value-inline{font-size:14px;font-weight:500;letter-spacing:-.01em;font-variant-numeric:tabular-nums}`,
    `.unit{font-size:10px;font-weight:400;letter-spacing:${LETTER_SPACING}em}`,
    `.month{font-size:9px;letter-spacing:${LETTER_SPACING}em}.foot{font-size:9px;letter-spacing:.1em}`,
    `.lang{font-size:12px}.pct{font-size:10px;font-variant-numeric:tabular-nums}`,
    `.l0{fill:var(--fg);fill-opacity:.07}.l1{fill:var(--accent);fill-opacity:.28}.l2{fill:var(--accent);fill-opacity:.5}.l3{fill:var(--accent);fill-opacity:.75}.l4{fill:var(--accent)}`,
    `.a{animation:fade .6s ease-out both}@keyframes fade{from{opacity:0}to{opacity:1}}`,
    `.grow{transform-box:fill-box;transform-origin:left;animation:grow .9s cubic-bezier(.2,.7,.2,1) .3s both}@keyframes grow{from{transform:scaleX(0)}}`,
    `@media (prefers-reduced-motion:reduce){.a,.grow{animation:none}}`,
  ].join('')
}

function frame(o: CardOptions, width: number, height: number, label: string, body: string) {
  const hatch =
    '<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
    '<line x1="0" y1="0" x2="0" y2="6" class="ln"/></pattern>'
  const border = o.hideBorder
    ? `<rect width="${width}" height="${height}" class="bg"/>`
    : `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" class="bg ln"/>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}">`,
    `<title>${escapeXml(label)}</title>`,
    `<style>${styles(o)}</style>`,
    `<defs>${hatch}</defs>`,
    border,
    body,
    `</svg>`,
  ].join('')
}

/** Stacks sections top to bottom with a full-width hairline between each. */
function stack(sections: Section[], width: number) {
  let y = 0
  const parts: string[] = []
  sections.forEach((section, i) => {
    if (i > 0) parts.push(hline(y, width))
    parts.push(`<g transform="translate(0 ${r(y)})">${section.svg}</g>`)
    y += section.height
  })
  return { svg: parts.join(''), height: Math.ceil(y) }
}

export function renderCard(profile: Profile, o: CardOptions) {
  const width = o.width
  const animate = o.animate
  const sections: Section[] = [header(profile, o, width)]
  if (o.stats.length) sections.push(statGrid(profile, o, width, animate))
  if (o.graph && profile.calendar.length) sections.push(graph(profile, o, width, animate))
  if (o.languages && profile.languages.length) sections.push(languages(profile, o, width, animate))
  if (o.footer) sections.push(footer(profile, width))

  const { svg, height } = stack(sections, width)
  const summary = o.stats.map((key) => `${STATS[key].label}: ${formatStat(key, profile, o.format).value}`)
  const label = [`${profile.name || profile.login} (@${profile.login})`, ...summary].join(', ')
  return frame(o, width, height, label, svg)
}

/** A card-shaped error, so READMEs show the reason instead of a broken image. */
export function renderErrorCard(message: string, o: Partial<CardOptions>, login?: string) {
  const options = {
    theme: 'dark',
    width: 520,
    hideBorder: false,
    animate: false,
    ...o,
  } as CardOptions
  const width = options.width
  const body =
    text(PAD, PAD + 15, 'm sb label', 'GITHUB STATS · ERROR') +
    (login ? text(width - PAD, PAD + 15, 'm sb label', `@${login}`.toUpperCase(), ' text-anchor="end"') : '') +
    text(
      PAD,
      PAD + 50,
      's fg name',
      fit(message, width - PAD * 2, (s) => sansWidth(s, 18))
    )
  return frame(options, width, PAD * 2 + 56, `Error: ${message}`, body)
}
