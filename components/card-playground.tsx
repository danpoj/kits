'use client'

/* eslint-disable @next/next/no-img-element -- the card is an SVG rendered in the browser */

import {
  IconArrowsShuffle,
  IconCheck,
  IconCopy,
  IconLayoutColumns,
  IconLayoutRows,
  IconRefresh,
  IconX,
} from '@tabler/icons-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import StickyBox from 'react-sticky-box'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group'
import { Slider } from '@/components/ui/slider'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { SITE_URL } from '@/lib/site'
import { cn } from '@/lib/utils'
import { resolveColor } from '@/server/lib/card/colors'
import type { Profile } from '@/server/lib/card/data'
import { DEFAULT_FONT, FONT_KEYS, FONTS, type FontKey } from '@/server/lib/card/fonts'
import { renderCard, renderErrorCard } from '@/server/lib/card/render'
import type { CardOptions } from '@/server/lib/card/schema'
import {
  CARD_THEMES,
  DEFAULT_STATS,
  NOTE_MAX,
  STAT_KEYS,
  STATS,
  type CardTheme,
  type StatKey,
  type StatLayout,
} from '@/server/lib/card/stats'
import type { GitHubResult } from '@/server/lib/github'

/** The mono micro-type used for labels and controls across the page. Text is written in sentence case. */
const MICRO = 'text-xs font-normal tracking-wide'
const CONTROL = 'text-xs font-normal'

/**
 * Stat rows read like toggle chips: a faint foreground tint on hover, a stronger one plus a 35% foreground border
 * when checked, and a step more when a checked row is hovered. Tints are mixed into the background rather than
 * layered as alpha, because the grid behind the rows is the border color and would show through. Hover colors are
 * important so they win over the hover background FieldLabel brings.
 */
const STAT_ROW = [
  'cursor-pointer bg-background',
  'hover:bg-[color-mix(in_oklab,var(--color-foreground)_4%,var(--color-background))]!',
  'has-data-checked:bg-[color-mix(in_oklab,var(--color-foreground)_8%,var(--color-background))]',
  'dark:has-data-checked:bg-[color-mix(in_oklab,var(--color-foreground)_8%,var(--color-background))]',
  'has-data-checked:ring-1 has-data-checked:ring-foreground/35 has-data-checked:ring-inset',
  'has-data-checked:hover:bg-[color-mix(in_oklab,var(--color-foreground)_11%,var(--color-background))]!',
].join(' ')

type Options = {
  user: string
  stats: StatKey[]
  note: string
  statGrid: boolean
  avatar: boolean
  graph: boolean
  rhythm: boolean
  languages: boolean
  pet: boolean
  footer: boolean
  theme: CardTheme
  font: FontKey
  icons: boolean
  layout: StatLayout
  cols: 1 | 2 | 3 | 4
  format: 'compact' | 'full'
  width: number
  langs: number
  accent: string
  bg: string
  text: string
  border: string
  hideBorder: boolean
  animate: boolean
}

const DEFAULTS: Options = {
  user: 'poteto',
  stats: DEFAULT_STATS,
  note: '',
  statGrid: true,
  avatar: true,
  graph: true,
  rhythm: true,
  languages: true,
  pet: true,
  footer: true,
  theme: 'dark',
  font: DEFAULT_FONT,
  icons: true,
  layout: 'stacked',
  cols: 3,
  format: 'full',
  width: 520,
  langs: 6,
  accent: '',
  bg: '',
  text: '',
  border: '',
  hideBorder: false,
  animate: true,
}

/** Card parts that turn on and off, and the panel whose chips toggle them. */
const SECTIONS = [
  { key: 'statGrid', label: 'Stats', panel: 'sections' },
  { key: 'avatar', label: 'Avatar', panel: 'appearance' },
  { key: 'graph', label: 'Contribution Graph', panel: 'sections' },
  { key: 'rhythm', label: 'Weekly Rhythm', panel: 'sections' },
  { key: 'languages', label: 'Top Languages', panel: 'sections' },
  { key: 'footer', label: 'Footer', panel: 'sections' },
  { key: 'pet', label: 'Pixel Pet', panel: 'appearance' },
] as const

