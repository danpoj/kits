import { SITE_HOST } from '@/lib/site'

import { formatCount } from '../format'
import type { Profile } from './data'
import { DEFAULT_FONT, FONTS, type FontKey } from './fonts'
import { pixelIcon } from './icons'
import { drawPet, PET_STYLES, petState } from './pet'
import type { CardOptions } from './schema'
import { STATS, type StatKey } from './stats'
import { escapeXml, measureText } from './text'

const FALLBACKS = {
  'sans-serif': `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`,
  serif: `Georgia,'Times New Roman',serif`,
  monospace: `'SF Mono',ui-monospace,Menlo,Consolas,monospace`,
}
const MONO = `'Geist Mono','JetBrains Mono','SF Mono',ui-monospace,Menlo,Consolas,monospace`

const PALETTES = {
  dark: { bg: '#0a0a0a', fg: '#fafafa' },
  light: { bg: '#ffffff', fg: '#0a0a0a' },
}

const PAD = 24
/** Row height per stat layout. */
const STAT_HEIGHT = { stacked: 80, inline: 48 }
const LETTER_SPACING = 0.02
/** Stat icons are 7×7 pixel art drawn at 2px a pixel, then a gap before the label. */
const ICON_PX = 2
const ICON_SIZE = 7 * ICON_PX
const ICON_GAP = 6
/** Header note: font size, line height, the narrowest it gets, and the gap to the name beside it. */
const NOTE_SIZE = 13
const NOTE_LINE = 18
const NOTE_MIN = 140
const NOTE_GAP = 24

const r = (n: number) => Math.round(n * 100) / 100

// ─── Text fitting ──────────────────────────────────────────────────────────────
// SVG served through <img> can't measure text, so widths are estimated: the main font's from the Verdana
// table scaled to that font, which errs on the side of truncating a little early.

/** Monospace glyphs are 0.6em, plus the letter spacing used on labels. */
const monoWidth = (text: string, size: number, spacing = LETTER_SPACING) => [...text].length * size * (0.6 + spacing)

/** Width of text in the card's main font. */
function sansWidth(text: string, size: number, font: FontKey) {
  const { width } = FONTS[font]
  return width === 'mono' ? monoWidth(text, size, 0) : measureText(text, size) * width
}

function fit(text: string, max: number, width: (s: string) => number) {
  if (width(text) <= max) return text
  const chars = [...text]
  while (chars.length > 1 && width(chars.join('') + '…') > max) chars.pop()
  return chars.join('').trimEnd() + '…'
}

/**
 * Breaks text into lines no wider than `max`: at spaces where it can, inside a word only when the word
 * alone is too wide. Line breaks in the text are kept.
 */
function wrap(text: string, max: number, width: (s: string) => number) {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const joined = line ? `${line} ${word}` : word
      if (width(joined) <= max) {
        line = joined
        continue
      }
      if (line) lines.push(line)
      line = ''
      for (const char of word) {
        if (line && width(line + char) > max) {
          lines.push(line)
          line = ''
        }
        line += char
      }
    }
    lines.push(line)
  }
  return lines
}

// ─── Pieces ────────────────────────────────────────────────────────────────────

function text(x: number, y: number, cls: string, content: string, extra = '') {
  return `<text x="${r(x)}" y="${r(y)}" class="${cls}"${extra}>${escapeXml(content)}</text>`
}

/** A stat label. A mono `·` fills a whole cell, so its neighbours are pulled in to sit flush against it. */
function statLabel(x: number, y: number, content: string) {
  const [head, ...rest] = content.split('·')
  const body =
    escapeXml(head) + rest.map((p) => `<tspan dx="-2">·</tspan><tspan dx="-2">${escapeXml(p)}</tspan>`).join('')
  return `<text x="${r(x)}" y="${r(y)}" class="m mu label">${body}</text>`
}

function hline(y: number, width: number) {
  return `<line x1="0" y1="${r(y) + 0.5}" x2="${width}" y2="${r(y) + 0.5}" class="ln"/>`
}

function vline(x: number, y1: number, y2: number) {
  return `<line x1="${r(x) + 0.5}" y1="${r(y1)}" x2="${r(x) + 0.5}" y2="${r(y2)}" class="ln"/>`
}

