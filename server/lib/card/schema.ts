import { z } from 'zod'

import { resolveColor } from './colors'
import { DEFAULT_FONT, FONT_KEYS } from './fonts'
import { CARD_THEMES, DEFAULT_STATS, NOTE_MAX, STAT_KEYS, STAT_LAYOUTS, type StatKey } from './stats'

const color = z.string().transform((value, ctx) => {
  const resolved = resolveColor(value)
  if (!resolved) {
    ctx.addIssue({ code: 'custom', message: `invalid color "${value}"` })
    return z.NEVER
  }
  return resolved
})

const flag = (fallback: boolean) =>
  z
    .enum(['true', 'false', '1', '0'], { error: 'use true or false' })
    .transform((v) => v === 'true' || v === '1')
    .default(fallback)

const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max)

/** `stats=stars,prs,issues` picks and orders the stat cells; an empty value shows none. */
const statList = z
  .string()
  .max(500)
  .transform((value, ctx) => {
    const keys = value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const unknown = keys.find((k) => !STAT_KEYS.includes(k as StatKey))
    if (unknown) {
      ctx.addIssue({ code: 'custom', message: `unknown stat "${unknown}"` })
      return z.NEVER
    }
    return [...new Set(keys)] as StatKey[]
  })

export const cardSchema = z.object({
  stats: statList.optional().transform((v) => v ?? DEFAULT_STATS),
  /** Free text on the right of the header; empty means none. */
  note: z
    .string()
    .trim()
    .max(NOTE_MAX, { error: `note must be at most ${NOTE_MAX} characters` })
    .optional()
    .transform((v) => v || undefined),
  /** Shows the stat grid; off hides it but keeps the `stats` picked. */
  statGrid: flag(true),
  avatar: flag(true),
  graph: flag(true),
  rhythm: flag(true),
  languages: flag(true),
  /** A pixel pet that roams the header and grows with this month's contributions. */
  pet: flag(true),
  /** The bottom row with the site credit; off also hides the pet, which walks along it. */
  footer: flag(true),
  theme: z.enum(CARD_THEMES, { error: 'theme must be dark or light' }).default('dark'),
  font: z.enum(FONT_KEYS, { error: 'unknown font' }).default(DEFAULT_FONT),
  accent: color.optional(),
  bg: color.optional(),
  text: color.optional(),
  border: color.optional(),
  hideBorder: flag(false),
  icons: flag(true),
  layout: z.enum(STAT_LAYOUTS, { error: 'layout must be stacked or inline' }).default('stacked'),
  cols: int(1, 4).default(3),
  width: int(400, 800).default(520),
  format: z.enum(['full', 'compact'], { error: 'format must be full or compact' }).default('full'),
  langs: int(2, 10).default(6),
  animate: flag(true),
})

export type CardOptions = z.infer<typeof cardSchema>