const COLORS = [
  { key: 'accent', label: 'Accent', hint: 'graph' },
  { key: 'bg', label: 'Background', hint: 'bg' },
  { key: 'text', label: 'Text', hint: 'fg' },
  { key: 'border', label: 'Lines', hint: 'border' },
] as const

const rand = (min: number, max: number) => min + Math.random() * (max - min)

function hslToHex(h: number, s: number, l: number) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const channel = (n: number) => {
    const k = (n + h / 30) % 12
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

/**
 * A random palette that still reads as one: background, text and lines share a hue, tinted lightly so
 * text keeps its contrast, and the accent is a vivid color at a harmonious offset. Lightness follows the
 * theme, so a dark card stays dark.
 */
function randomColors(theme: CardTheme): Pick<Options, 'accent' | 'bg' | 'text' | 'border'> {
  const hue = rand(0, 360)
  const accentHue = (hue + [0, 30, 150, 180, 210][Math.floor(rand(0, 5))]) % 360
  const dark = theme === 'dark'
  return {
    bg: hslToHex(hue, rand(15, 40), dark ? rand(5, 10) : rand(95, 98)),
    text: hslToHex(hue, rand(10, 25), dark ? rand(90, 95) : rand(8, 14)),
    border: hslToHex(hue, rand(15, 30), dark ? rand(18, 26) : rand(80, 86)),
    accent: hslToHex(accentHue, rand(65, 90), dark ? rand(55, 66) : rand(40, 50)),
  }
}

/** Only non-default values go in the query, so links stay short. */
function buildQuery(o: Options) {
  const q = new URLSearchParams()
  const same = o.stats.length === DEFAULT_STATS.length && o.stats.every((s, i) => s === DEFAULT_STATS[i])
  if (!same) q.set('stats', o.stats.join(','))
  if (o.note.trim()) q.set('note', o.note.trim())
  for (const { key } of SECTIONS) if (o[key] !== DEFAULTS[key]) q.set(key, String(o[key]))
  if (o.theme !== DEFAULTS.theme) q.set('theme', o.theme)
  if (o.font !== DEFAULTS.font) q.set('font', o.font)
  if (!o.icons) q.set('icons', 'false')
  if (o.layout !== DEFAULTS.layout) q.set('layout', o.layout)
  if (o.cols !== DEFAULTS.cols) q.set('cols', String(o.cols))
  if (o.format !== DEFAULTS.format) q.set('format', o.format)
  if (o.width !== DEFAULTS.width) q.set('width', String(o.width))
  if (o.languages && o.langs !== DEFAULTS.langs) q.set('langs', String(o.langs))
  for (const { key } of COLORS) if (o[key]) q.set(key, o[key].replace('#', ''))
  if (o.hideBorder) q.set('hideBorder', 'true')
  if (!o.animate) q.set('animate', 'false')
  return q.toString().replaceAll('%2C', ',')
}

const userOf = (o: Options) => o.user.trim() || 'poteto'

function buildPath(o: Options) {
  const query = buildQuery(o)
  return `/api/card/github/${encodeURIComponent(userOf(o))}${query ? `?${query}` : ''}`
}

/** The playground's own path and query for this card; `parseOptions` reads it back. */
function buildPlaygroundPath(o: Options) {
  const query = buildQuery(o)
  return `/?user=${encodeURIComponent(userOf(o))}${query ? `&${query}` : ''}`
}

/** The playground preloaded with this card, so README visitors who click it can make their own. */
const buildLink = (o: Options) => `${SITE_URL}${buildPlaygroundPath(o)}`

/** Reads a link from `buildLink` back into options. Bad values fall back to the defaults. */
function parseOptions(search: string): Options {
  const q = new URLSearchParams(search)
  const o: Options = { ...DEFAULTS }
  const user = q.get('user')?.trim()
  if (user) o.user = user
  const stats = q.get('stats')
  if (stats !== null) o.stats = stats.split(',').filter((s): s is StatKey => STAT_KEYS.includes(s as StatKey))
  o.note = (q.get('note') ?? '').trim().slice(0, NOTE_MAX)
  const bool = (key: string) => {
    const v = q.get(key)
    return v === 'true' || v === '1' ? true : v === 'false' || v === '0' ? false : undefined
  }
  for (const { key } of SECTIONS) o[key] = bool(key) ?? o[key]
  o.hideBorder = bool('hideBorder') ?? o.hideBorder
  o.animate = bool('animate') ?? o.animate
  o.icons = bool('icons') ?? o.icons
  const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T) =>
    allowed.includes(value as T) ? (value as T) : fallback
  o.theme = pick(q.get('theme'), CARD_THEMES, o.theme)
  o.font = pick(q.get('font'), FONT_KEYS, o.font)
  o.layout = pick(q.get('layout'), ['stacked', 'inline'] as const, o.layout)
  o.format = pick(q.get('format'), ['compact', 'full'] as const, o.format)
  const int = (key: string, min: number, max: number, fallback: number) => {
    const n = Number(q.get(key))
    return q.has(key) && Number.isInteger(n) && n >= min && n <= max ? n : fallback
  }
  o.cols = int('cols', 1, 4, o.cols) as Options['cols']
  o.width = int('width', 400, 800, o.width)
  o.langs = int('langs', 2, 10, o.langs)
  for (const { key } of COLORS) {
    const v = q.get(key)
    if (v && /^[0-9a-f]{6}$/i.test(v)) o[key] = `#${v.toLowerCase()}`
  }
  return o
}