/** A stat's pixel icon, vertically centred on a label whose baseline is at `baseline`. */
function statIcon(key: StatKey, x: number, baseline: number) {
  return `<g class="ic" shape-rendering="crispEdges">${pixelIcon(key, Math.round(x), baseline - 11, ICON_PX)}</g>`
}

/** Fade-in wrapper; `delay` staggers sections when animation is on. */
function group(content: string, animate: boolean, delay: number) {
  if (!animate) return `<g>${content}</g>`
  return `<g class="a" style="animation-delay:${delay}ms">${content}</g>`
}

function formatStat(key: StatKey, profile: Profile, format: CardOptions['format']) {
  if (key === 'joined') return String(new Date(profile.createdAt).getUTCFullYear())
  const n = profile.stats[key]
  return format === 'compact' ? formatCount(n) : n.toLocaleString('en-US')
}

/** `cols` is a maximum: fewer stats than columns share the row instead of leaving cells empty. */
function columnsFor(count: number, o: CardOptions) {
  return Math.max(Math.min(o.cols, count), 1)
}

type Section = { svg: string; height: number }

function header(profile: Profile, o: CardOptions, width: number): Section {
  const avatarSize = 48
  const textX = o.avatar && profile.avatar ? PAD + avatarSize + 16 : PAD
  const room = width - textX - PAD
  const fullName = profile.name || profile.login
  const fullSub = [`@${profile.login}`, profile.location].filter(Boolean).join(' · ')

  // The note takes all the room the name and handle leave on the right, wrapping onto as many lines as
  // it needs. Only a very long name gives up width, so the note keeps at least NOTE_MIN.
  let textMax = room
  let noteLines: string[] = []
  if (o.note) {
    const left = Math.max(sansWidth(fullName, 18, o.font), monoWidth(fullSub, 11, 0))
    textMax = Math.min(left, room - NOTE_MIN - NOTE_GAP)
    noteLines = wrap(o.note, room - textMax - NOTE_GAP, (s) => sansWidth(s, NOTE_SIZE, o.font))
  }

  const parts: string[] = []
  if (o.avatar && profile.avatar) {
    parts.push(
      `<image x="${PAD}" y="${PAD}" width="${avatarSize}" height="${avatarSize}" href="${profile.avatar}" preserveAspectRatio="xMidYMid slice"/>`,
      `<rect x="${PAD + 0.5}" y="${PAD + 0.5}" width="${avatarSize - 1}" height="${avatarSize - 1}" class="ln" fill="none"/>`
    )
  }

  const name = fit(fullName, textMax, (s) => sansWidth(s, 18, o.font))
  const sub = fit(fullSub, textMax, (s) => monoWidth(s, 11, 0))
  parts.push(text(textX, PAD + 21, 's fg name', name), text(textX, PAD + 41, 'm mu sub', sub))

  // Centred on the avatar while it fits beside it; taller notes start at the top and grow the header.
  let bottom = PAD + avatarSize
  if (noteLines.length) {
    const spread = (noteLines.length - 1) * NOTE_LINE
    const first = Math.max(PAD + 12, PAD + avatarSize / 2 + 4.5 - spread / 2)
    noteLines.forEach((line, i) =>
      parts.push(text(width - PAD, first + i * NOTE_LINE, 's mu note', line, ' text-anchor="end"'))
    )
    bottom = Math.max(bottom, first + spread + 4)
  }

  return { svg: parts.join(''), height: bottom + PAD }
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
  const iconRoom = o.icons ? ICON_SIZE + ICON_GAP : 0
  const parts: string[] = []

  o.stats.forEach((key, i) => {
    const x = (i % cols) * cellWidth
    const y = Math.floor(i / cols) * height
    const value = formatStat(key, profile, o.format)

    let cell: string
    if (o.layout === 'inline') {
      // Label on the left, value pinned to the right edge; the label gives way when space runs out.
      const valueWidth = sansWidth(value, 14, o.font)
      const label = fit(STATS[key].label, room - iconRoom - valueWidth - 12, (s) => monoWidth(s, 10))
      cell =
        (o.icons ? statIcon(key, x + inset, y + 29) : '') +
        statLabel(x + inset + iconRoom, y + 29, label) +
        `<text x="${r(x + cellWidth - inset)}" y="${y + 29}" class="s fg value-inline" text-anchor="end">${escapeXml(value)}</text>`
    } else {
      const label = fit(STATS[key].label, room - iconRoom, (s) => monoWidth(s, 10))
      cell =
        (o.icons ? statIcon(key, x + inset, y + 28) : '') +
        statLabel(x + inset + iconRoom, y + 28, label) +
        `<text x="${r(x + inset)}" y="${y + 61}" class="s fg value">${escapeXml(value)}</text>`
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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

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
  const totalText = `${o.format === 'compact' ? formatCount(total) : total.toLocaleString('en-US')} In The Last Year`

  const parts: string[] = [
    text(PAD, 28, 'm mu label', 'Contributions'),
    text(width - PAD, 28, 'm sb label', totalText, ' text-anchor="end"'),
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

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/**
 * Contributions over the last year summed by weekday, as a narrow run of touching bars (Sunday first, like the graph),
 * with a few highlights from the same calendar beside it. The busiest weekday is drawn in full accent.
 */
function rhythm(profile: Profile, o: CardOptions, width: number, animate: boolean): Section {
  const days = profile.calendar
  const totals = WEEKDAYS.map(() => 0)
  const months = new Map<string, number>()
  let busiest = days[0]
  let active = 0
  for (const day of days) {
    totals[new Date(`${day.date}T00:00:00Z`).getUTCDay()] += day.count
    months.set(day.date.slice(0, 7), (months.get(day.date.slice(0, 7)) ?? 0) + day.count)
    if (day.count > busiest.count) busiest = day
    if (day.count > 0) active++
  }
  const sum = totals.reduce((a, b) => a + b, 0)
  const max = Math.max(...totals)
  const peak = totals.indexOf(max)
  const [bestMonth, bestMonthCount] = [...months].reduce((best, m) => (m[1] > best[1] ? m : best))
  const monthName = (date: string) => MONTHS[Number(date.slice(5, 7)) - 1]
  const dayCount = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'day' : 'days'}`

  // Bars: touching, separated only by a hairline gap.
  const barWidth = 18
  const barGap = 2
  const barMax = 76
  const top = 44
  const base = top + barMax
  const chartWidth = 7 * (barWidth + barGap) - barGap
  const parts: string[] = [text(PAD, 28, 'm mu label', 'Weekly Rhythm')]
  totals.forEach((count, i) => {
    const x = PAD + i * (barWidth + barGap)
    const h = max > 0 ? Math.max((count / max) * barMax, count > 0 ? 2 : 0) : 0
    const hot = max > 0 && count === max
    const title = `<title>${count.toLocaleString('en-US')} on ${WEEKDAYS[i]}s</title>`
    // A faint track shows the full height, so a short bar still reads as part of the run.
    const track = `<rect x="${x}" y="${top}" width="${barWidth}" height="${barMax}" class="l0">${title}</rect>`
    const bar = h
      ? `<rect x="${x}" y="${r(base - h)}" width="${barWidth}" height="${r(h)}" class="${hot ? 'l4' : 'l2'}${animate ? ' rise' : ''}"${animate ? ` style="animation-delay:${300 + i * 60}ms"` : ''}>${title}</rect>`
      : ''
    const label = text(
      x + barWidth / 2,
      base + 16,
      `m ${hot ? 'mu' : 'sb'} month`,
      WEEKDAYS[i][0],
      ' text-anchor="middle"'
    )
    parts.push(track + bar + group(label, animate, 250 + i * 40))
  })

  // Highlights: label on the left, value pinned to the right edge.
  const split = PAD + chartWidth + PAD
  const left = split + PAD
  const height = base + 36
  parts.push(
    vline(split, 0, height),
    text(left, 28, 'm mu label', 'Highlights'),
    text(width - PAD, 28, 'm sb label', 'Last Year', ' text-anchor="end"')
  )
  const none = '—'
  const facts: [label: string, value: string][] = [
    ['peak weekday', sum ? WEEKDAYS[peak].slice(0, 3) : none],
    ['peak day', busiest.count ? `${monthName(busiest.date)} ${Number(busiest.date.slice(8))}` : none],
    ['peak month', bestMonthCount ? monthName(bestMonth) : none],
    ['active days', dayCount(active)],
  ]
  const room = width - PAD - left
  // Rows spread over the bar's height, so the last one sits on the bars' baseline.
  facts.forEach(([label, value], i) => {
    const y = top + 12 + i * 21
    const valueWidth = sansWidth(value, 12, o.font)
    parts.push(
      group(
        text(
          left,
          y,
          'm sb label',
          fit(label, room - valueWidth - 12, (s) => monoWidth(s, 10))
        ) + text(width - PAD, y, 's fg lang', value, ' text-anchor="end"'),
        animate,
        350 + i * 50
      )
    )
  })

  return { svg: parts.join(''), height }
}

function languages(profile: Profile, o: CardOptions, width: number, animate: boolean): Section {
  const all = profile.languages
  const total = all.reduce((sum, l) => sum + l.size, 0)
  const shown = all.slice(0, o.langs)
  const rest = total - shown.reduce((sum, l) => sum + l.size, 0)
  const items = rest > 0 ? [...shown, { name: 'Other', color: '#858585', size: rest }] : shown

  const parts: string[] = [
    text(PAD, 28, 'm mu label', 'Top Languages'),
    text(width - PAD, 28, 'm sb label', 'By Code Size', ' text-anchor="end"'),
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
            fit(lang.name, nameMax, (s) => sansWidth(s, 12, o.font))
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

/** Credits kits; the footer option turns it off. */
function footer(width: number): Section {
  return { svg: text(width - PAD, 23, 'm sb foot', SITE_HOST, ' text-anchor="end"'), height: 36 }
}

/**
 * The footer with the pet walking along it, left of the credit (or across the whole card when the footer is off).
 * Returns the section and the pet's per-card CSS.
 */
function petFooter(profile: Profile, width: number, credit: boolean, animate: boolean) {
  const ground = 30
  const right = credit ? width - PAD - monoWidth(SITE_HOST, 9) - 16 : width - PAD
  const lane = { left: PAD, right, ground, width }
  const pet = drawPet(petState(profile.calendar, new Date()), profile.login, lane, animate)
  // The credit sits on the pet's ground line.
  const host = credit ? text(width - PAD, ground - 2, 'm sb foot', SITE_HOST, ' text-anchor="end"') : ''
  return { section: { svg: host + pet.svg, height: ground + 10 }, css: PET_STYLES + pet.css }
}

// ─── Frame ─────────────────────────────────────────────────────────────────────

function styles(o: CardOptions, fontFaces: string, extra: string) {
  const p = PALETTES[o.theme]
  const font = FONTS[o.font]
  const vars = `svg{--bg:${o.bg ?? p.bg};--fg:${o.text ?? p.fg};--accent:${o.accent ?? o.text ?? p.fg};}`
  // Lines and muted text are derived from the foreground so custom colors stay coherent.
  const line = o.border ? `stroke:${o.border}` : 'stroke:var(--fg);stroke-opacity:.14'
  return [
    fontFaces,
    vars,
    `.s{font-family:'${font.family}',${FALLBACKS[font.fallback]};font-variant-ligatures:none}.m{font-family:${MONO}}`,
    `.fg{fill:var(--fg)}.mu{fill:var(--fg);fill-opacity:.62}.sb{fill:var(--fg);fill-opacity:.42}`,
    `.ln{${line};stroke-width:1;shape-rendering:crispEdges}`,
    `.bg{fill:var(--bg)}`,
    // Icons pick up the accent when one is set, otherwise they sit at the muted label color.
    o.accent ? `.ic{fill:var(--accent)}` : `.ic{fill:var(--fg);opacity:.62}`,
    `.name{font-size:18px;font-weight:600;letter-spacing:-.01em}`,
    `.sub{font-size:11px}.note{font-size:${NOTE_SIZE}px}`,
    `.label{font-size:10px;letter-spacing:${LETTER_SPACING}em}`,
    `.value{font-size:26px;font-weight:500;letter-spacing:-.025em;font-variant-numeric:tabular-nums}`,
    `.value-inline{font-size:14px;font-weight:500;letter-spacing:-.01em;font-variant-numeric:tabular-nums}`,
    `.month{font-size:9px;letter-spacing:${LETTER_SPACING}em}.foot{font-size:9px;letter-spacing:${LETTER_SPACING}em}`,
    `.lang{font-size:12px}.pct{font-size:10px;font-variant-numeric:tabular-nums}`,
    `.l0{fill:var(--fg);fill-opacity:.07}.l1{fill:var(--accent);fill-opacity:.28}.l2{fill:var(--accent);fill-opacity:.5}.l3{fill:var(--accent);fill-opacity:.75}.l4{fill:var(--accent)}`,
    `.a{animation:fade .6s ease-out both}@keyframes fade{from{opacity:0}to{opacity:1}}`,
    `.grow{transform-box:fill-box;transform-origin:left;animation:grow .9s cubic-bezier(.2,.7,.2,1) .3s both}@keyframes grow{from{transform:scaleX(0)}}`,
    `.rise{transform-box:fill-box;transform-origin:bottom;animation:rise .7s cubic-bezier(.2,.7,.2,1) both}@keyframes rise{from{transform:scaleY(0)}}`,
    `@media (prefers-reduced-motion:reduce){.a,.grow,.rise{animation:none}}`,
    extra,
  ].join('')
}

/** `css` adds rules for this card alone, such as the pet's path. */
function frame(
  o: CardOptions,
  width: number,
  height: number,
  label: string,
  body: string,
  fontFaces: string,
  css = ''
) {
  const hatch =
    '<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
    '<line x1="0" y1="0" x2="0" y2="6" class="ln"/></pattern>'
  const border = o.hideBorder
    ? `<rect width="${width}" height="${height}" class="bg"/>`
    : `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" class="bg ln"/>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}">`,
    `<title>${escapeXml(label)}</title>`,
    `<style>${styles(o, fontFaces, css)}</style>`,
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

/** `fontFaces` carries the main font inline (see `getFontFaces`); without it the card uses fallback fonts. */
export function renderCard(profile: Profile, o: CardOptions, fontFaces = '') {
  const width = o.width
  const animate = o.animate
  const sections: Section[] = [header(profile, o, width)]
  if (o.stats.length) sections.push(statGrid(profile, o, width, animate))
  if (o.graph && profile.calendar.length) sections.push(graph(profile, o, width, animate))
  if (o.rhythm && profile.calendar.length) sections.push(rhythm(profile, o, width, animate))
  if (o.languages && profile.languages.length) sections.push(languages(profile, o, width, animate))
  let css = ''
  if (o.pet && profile.calendar.length) {
    const pet = petFooter(profile, width, o.footer, animate)
    sections.push(pet.section)
    css = pet.css
  } else if (o.footer) sections.push(footer(width))

  const { svg, height } = stack(sections, width)
  const summary = o.stats.map((key) => `${STATS[key].label}: ${formatStat(key, profile, o.format)}`)
  const label = [`${profile.name || profile.login} (@${profile.login})`, ...summary].join(', ')
  return frame(o, width, height, label, svg, fontFaces, css)
}

/** A card-shaped error, so READMEs show the reason instead of a broken image. */
export function renderErrorCard(message: string, o: Partial<CardOptions>, login?: string, fontFaces = '') {
  const options = {
    theme: 'dark',
    width: 520,
    hideBorder: false,
    animate: false,
    font: DEFAULT_FONT,
    ...o,
  } as CardOptions
  const width = options.width
  const body =
    text(PAD, PAD + 15, 'm sb label', 'GitHub Stats · Error') +
    (login ? text(width - PAD, PAD + 15, 'm sb label', `@${login}`, ' text-anchor="end"') : '') +
    text(
      PAD,
      PAD + 50,
      's fg name',
      fit(message, width - PAD * 2, (s) => sansWidth(s, 18, options.font))
    )
  return frame(options, width, PAD * 2 + 56, `Error: ${message}`, body, fontFaces)
}
