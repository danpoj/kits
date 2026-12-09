import type { Profile } from './data'
import { escapeXml } from './text'

// ─── Pixel pet ─────────────────────────────────────────────────────────────────
// A chunky little duck that lives in the card's footer and grows with the month's contributions, starting over
// as an egg on the 1st. It walks the footer in pixel steps with its level over its head, now and then says something,
// and once it has wings it sometimes lifts one to slip on a pair of sunglasses.

/** Levels from egg to the coolest duck; `min` is the month's contributions needed to reach each. */
export const PET_STAGES = [
  { name: 'Egg', min: 0 },
  { name: 'Hatchling', min: 1 },
  { name: 'Duckling', min: 10 },
  { name: 'Duck', min: 30 },
  { name: 'Cool Duck', min: 60 },
] as const

export type PetMood = 'happy' | 'calm' | 'asleep'

export type PetState = {
  stage: number
  /** Contributions so far this month. */
  count: number
  /** Contributions still needed for the next level; null at the top. */
  toNext: number | null
  /** Share of the way from this level to the next, 0–1; 1 at the top. */
  progress: number
  mood: PetMood
  /** The month it is counting, as JAN, FEB, ... */
  month: string
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

const DAY = 24 * 60 * 60 * 1000

/**
 * Reads the pet off the calendar as of `now`, so a cached profile still ages: the month rolls over and an idle
 * pet falls asleep without fetching again. Calendar dates are UTC days.
 */
export function petState(calendar: Profile['calendar'], now: Date): PetState {
  const month = now.toISOString().slice(0, 7)
  const count = calendar.filter((d) => d.date.startsWith(month)).reduce((sum, d) => sum + d.count, 0)
  const stage = PET_STAGES.findLastIndex((s) => count >= s.min)
  const next = PET_STAGES[stage + 1]
  const floor = PET_STAGES[stage].min
  const progress = next ? (count - floor) / (next.min - floor) : 1

  // Today often has nothing yet, so it doesn't count against the pet: active yesterday still means happy.
  const today = Date.parse(now.toISOString().slice(0, 10))
  const last = calendar.findLast((d) => d.count > 0)
  const idle = last ? Math.round((today - Date.parse(last.date)) / DAY) : Infinity
  const mood: PetMood = idle <= 1 ? 'happy' : idle <= 3 ? 'calm' : 'asleep'

  return { stage, count, toNext: next ? next.min - count : null, progress, mood, month: MONTHS[now.getUTCMonth()] }
}

// ─── Sprites ───────────────────────────────────────────────────────────────────
// Drawn facing right in flat, chunky pixels with no outline. Keys: h lit, b body, s shade, d wing, k beak,
// K beak underside, f feet, e eye, x shell, z shell shade, a shell spot, g sunglasses, q glint. Legs come in
// three frames: standing, and two strides that alternate. Ducks with wings also carry the raised wing and the
// sunglasses as overlays on the same rows as the body.

type Sprite = {
  body: string[]
  legs?: { still: string[]; a: string[]; b: string[] }
  raise?: string[]
  shades?: string[]
}

const EGG: Sprite = {
  body: ['..xxx..', '.xxxax.', 'xxaxxxx', 'xxxxxax', 'xaxxxxz', 'xxxxxzz', '.zxxzz.', '..zzz..'],
}

const HATCHLING: Sprite = {
  body: ['..hhh...', '.hhhhh..', '.bbbebk.', '.bbbbkk.', 'x.xbbx.x', 'xxxxxxxx', 'xxaxxxxz', '.zxxxxz.', '..zzzz..'],
}

const DUCKLING: Sprite = {
  body: [
    '....hhh..',
    '...hhhhh.',
    '...bbbebk',
    'h..bbbbkk',
    'hhbbbbbb.',
    'bbbbddbb.',
    'bbbdddbbs',
    '.sbbbbbs.',
    '..sssss..',
  ],
  legs: { still: ['..ff.ff..'], a: ['.ff...ff.'], b: ['...fff...'] },
  raise: ['', '', '', '......d..', '.....d...', '....d....'],
  shades: ['', '', '...ggqgg.'],
}

const DUCK_BODY = [
  '......hhhh..',
  '.....hhhhhh.',
  '.....bbbebb.',
  '.....bbbbbkk',
  'h....bbbbbK.',
  'hh..hbbbbbb.',
  'bbhhbbbbbbb.',
  'bbbbbddbbbb.',
  'bbbbdddbbbs.',
  '.sbbbbbbbss.',
  '..ssssssss..',
]
const DUCK_LEGS = { still: ['...ff.ff....'], a: ['..ff...ff...'], b: ['....ffff....'] }
const DUCK_RAISE = ['', '', '', '', '.......d....', '......dd....', '.....dd.....']
const DUCK_SHADES = ['', '', '.....ggqgg..', '.......gg...']

const DUCK: Sprite = { body: DUCK_BODY, legs: DUCK_LEGS, raise: DUCK_RAISE, shades: DUCK_SHADES }

/** The top form wears a little tuft; everything below it moves down two rows. */
const TUFT = ['........h...', '.......hh...']
const COOL: Sprite = {
  body: [...TUFT, ...DUCK_BODY],
  legs: DUCK_LEGS,
  raise: ['', '', ...DUCK_RAISE],
  shades: ['', '', ...DUCK_SHADES],
}

const SPRITES = [EGG, HATCHLING, DUCKLING, DUCK, COOL]

const PALETTE: Record<string, string> = {
  h: '#ffe57a',
  b: '#ffd23f',
  s: '#f0b429',
  d: '#f5a623',
  k: '#ff7b1c',
  K: '#e0560f',
  f: '#ff7b1c',
  e: '#1b1b1b',
  x: '#d8f0e8',
  z: '#a9d6c6',
  a: '#8cc2ad',
  g: '#111111',
  q: '#ffffff',
}

/** What each level says, picked at random while it rests; ducks in sunglasses say something cooler. */
const PHRASES = [
  ['...', '*wobble*', 'so warm', 'tap tap', 'soon!'],
  ['peep!', 'hi!', 'peep peep', 'mama?', 'where am i'],
  ['peep!', 'quack?', 'snack?', 'push it!', 'hehe'],
  ['quack!', 'ship it!', 'lgtm', 'bread pls', 'merge it!', 'no bugs'],
  ['QUACK!', 'ship it!', 'lgtm', 'bread pls', 'merge it!', 'no bugs', 'commit!'],
]
const COOL_PHRASES = ['cool.', 'deal with it', 'too bright', 'b-)']

/** Screen pixels per sprite pixel. */
const PX = 1.5

const r = (n: number) => Math.round(n * 100) / 100

/** Draws rows as runs of same-colored pixels; the eye and the wing come back apart so they can be animated. */
function pixels(grid: string[]) {
  const body: string[] = []
  const eyes: string[] = []
  const wing: string[] = []
  grid.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const key = row[x]
      let end = x + 1
      while (end < row.length && row[end] === key) end++
      const fill = PALETTE[key]
      if (fill) {
        const rect = `<rect x="${x * PX}" y="${y * PX}" width="${(end - x) * PX}" height="${PX}" fill="${fill}"/>`
        ;(key === 'e' ? eyes : key === 'd' ? wing : body).push(rect)
      }
      x = end
    }
  })
  return { body: body.join(''), eyes: eyes.join(''), wing: wing.join('') }
}