/** The options the server would parse from this card's query, so the preview matches the embed. */
function toCardOptions(o: Options): CardOptions {
  const color = (v: string) => (v ? (resolveColor(v) ?? undefined) : undefined)
  return {
    stats: o.stats,
    note: o.note.trim() || undefined,
    statGrid: o.statGrid,
    avatar: o.avatar,
    graph: o.graph,
    rhythm: o.rhythm,
    languages: o.languages,
    pet: o.pet,
    footer: o.footer,
    theme: o.theme,
    font: o.font,
    accent: color(o.accent),
    bg: color(o.bg),
    text: color(o.text),
    border: color(o.border),
    hideBorder: o.hideBorder,
    icons: o.icons,
    layout: o.layout,
    cols: o.cols,
    width: o.width,
    format: o.format,
    langs: o.langs,
    animate: o.animate,
  }
}

const fontCache = new Map<FontKey, Promise<string>>()

/** The server inlines the font files, so the preview's SVG carries the same font the embed will. */
function fetchFontFaces(font: FontKey) {
  let css = fontCache.get(font)
  if (!css) {
    css = fetch(`/api/card/font/${font}`)
      .then((res) => (res.ok ? res.text() : ''))
      .catch(() => '')
    // A failed load is retried the next time the font is picked.
    css.then((text) => text || fontCache.delete(font))
    fontCache.set(font, css)
  }
  return css
}

/** One stylesheet that loads every font's name in that font, for the picker. */
const FONT_PICKER_HREF = (() => {
  const families = FONT_KEYS.map((key) => FONTS[key].family)
  const q = new URLSearchParams()
  for (const family of families) q.append('family', `${family}:wght@500`)
  q.set('text', [...new Set(families.join(''))].join(''))
  q.set('display', 'swap')
  return `https://fonts.googleapis.com/css2?${q}`
})()

const svgSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

type ProfileState = { user: string; result: GitHubResult<Profile> }

