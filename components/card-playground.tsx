'use client'

/* eslint-disable @next/next/no-img-element -- the card is an SVG served by our own API */

import { IconCheck, IconCopy, IconRefresh, IconX } from '@tabler/icons-react'
import { useDeferredValue, useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Slider } from '@/components/ui/slider'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { DEFAULT_STATS, STAT_KEYS, STATS, type CardTheme, type StatKey, type StatLayout } from '@/server/lib/card/stats'

/** The mono, uppercase micro-type used for labels and controls across the page. */
const MICRO = 'font-mono text-[10px] font-normal tracking-widest uppercase'
const CONTROL = 'font-mono text-[11px] font-normal tracking-wider uppercase'

type Options = {
  user: string
  stats: StatKey[]
  avatar: boolean
  bio: boolean
  graph: boolean
  languages: boolean
  footer: boolean
  title: string
  theme: CardTheme
  layout: StatLayout
  cols: 0 | 1 | 2 | 3 | 4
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
  user: 'torvalds',
  stats: DEFAULT_STATS,
  avatar: true,
  bio: false,
  graph: true,
  languages: false,
  footer: true,
  title: '',
  theme: 'dark',
  layout: 'stacked',
  cols: 0,
  format: 'compact',
  width: 520,
  langs: 6,
  accent: '',
  bg: '',
  text: '',
  border: '',
  hideBorder: false,
  animate: true,
}

const SECTIONS = [
  { key: 'avatar', label: 'Avatar' },
  { key: 'bio', label: 'Bio' },
  { key: 'graph', label: 'Contribution graph' },
  { key: 'languages', label: 'Top languages' },
  { key: 'footer', label: 'Footer' },
] as const

const COLORS = [
  { key: 'accent', label: 'Accent', hint: 'graph' },
  { key: 'bg', label: 'Background', hint: 'bg' },
  { key: 'text', label: 'Text', hint: 'fg' },
  { key: 'border', label: 'Lines', hint: 'border' },
] as const

/** Only non-default values go in the URL, so links stay short. */
function buildPath(o: Options) {
  const q = new URLSearchParams()
  const same = o.stats.length === DEFAULT_STATS.length && o.stats.every((s, i) => s === DEFAULT_STATS[i])
  if (!same) q.set('stats', o.stats.join(','))
  for (const { key } of SECTIONS) if (o[key] !== DEFAULTS[key]) q.set(key, String(o[key]))
  if (o.title.trim()) q.set('title', o.title.trim())
  if (o.theme !== DEFAULTS.theme) q.set('theme', o.theme)
  if (o.layout !== DEFAULTS.layout) q.set('layout', o.layout)
  if (o.cols) q.set('cols', String(o.cols))
  if (o.format !== DEFAULTS.format) q.set('format', o.format)
  if (o.width !== DEFAULTS.width) q.set('width', String(o.width))
  if (o.languages && o.langs !== DEFAULTS.langs) q.set('langs', String(o.langs))
  for (const { key } of COLORS) if (o[key]) q.set(key, o[key].replace('#', ''))
  if (o.hideBorder) q.set('hideBorder', 'true')
  if (!o.animate) q.set('animate', 'false')
  const query = q.toString().replaceAll('%2C', ',')
  return `/api/card/github/${encodeURIComponent(o.user.trim() || 'octocat')}${query ? `?${query}` : ''}`
}