/** One frame of the pet: body, a blinking eye, and a wing that hides while the raised one shows. */
function drawFrame(grid: string[], blink: boolean, wingClass: string) {
  const { body, eyes, wing } = pixels(grid)
  return (
    body +
    (blink ? `<g class="pt-blink">${eyes}</g>` : eyes) +
    (wing && wingClass ? `<g class="${wingClass}">${wing}</g>` : wing)
  )
}

// ─── Overlays ──────────────────────────────────────────────────────────────────

const FONT = 8
/** Mono glyphs are 0.6em wide. */
const textWidth = (text: string) => [...text].length * FONT * 0.6

/** "Lv.3", a bar of progress to the next level and the month ("JAN"), centred on `cx` with its top at `y`. */
function levelBar(state: PetState, cx: number, y: number) {
  const label = `Lv.${state.stage + 1}`
  const barWidth = 16
  const gap = 3
  const width = textWidth(label) + gap + barWidth + gap + textWidth(state.month)
  const x = r(cx - width / 2)
  const barX = r(x + textWidth(label) + gap)
  const monthX = r(barX + barWidth + gap)
  const fill = Math.round(barWidth * state.progress)
  return (
    `<text x="${x}" y="${y + 6}" class="m pt-lv">${label}</text>` +
    `<rect x="${barX}" y="${y + 2}" width="${barWidth}" height="4" class="pt-track"/>` +
    (fill ? `<rect x="${barX}" y="${y + 2}" width="${fill}" height="4" class="pt-fill"/>` : '') +
    `<text x="${monthX}" y="${y + 6}" class="m pt-lv pt-month">${state.month}</text>`
  )
}

const BUBBLE_HEIGHT = 12
const TAIL = 3