export function CardPlayground() {
  const [options, setOptions] = useState(DEFAULTS)
  const [user, setUser] = useState(DEFAULTS.user)
  // The header text as typed; the card catches up once typing pauses, so it isn't re-rendered per keystroke.
  const [note, setNote] = useState(DEFAULTS.note)
  const [origin, setOrigin] = useState('')
  // The user's data, fetched once per user. Tweaks re-render it here, with no request to the server.
  const [profile, setProfile] = useState<ProfileState | null>(null)

  const set = <K extends keyof Options>(key: K, value: Options[K]) => setOptions((o) => ({ ...o, [key]: value }))

  // The card only fetches a new user on submit, so typing never hits GitHub.
  const pending = user.trim() !== options.user
  function applyUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    set('user', user.trim())
  }

  // Origin and a shared card's settings only exist in the browser.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setOrigin(window.location.origin)
    if (window.location.search) {
      const shared = parseOptions(window.location.search)
      setOptions(shared)
      setUser(shared.user)
      setNote(shared.note)
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  // Keep the address bar on the card being shown, so reloading or copying it reopens the same card.
  // `origin` is set by the effect above, so this skips the first render, before a shared link is read.
  useEffect(() => {
    if (!origin) return
    // Wait for a pause: dragging a slider changes options many times a second, and browsers
    // throttle replaceState (Safari throws past ~100 calls in 30s).
    const timer = setTimeout(() => {
      const next = buildPlaygroundPath(options)
      if (next !== window.location.pathname + window.location.search) window.history.replaceState(null, '', next)
    }, 300)
    return () => clearTimeout(timer)
  }, [origin, options])

  useEffect(() => {
    const timer = setTimeout(() => setOptions((o) => (o.note === note ? o : { ...o, note })), 300)
    return () => clearTimeout(timer)
  }, [note])

  const path = buildPath(options)
  const url = `${origin}${path}`
  const link = buildLink(options)
  const login = userOf(options)

  useEffect(() => {
    let current = true
    fetch(`/api/card/github/${encodeURIComponent(login)}/data`)
      .then(async (res): Promise<GitHubResult<Profile>> => {
        if (res.status === 400) return { ok: false, status: 400, message: 'invalid username' }
        return (await res.json()) as GitHubResult<Profile>
      })
      .catch((): GitHubResult<Profile> => ({ ok: false, status: 502, message: 'network error' }))
      // A newer user supersedes this one; don't let a slow response swap in a stale card.
      .then((result) => current && setProfile({ user: login, result }))
    return () => {
      current = false
    }
  }, [login])

  // The chosen font's inlined @font-face rules, fetched once per font. Until they arrive the card
  // keeps the last font it had, so switching fonts doesn't flash the fallback.
  const [fontFaces, setFontFaces] = useState<{ font: FontKey; css: string } | null>(null)
  useEffect(() => {
    let current = true
    fetchFontFaces(options.font).then((css) => current && setFontFaces({ font: options.font, css }))
    return () => {
      current = false
    }
  }, [options.font])

  // The card on screen keeps showing the last user's data until the new user's arrives.
  const preview = useMemo(() => {
    if (!profile) return null
    const o = toCardOptions(
      fontFaces && fontFaces.font !== options.font ? { ...options, font: fontFaces.font } : options
    )
    const css = fontFaces?.css ?? ''
    const { result, user } = profile
    return svgSrc(result.ok ? renderCard(result.data, o, css) : renderErrorCard(result.message, o, user, css))
  }, [profile, options, fontFaces])
  const loading = profile?.user !== login

  function toggleStat(key: StatKey, checked: boolean) {
    setOptions((o) => ({
      ...o,
      stats: checked ? [...o.stats.filter((s) => s !== key), key] : o.stats.filter((s) => s !== key),
    }))
  }

  return (
    <div className='grid gap-px border bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]'>
      {/* Controls. On wide screens Embed sits below them and the preview has the right column to itself;
          on narrow screens the order is controls, preview, embed. */}
      <div className='flex flex-col gap-px lg:col-start-1 lg:row-start-1'>
        <Panel title='Username' index='01'>
          <form onSubmit={applyUser}>
            <InputGroup className='h-10'>
              <InputGroupAddon>
                <InputGroupText>github.com/</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                aria-label='GitHub username'
                value={user}
                onChange={(e) => setUser(e.target.value)}
                spellCheck={false}
                autoCapitalize='off'
                placeholder='poteto'
                className='pl-0!'
              />
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  type='submit'
                  disabled={!pending}
                  // Same soft tint as a pressed toggle, so a pending load stands out without glaring.
                  className={cn(
                    MICRO,
                    'rounded-none',
                    pending && 'bg-foreground/8 text-foreground hover:bg-foreground/12'
                  )}
                >
                  {loading ? <span className='shimmer'>Loading</span> : 'Load'}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </form>
        </Panel>

        <Panel title='Stats' index='02'>
          <div className='grid grid-cols-1 gap-px border bg-border sm:grid-cols-2'>
            {STAT_KEYS.map((key) => {
              const order = options.stats.indexOf(key)
              const checked = order !== -1
              return (
                <FieldLabel
                  key={key}
                  htmlFor={`stat-${key}`}
                  title={STATS[key].description}
                  className={cn('w-full border-0 has-[>[data-slot=field]]:border-0', STAT_ROW)}
                >
                  <Field orientation='horizontal' className='items-center gap-3 px-3! py-2.5!'>
                    <Checkbox
                      id={`stat-${key}`}
                      checked={checked}
                      onCheckedChange={(value) => toggleStat(key, value)}
                      className='cursor-pointer'
                    />
                    <FieldContent className='min-w-0 gap-0'>
                      <FieldTitle
                        className={cn(
                          CONTROL,
                          'block w-full truncate text-muted-foreground',
                          checked && 'text-foreground'
                        )}
                      >
                        {STATS[key].label}
                      </FieldTitle>
                      <FieldDescription className='truncate text-[11px]'>{STATS[key].description}</FieldDescription>
                    </FieldContent>
                    <span className='w-4 shrink-0 text-right text-[10px] text-muted-foreground tabular-nums'>
                      {checked ? String(order + 1).padStart(2, '0') : ''}
                    </span>
                  </Field>
                </FieldLabel>
              )
            })}
            {/* Keeps the last row of the two-column grid from showing a gap. */}
            {STAT_KEYS.length % 2 === 1 && <div className='hidden bg-background sm:block' />}
          </div>
        </Panel>

        <Panel title='Sections' index='03'>
          <div className='flex flex-wrap gap-2'>
            {SECTIONS.filter((s) => s.panel === 'sections').map(({ key, label }) => (
              <Chip key={key} pressed={options[key]} onPressedChange={(pressed) => set(key, pressed)}>
                {label}
              </Chip>
            ))}
          </div>
        </Panel>

        <Panel title='Appearance' index='04'>
          <FieldGroup className='gap-5'>
            <div className='flex flex-wrap gap-2'>
              {SECTIONS.filter((s) => s.panel === 'appearance').map(({ key, label }) => (
                <Chip
                  key={key}
                  pressed={options[key]}
                  // The pet walks along the footer, so it goes with it.
                  disabled={key === 'pet' && !options.footer}
                  onPressedChange={(pressed) => set(key, pressed)}
                >
                  {label}
                </Chip>
              ))}
              <Chip pressed={options.icons} onPressedChange={(pressed) => set('icons', pressed)}>
                Stat Icons
              </Chip>
              <Chip pressed={!options.hideBorder} onPressedChange={(pressed) => set('hideBorder', !pressed)}>
                Outer Border
              </Chip>
              <Chip pressed={options.animate} onPressedChange={(pressed) => set('animate', pressed)}>
                Animation
              </Chip>
            </div>
            <Control label='Header Text' value={`${note.length}/${NOTE_MAX}`} htmlFor='card-note'>
              <InputGroup>
                <InputGroupTextarea
                  id='card-note'
                  value={note}
                  maxLength={NOTE_MAX}
                  rows={3}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder='Shown on the right of the header'
                />
              </InputGroup>
            </Control>
            <div className='grid gap-5 sm:grid-cols-2'>
              <Control label='Theme'>
                <Segmented value={options.theme} options={CARD_THEMES} onChange={(v) => set('theme', v as CardTheme)} />
              </Control>
              <Control label='Stat Layout'>
                <Segmented
                  value={options.layout}
                  options={['stacked', 'inline']}
                  labels={{ stacked: 'Label Above Value', inline: 'Label Beside Value' }}
                  icons={{ stacked: <IconLayoutRows />, inline: <IconLayoutColumns /> }}
                  onChange={(v) => set('layout', v as StatLayout)}
                />
              </Control>
            </div>
            <Control label='Font'>
              <FontPicker value={options.font} onChange={(font) => set('font', font)} />
            </Control>
            <div className='grid gap-5 sm:grid-cols-2'>
              <Control label='Columns'>
                <Segmented
                  value={String(options.cols)}
                  options={['1', '2', '3', '4']}
                  onChange={(v) => set('cols', Number(v) as Options['cols'])}
                />
              </Control>
              <Control label='Numbers'>
                <Segmented
                  value={options.format}
                  options={['full', 'compact']}
                  labels={{ full: '84,213', compact: '84k' }}
                  onChange={(v) => set('format', v as Options['format'])}
                />
              </Control>
            </div>
            <SliderControl
              label='Width'
              min={400}
              max={800}
              step={10}
              value={options.width}
              format={(value) => `${value}px`}
              onChange={(value) => set('width', value)}
            />
            {options.languages && (
              <SliderControl
                label='Languages Shown'
                min={2}
                max={10}
                value={options.langs}
                onChange={(value) => set('langs', value)}
              />
            )}
            <div className='flex flex-col gap-2'>
              <div className='flex items-center justify-between'>
                <span className={cn(MICRO, 'text-muted-foreground')}>Colors</span>
                <TextButton onClick={() => setOptions((o) => ({ ...o, ...randomColors(o.theme) }))}>
                  <IconArrowsShuffle data-icon='inline-start' /> Shuffle
                </TextButton>
              </div>
              <div className='grid grid-cols-2 gap-px border bg-border sm:grid-cols-4'>
                {COLORS.map(({ key, label }) => (
                  <ColorField
                    key={key}
                    label={label}
                    value={options[key]}
                    onChange={(v) => set(key, v)}
                    fallback={key === 'bg' ? (options.theme === 'light' ? '#ffffff' : '#0a0a0a') : undefined}
                  />
                ))}
              </div>
            </div>
          </FieldGroup>
        </Panel>
        <div className='flex-1 bg-background' />
      </div>

      {/* Preview */}
      <div className='bg-background lg:col-start-2 lg:row-span-2 lg:row-start-1'>
        {/* Scrolls with the page when the preview is taller than the viewport, sticks otherwise. */}
        <StickyBox>
          <Panel
            title='Preview'
            index='06'
            aside={
              <TextButton
                onClick={() => {
                  setOptions({ ...DEFAULTS, user: options.user })
                  setNote(DEFAULTS.note)
                }}
              >
                <IconRefresh data-icon='inline-start' /> Reset
              </TextButton>
            }
          >
            <div
              className='relative flex min-h-64 items-center justify-center overflow-auto border p-2 sm:p-6'
              aria-busy={loading}
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, color-mix(in oklch, var(--foreground) 5%, transparent) 0 1px, transparent 1px 8px)',
              }}
            >
              {preview && (
                <img
                  src={preview}
                  alt={`GitHub card for ${options.user}`}
                  // The previous user's card stays as a backdrop, faded so it can't be read as the new result.
                  className={cn(
                    'max-w-full transition-[opacity,filter,scale] duration-300',
                    loading && 'scale-[0.98] opacity-25 blur-[2px]'
                  )}
                />
              )}
              {loading && (
                <div role='status' className='absolute inset-0 flex items-center justify-center'>
                  <span className='shimmer text-xs text-muted-foreground'>Fetching @{login}…</span>
                </div>
              )}
            </div>
          </Panel>
        </StickyBox>
      </div>

      {/* Embed: stretches to fill the left column when the preview runs taller. */}
      <div className='flex flex-col bg-background lg:col-start-1 lg:row-start-2'>
        <Panel title='Embed' index='05'>
          <div className='flex flex-col gap-4'>
            <Snippet label='URL' value={url} />
            <Snippet label='Markdown' value={`[![GitHub Stats](${url})](${link})`} />
            <Snippet label='HTML' value={`<a href="${link}"><img src="${url}" alt="GitHub Stats" /></a>`} />
          </div>
        </Panel>
      </div>
    </div>
  )
}