export function CardPlayground() {
  const [options, setOptions] = useState(DEFAULTS)
  const [user, setUser] = useState(DEFAULTS.user)
  const [origin, setOrigin] = useState('')
  // The card on screen. A new card replaces it only once it has loaded, so the preview never empties out.
  const [shownPath, setShownPath] = useState('')

  const set = <K extends keyof Options>(key: K, value: Options[K]) => setOptions((o) => ({ ...o, [key]: value }))

  // Typing a username shouldn't hit GitHub on every keystroke.
  useEffect(() => {
    const id = setTimeout(() => setOptions((o) => ({ ...o, user })), 500)
    return () => clearTimeout(id)
  }, [user])

  // eslint-disable-next-line react-hooks/set-state-in-effect -- origin only exists in the browser
  useEffect(() => setOrigin(window.location.origin), [])

  const path = useDeferredValue(buildPath(options))
  const url = `${origin}${path}`

  useEffect(() => {
    const next = new Image()
    next.onload = next.onerror = () => setShownPath(path)
    next.src = path
    // A newer tweak supersedes this one; don't let a slow response swap in a stale card.
    return () => {
      next.onload = next.onerror = null
    }
  }, [path])

  function toggleStat(key: StatKey, checked: boolean) {
    setOptions((o) => ({
      ...o,
      stats: checked ? [...o.stats.filter((s) => s !== key), key] : o.stats.filter((s) => s !== key),
    }))
  }

  return (
    <div className='grid gap-px border bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]'>
      {/* Controls */}
      <div className='flex flex-col gap-px'>
        <Panel title='Username' index='01'>
          <InputGroup className='h-10'>
            <InputGroupAddon>
              <InputGroupText className='font-mono'>github.com/</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              aria-label='GitHub username'
              value={user}
              onChange={(e) => setUser(e.target.value)}
              spellCheck={false}
              autoCapitalize='off'
              placeholder='octocat'
              className='pl-0! font-mono'
            />
          </InputGroup>
        </Panel>

        <Panel
          title='Stats'
          index='02'
          aside={
            <div className='flex'>
              <TextButton onClick={() => set('stats', [...STAT_KEYS])}>All</TextButton>
              <TextButton onClick={() => set('stats', [])}>None</TextButton>
              <TextButton onClick={() => set('stats', DEFAULT_STATS)}>Default</TextButton>
            </div>
          }
        >
          <p className='-mt-1 mb-3 text-xs text-muted-foreground'>
            Checked stats appear on the card in the order you check them.
          </p>
          <div className='grid grid-cols-1 gap-px border bg-border sm:grid-cols-2'>
            {STAT_KEYS.map((key) => {
              const order = options.stats.indexOf(key)
              const checked = order !== -1
              return (
                <FieldLabel
                  key={key}
                  htmlFor={`stat-${key}`}
                  title={STATS[key].description}
                  className='w-full border-0 bg-background hover:bg-muted/60'
                >
                  <Field orientation='horizontal' className='items-center gap-3 px-3! py-2.5!'>
                    <Checkbox
                      id={`stat-${key}`}
                      checked={checked}
                      onCheckedChange={(value) => toggleStat(key, value)}
                    />
                    <FieldContent className='min-w-0 gap-0'>
                      <FieldTitle className={cn(CONTROL, 'block w-full truncate')}>{STATS[key].label}</FieldTitle>
                      <FieldDescription className='truncate text-[11px]'>{STATS[key].description}</FieldDescription>
                    </FieldContent>
                    <span className='w-4 shrink-0 text-right font-mono text-[10px] text-muted-foreground tabular-nums'>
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
            {SECTIONS.map(({ key, label }) => (
              <Chip key={key} pressed={options[key]} onPressedChange={(pressed) => set(key, pressed)}>
                {label}
              </Chip>
            ))}
          </div>
          {options.languages && (
            <Control label='Languages shown' value={String(options.langs)}>
              <Slider min={2} max={10} value={options.langs} onValueChange={(value) => set('langs', value as number)} />
            </Control>
          )}
        </Panel>

        <Panel title='Appearance' index='04'>
          <FieldGroup className='gap-5'>
            <Control label='Theme'>
              <Segmented
                value={options.theme}
                options={['dark', 'light', 'auto']}
                onChange={(v) => set('theme', v as CardTheme)}
              />
            </Control>
            <Control label='Stat layout'>
              <Segmented
                value={options.layout}
                options={['stacked', 'inline']}
                labels={{ stacked: 'Label above value', inline: 'Label ↔ value' }}
                onChange={(v) => set('layout', v as StatLayout)}
              />
            </Control>
            <div className='grid gap-5 sm:grid-cols-2'>
              <Control label='Columns'>
                <Segmented
                  value={String(options.cols)}
                  options={['0', '1', '2', '3', '4']}
                  labels={{ 0: 'auto' }}
                  onChange={(v) => set('cols', Number(v) as Options['cols'])}
                />
              </Control>
              <Control label='Numbers'>
                <Segmented
                  value={options.format}
                  options={['compact', 'full']}
                  labels={{ compact: '84k', full: '84,213' }}
                  onChange={(v) => set('format', v as Options['format'])}
                />
              </Control>
            </div>
            <Control label='Width' value={`${options.width}px`}>
              <Slider
                min={400}
                max={800}
                step={10}
                value={options.width}
                onValueChange={(value) => set('width', value as number)}
              />
            </Control>
            <Control label='Title' htmlFor='card-title'>
              <Input
                id='card-title'
                value={options.title}
                maxLength={40}
                onChange={(e) => set('title', e.target.value)}
                placeholder='GitHub Stats'
              />
            </Control>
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
            <div className='flex flex-wrap gap-2'>
              <Chip pressed={!options.hideBorder} onPressedChange={(pressed) => set('hideBorder', !pressed)}>
                Outer border
              </Chip>
              <Chip pressed={options.animate} onPressedChange={(pressed) => set('animate', pressed)}>
                Animation
              </Chip>
            </div>
          </FieldGroup>
        </Panel>
        <div className='flex-1 bg-background' />
      </div>

      {/* Preview */}
      <div className='bg-background'>
        <div className='flex flex-col gap-px bg-border lg:sticky lg:top-0'>
          <Panel
            title='Preview'
            index='05'
            aside={
              <TextButton onClick={() => setOptions({ ...DEFAULTS, user: options.user })}>
                <IconRefresh data-icon='inline-start' /> Reset
              </TextButton>
            }
          >
            <div
              className='relative flex min-h-64 items-center justify-center overflow-auto border p-6'
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, color-mix(in oklch, var(--foreground) 5%, transparent) 0 1px, transparent 1px 8px)',
              }}
            >
              {shownPath && <img src={shownPath} alt={`GitHub card for ${options.user}`} className='max-w-full' />}
              {shownPath !== path && (
                <span className={cn(MICRO, 'absolute top-3 right-3 text-muted-foreground')}>Loading…</span>
              )}
            </div>
          </Panel>
          <Panel title='Embed' index='06'>
            <div className='flex flex-col gap-4'>
              <Snippet label='URL' value={url} />
              <Snippet label='Markdown' value={`![GitHub stats](${url})`} />
              <Snippet label='HTML' value={`<img src="${url}" alt="GitHub stats" />`} />
            </div>
          </Panel>
        </div>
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
    <section className='flex flex-col gap-4 bg-background p-6'>
      <header className='flex min-h-6 items-center justify-between gap-4'>
        <h2 className='flex items-center gap-3 font-mono text-xs tracking-widest uppercase'>
          <span className='text-muted-foreground'>{index}</span>
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </section>
  )
}

/** A labelled control with an optional live value on the right. */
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
  onChange,
}: {
  value: string
  options: string[]
  labels?: Record<string, string>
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
      {options.map((option) => (
        <ToggleGroupItem key={option} value={option} className={cn(CONTROL, 'flex-1 not-first:-ml-px')}>
          {labels[option] ?? option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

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
            !value && 'bg-[repeating-linear-gradient(45deg,transparent_0_3px,var(--border)_3px_4px)]'
          )}
          style={value ? { backgroundColor: value } : undefined}
        />
        <span className={CONTROL}>{value || 'Theme'}</span>
        <input type='color' value={value || fallback} onChange={(e) => onChange(e.target.value)} className='sr-only' />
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
      <code className='block border bg-muted/40 px-3 py-2.5 font-mono text-xs break-all text-muted-foreground'>
        {value}
      </code>
    </div>
  )
}