/**
 * A pixel speech bubble whose tail points down at `tailX`, with its bottom edge at `bottom`. `left` places the
 * bubble itself, so it can shift to stay on the card while the tail stays over the pet.
 */
function bubble(text: string, left: number, bottom: number, tailX: number) {
  const width = Math.ceil(textWidth(text)) + 8
  const top = bottom - BUBBLE_HEIGHT
  const tx = Math.round(Math.min(Math.max(tailX, left + 3), left + width - 5))
  return (
    // Outline, then fill one pixel in, with the corners left out so it reads rounded.
    `<rect x="${left + 1}" y="${top}" width="${width - 2}" height="${BUBBLE_HEIGHT}" class="pt-ol"/>` +
    `<rect x="${left}" y="${top + 1}" width="${width}" height="${BUBBLE_HEIGHT - 2}" class="pt-ol"/>` +
    `<rect x="${left + 1}" y="${top + 1}" width="${width - 2}" height="${BUBBLE_HEIGHT - 2}" class="pt-bub"/>` +
    // A stepped tail: two pixels wide, then one.
    `<rect x="${tx - 1}" y="${bottom - 1}" width="4" height="2" class="pt-ol"/>` +
    `<rect x="${tx}" y="${bottom - 1}" width="2" height="1" class="pt-bub"/>` +
    `<rect x="${tx}" y="${bottom + 1}" width="2" height="${TAIL - 1}" class="pt-ol"/>` +
    `<text x="${r(left + width / 2)}" y="${top + 9}" class="m pt-say-t" text-anchor="middle">${escapeXml(text)}</text>`
  )
}

// ─── Roaming ───────────────────────────────────────────────────────────────────

/** A small seeded random source, so each user's pet keeps its own path between renders. */
function random(seed: string) {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), h | 1)
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61)
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296
  }
}

/** Length of one step, in screen pixels. */
const STEP = 3

/** Shortest and longest hop between resting spots, in screen pixels. */
const HOP = [6, 24] as const

/**
 * Resting spots between `min` and `max`: a short random walk of small hops, turning now and then and bouncing
 * off the ends, then back toward the start in hops no longer, so the last leg of the loop is short too.
 */
function wander(rand: () => number, min: number, max: number) {
  const hop = () => HOP[0] + rand() * (HOP[1] - HOP[0])
  const clamp = (x: number) => Math.round(Math.min(Math.max(x, min), max))
  const xs = [clamp(min + rand() * (max - min))]
  let dir = rand() < 0.5 ? -1 : 1
  for (let i = 0; i < 5; i++) {
    if (rand() < 0.3) dir = -dir
    const from = xs[xs.length - 1]
    const d = hop()
    if (from + dir * d < min || from + dir * d > max) dir = -dir
    xs.push(clamp(from + dir * d))
  }
  let x = xs[xs.length - 1]
  while (Math.abs(xs[0] - x) > HOP[1]) {
    x = clamp(x + Math.sign(xs[0] - x) * hop())
    xs.push(x)
  }
  return xs
}

/** Keyframes that switch a property between values at given times, held in between. */
function switches(name: string, total: number, initial: string, changes: [time: number, value: string][]) {
  const at = (t: number) => `${r((t / total) * 100)}%`
  return `@keyframes ${name}{0%{${initial}}${changes.map(([t, v]) => `${at(t)}{${v}}`).join('')}}`
}

/**
 * Where the pet walks: from `left` to `right`, feet on `ground`, on a card `width` wide. Its level bar and
 * bubbles ride above it and may reach past the top of its section, over the one before.
 */
export type PetLane = { left: number; right: number; ground: number; width: number }

/**
 * The pet as SVG plus the keyframes that walk it left and right along its lane: it rests and says something
 * (maybe putting its sunglasses on), takes a short hop to the next of a handful of spots, turning to face the
 * way it goes, and loops. A sleeping pet stays put.
 */