// ─── UI pieces ─────────────────────────────────────────────────────────────────

/** One block of the bordered grid. No shadcn equivalent: Card adds its own frame and padding. */
function Panel({
  title,
  index,
  aside,
  children,
}: {
  title: string
  index: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className='flex flex-col gap-4 bg-background p-3 sm:p-6'>
      <header className='flex min-h-6 items-center justify-between gap-4'>
        <h2 className='flex items-center gap-2 text-sm font-semibold tracking-wide'>
          <span className='text-xs font-normal text-muted-foreground'>{index}</span>
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </section>
  )
}

/** A labelled control with an optional live value on the right. */
/** A labelled slider. The label follows the drag; the preview updates once the thumb is released. */
function SliderControl({
  label,
  value,
  format = String,
  onChange,
  ...props
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  format?: (value: number) => string
  onChange: (value: number) => void
}) {
  // The value under the thumb while dragging; null when it matches the committed value.
  const [draft, setDraft] = useState<number | null>(null)
  const shown = draft ?? value
  return (
    <Control label={label} value={format(shown)}>
      <Slider
        {...props}
        value={shown}
        onValueChange={(next) => setDraft(next as number)}
        onValueCommitted={(next) => {
          setDraft(null)
          if (next !== value) onChange(next as number)
        }}
      />
    </Control>
  )
}