export function drawPet(state: PetState, seed: string, lane: PetLane, animate: boolean) {
  const { width, ground } = lane
  const sprite = SPRITES[state.stage]
  const asleep = state.mood === 'asleep' && state.stage > 0
  const rand = random(seed)
  const phrases = PHRASES[state.stage]
  const pick = (list = phrases) => list[Math.floor(rand() * list.length)]

  // Closed eyes are a short line in the shade color.
  const body = asleep ? sprite.body.map((row) => row.replaceAll('e', 's')) : sprite.body
  const frame = (legs?: string[]) => (legs ? [...body, ...legs] : body)
  const still = frame(sprite.legs?.still)
  const w = still[0].length * PX
  const h = still.length * PX
  const blink = animate && !asleep && state.stage > 0
  const cool = animate && !asleep && !!sprite.raise

  // The level bar and a speech bubble ride above the pet; every spot stands on the same line.
  const barTop = -10
  const bubbleBottom = barTop - 2
  const room = Math.max(lane.right - lane.left - w, 0)
  const spots = wander(rand, lane.left, lane.left + room).map((x) => ({ x, y: ground - h }))
  const level = levelBar(state, w / 2, barTop)

  /** A bubble for a pet standing at `spot`, shifted to stay on the card. */
  const say = (text: string, spot: { x: number }) => {
    const bw = Math.ceil(textWidth(text)) + 8
    const left = Math.round(Math.min(Math.max(spot.x + w / 2 - bw / 2, 2), width - bw - 2)) - spot.x
    return bubble(text, left, bubbleBottom, w / 2 - 1)
  }

  const shadow = `<rect x="${r(w * 0.15)}" y="${h - 2}" width="${r(w * 0.7)}" height="3" class="pt-shadow"/>`
  const name = `${PET_STAGES[state.stage].name}, level ${state.stage + 1}: ${state.count} ${state.count === 1 ? 'contribution' : 'contributions'} this month`
  const title = `<title>${escapeXml(name)}</title>`

  if (!animate || asleep) {
    // A sleeping pet settles in the middle of its lane.
    const spot = asleep ? { x: Math.round((lane.left + lane.right - w) / 2), y: ground - h } : spots[0]
    const figure = `<g class="${asleep && animate ? 'pt-breathe' : ''}">${drawFrame(still, false, '')}</g>`
    const svg =
      `<g transform="translate(${spot.x} ${spot.y})" shape-rendering="crispEdges">${title}${shadow}${figure}${level}` +
      `${say(asleep ? 'zzz...' : pick(), spot)}</g>`
    return { svg, css: '' }
  }

  // Resting shows the standing frame, which breathes and can put sunglasses on; walking alternates two
  // strides, the second a pixel higher so each step bobs. Without legs it hops instead.
  const wingClass = cool ? 'pt-wing' : ''
  const overlays = cool
    ? `<g class="pt-raise">${pixels(sprite.raise!).wing}</g><g class="pt-shades">${pixels(sprite.shades!).body}</g>`
    : ''
  const lift = sprite.legs ? 1 : PX
  const pace = state.mood === 'happy' ? 0.18 : 0.28
  const figure =
    `<g class="pt-face">` +
    `<g class="pt-still"><g class="pt-breathe">${drawFrame(still, blink, wingClass)}${overlays}</g></g>` +
    `<g class="pt-walk"><g class="pt-step">${drawFrame(frame(sprite.legs?.a), blink, wingClass)}</g>` +
    `<g class="pt-step pt-step-b" transform="translate(0 -${lift})">${drawFrame(frame(sprite.legs?.b), blink, wingClass)}</g></g>` +
    `</g>`

  // Timeline: rest at a spot, say something (maybe with sunglasses on), step to the next, and loop.
  const [restMin, restMax] = state.mood === 'happy' ? [2, 3.4] : [2.8, 4.6]
  const coolChance = state.stage === PET_STAGES.length - 1 ? 0.6 : 0.35
  let said = ''
  const plan = spots.map((from, i) => {
    const to = spots[(i + 1) % spots.length]
    const steps = Math.max(Math.round(Math.hypot(to.x - from.x, to.y - from.y) / STEP), 1)
    const shades = cool && rand() < coolChance
    // It says something at every stop, never the same line twice in a row.
    const list = (shades ? COOL_PHRASES : phrases).filter((p) => p !== said)
    const text = (said = pick(list))
    return { from, to, steps, walk: steps * pace, rest: restMin + rand() * (restMax - restMin), text, shades }
  })
  const total = plan.reduce((sum, l) => sum + l.rest + l.walk, 0)
  const pct = (t: number) => `${r((t / total) * 100)}%`

  const move: string[] = []
  const face: [number, string][] = []
  const walking: [number, string][] = []
  const resting: [number, string][] = []
  const wing: [number, string][] = []
  const raise: [number, string][] = []
  const shades: [number, string][] = []
  const bubbles: string[] = []
  const bubbleCss: string[] = []
  let t = 0
  let facing = 1
  plan.forEach((leg, i) => {
    const end = t + leg.rest
    const at = `transform:translate(${leg.from.x}px,${leg.from.y}px)`
    // Position jumps a step at a time, in time with the feet, instead of gliding.
    move.push(`${pct(t)}{${at}}`, `${pct(end)}{${at};animation-timing-function:steps(${leg.steps},end)}`)
    walking.push([t, 'opacity:0'], [end, 'opacity:1'])
    resting.push([t, 'opacity:1'], [end, 'opacity:0'])
    const dx = leg.to.x - leg.from.x
    if (Math.abs(dx) > 2) facing = dx < 0 ? -1 : 1
    face.push([end, `transform:scaleX(${facing})`])

    if (leg.shades) {
      // Wing up to the face, glasses on, wing down; then the same to take them off before walking on.
      const on = t + 0.35
      const off = end - 0.45
      raise.push([on - 0.3, 'opacity:1'], [on + 0.1, 'opacity:0'], [off, 'opacity:1'], [off + 0.35, 'opacity:0'])
      wing.push([on - 0.3, 'opacity:0'], [on + 0.1, 'opacity:1'], [off, 'opacity:0'], [off + 0.35, 'opacity:1'])
      shades.push([on, 'opacity:1'], [off + 0.2, 'opacity:0'])
    }
    // Bubbles are drawn in the pet's frame at the spot it says them from, and only show while it rests there.
    const from = t + (leg.shades ? 0.6 : 0.15)
    bubbles.push(`<g class="pt-say pt-say-${i}">${say(leg.text, leg.from)}</g>`)
    bubbleCss.push(
      `.pt-say-${i}{animation:pt-say-${i} ${r(total)}s steps(1,end) infinite}` +
        `@keyframes pt-say-${i}{0%{opacity:0}${pct(from)}{opacity:1}${pct(end - 0.1)}{opacity:0}}`
    )
    t = end + leg.walk
  })
  move.push(`100%{transform:translate(${spots[0].x}px,${spots[0].y}px)}`)

  const T = `${r(total)}s`
  const loop = (cls: string, keyframes: string) => `.${cls}{animation:${cls} ${T} steps(1,end) infinite}${keyframes}`
  const css = [
    `.pt-move{animation:pt-move ${T} linear infinite}@keyframes pt-move{${move.join('')}}`,
    // Before its first walk it still faces the way it ended the last loop, so the seam doesn't jump.
    `.pt-face{transform-box:fill-box;transform-origin:50% 50%}`,
    loop('pt-face', switches('pt-face', total, `transform:scaleX(${facing})`, face)),
    loop('pt-walk', switches('pt-walk', total, 'opacity:0', walking)),
    loop('pt-still', switches('pt-still', total, 'opacity:1', resting)),
    `.pt-step{animation:pt-step ${pace * 2}s steps(1,end) infinite}.pt-step-b{animation-delay:-${pace}s}`,
    cool ? loop('pt-wing', switches('pt-wing', total, 'opacity:1', wing)) : '',
    cool ? loop('pt-raise', switches('pt-raise', total, 'opacity:0', raise)) : '',
    cool ? loop('pt-shades', switches('pt-shades', total, 'opacity:0', shades)) : '',
    ...bubbleCss,
  ].join('')

  // The attribute is where it stands when motion is reduced and the animation is off.
  const home = `translate(${spots[0].x} ${spots[0].y})`
  const svg =
    `<g class="pt-move" transform="${home}" shape-rendering="crispEdges">` +
    `${title}${shadow}${figure}${level}${bubbles.join('')}</g>`
  return { svg, css }
}

export const PET_STYLES = [
  `.pt-shadow{fill:#000;fill-opacity:.2}`,
  `.pt-lv{font-size:${FONT}px;font-weight:700;fill:var(--fg)}.pt-month{fill-opacity:.6}.pt-track{fill:var(--fg);fill-opacity:.18}.pt-fill{fill:#7bd389}`,
  `.pt-ol{fill:#3a3346}.pt-bub{fill:#ffffff}.pt-say-t{font-size:${FONT}px;font-weight:700;fill:#2b2236}`,
  `.pt-say,.pt-raise,.pt-shades{opacity:0}`,
  `@keyframes pt-step{0%{opacity:1}50%{opacity:0}}`,
  `.pt-breathe{transform-box:fill-box;transform-origin:50% 100%;animation:pt-breathe 1.8s ease-in-out infinite}`,
  `@keyframes pt-breathe{50%{transform:scale(1.03,.96)}}`,
  `.pt-blink{transform-box:fill-box;transform-origin:50% 50%;animation:pt-blink 4s infinite}`,
  `@keyframes pt-blink{0%,90%,96%,100%{transform:scaleY(1)}93%{transform:scaleY(.1)}}`,
  `@media (prefers-reduced-motion:reduce){.pt-move,.pt-face,.pt-walk,.pt-still,.pt-step,.pt-breathe,.pt-blink,.pt-say,.pt-wing,.pt-raise,.pt-shades{animation:none}.pt-walk{opacity:0}}`,
].join('')