function Control({
  label,
  value,
  htmlFor,
  children,
}: {
  label: string
  value?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <Field className='gap-2'>
      <div className='flex items-center justify-between'>
        <FieldLabel htmlFor={htmlFor} className={cn(MICRO, 'text-muted-foreground')}>
          {label}
        </FieldLabel>
        {value && <span className={cn(MICRO, 'tabular-nums')}>{value}</span>}
      </div>
      {children}
    </Field>
  )
}

function TextButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <Button variant='ghost' size='xs' onClick={onClick} className={cn(MICRO, 'text-muted-foreground')}>
      {children}
    </Button>
  )
}

function Chip(props: React.ComponentProps<typeof Toggle>) {
  return <Toggle variant='solid' size='sm' {...props} className={cn(CONTROL, 'group/chip gap-2')} />
}

function Segmented({
  value,
  options,
  labels = {},
  icons = {},
  onChange,
}: {
  value: string
  options: readonly string[]
  labels?: Record<string, string>
  /** Options with an icon show only the icon; their label becomes the accessible name and tooltip. */
  icons?: Record<string, React.ReactNode>
  onChange: (value: string) => void
}) {
  return (
    <ToggleGroup
      variant='solid'
      size='sm'
      spacing={0}
      value={[value]}
      // A segmented control always has one value; ignore clicks that would clear it.
      onValueChange={(values) => values[0] && onChange(values[0])}
      className='w-full'
    >
      {options.map((option) => {
        const label = labels[option] ?? option.charAt(0).toUpperCase() + option.slice(1)
        const icon = icons[option]
        return (
          <ToggleGroupItem
            key={option}
            value={option}
            aria-label={icon ? label : undefined}
            title={icon ? label : undefined}
            className={cn(CONTROL, 'flex-1 not-first:-ml-px')}
          >
            {icon ?? label}
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}

/** Each font's name set in that font, as chips that wrap so every name shows in full. */
function FontPicker({ value, onChange }: { value: FontKey; onChange: (font: FontKey) => void }) {
  return (
    <ToggleGroup
      variant='solid'
      size='sm'
      value={[value]}
      // Always one font; ignore clicks that would clear it.
      onValueChange={(values) => values[0] && onChange(values[0] as FontKey)}
      aria-label='Font'
      className='w-full flex-wrap'
    >
      <link rel='stylesheet' href={FONT_PICKER_HREF} precedence='default' />
      {FONT_KEYS.map((key) => {
        const { name, family, fallback } = FONTS[key]
        return (
          <ToggleGroupItem
            key={key}
            value={key}
            className='text-[13px]'
            style={{ fontFamily: `'${family}', ${fallback}` }}
          >
            {name}
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}

/**
 * How long the color picker must stay still before the card follows it. The native picker gives no
 * pointer events, so a pause in its `input` events is the only sign that a drag has ended.
 */
const COLOR_PREVIEW_DELAY = 250

/** Native color input: shadcn has no color picker. */
function ColorField({
  label,
  value,
  fallback = '#888888',
  onChange,
}: {
  label: string
  value: string
  fallback?: string
  onChange: (value: string) => void
}) {
  // The color under the picker while it is open. The card follows it once the picker settles,
  // so dragging across the picker does not re-render the card on every `input` event.
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? value
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef({ value, onChange })
  useEffect(() => {
    latest.current = { value, onChange }
  })
  const debounce = useRef<{ timer?: ReturnType<typeof setTimeout>; pending: string | null }>({ pending: null })

  function flush() {
    const t = debounce.current
    t.timer = undefined
    const next = t.pending
    t.pending = null
    if (next !== null && next !== latest.current.value) latest.current.onChange(next)
  }

  function preview(next: string) {
    setDraft(next)
    const t = debounce.current
    t.pending = next
    clearTimeout(t.timer)
    t.timer = setTimeout(flush, COLOR_PREVIEW_DELAY)
  }

  useEffect(() => {
    const el = input.current
    const t = debounce.current
    if (!el) return
    // The native `change` event fires when the picker commits: apply the final color right away.
    const commit = () => {
      clearTimeout(t.timer)
      t.timer = undefined
      t.pending = null
      setDraft(null)
      if (el.value !== latest.current.value) latest.current.onChange(el.value)
    }
    el.addEventListener('change', commit)
    return () => {
      el.removeEventListener('change', commit)
      clearTimeout(t.timer)
    }
  }, [])
  return (
    <div className='flex flex-col gap-2 bg-background p-3'>
      <div className='flex h-4 items-center justify-between'>
        <span className={cn(MICRO, 'text-muted-foreground')}>{label}</span>
        {value && (
          <Button variant='ghost' size='icon-xs' aria-label={`Clear ${label}`} onClick={() => onChange('')}>
            <IconX />
          </Button>
        )}
      </div>
      <label className='flex cursor-pointer items-center gap-2'>
        <span
          className={cn(
            'size-5 shrink-0 border',
            !shown && 'bg-[repeating-linear-gradient(45deg,transparent_0_3px,var(--border)_3px_4px)]'
          )}
          style={shown ? { backgroundColor: shown } : undefined}
        />
        <span className={CONTROL}>{shown || 'Theme'}</span>
        <input
          ref={input}
          type='color'
          value={shown || fallback}
          onChange={(e) => preview(e.target.value)}
          className='sr-only'
        />
      </label>
    </div>
  )
}

function Snippet({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-center justify-between'>
        <span className={cn(MICRO, 'text-muted-foreground')}>{label}</span>
        <TextButton onClick={copy}>
          {copied ? <IconCheck data-icon='inline-start' /> : <IconCopy data-icon='inline-start' />}
          {copied ? 'Copied' : 'Copy'}
        </TextButton>
      </div>
      <code className='block border bg-muted/40 px-3 py-2.5 text-xs break-all text-muted-foreground'>{value}</code>
    </div>
  )
}
