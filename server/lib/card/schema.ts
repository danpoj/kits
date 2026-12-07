import { z } from 'zod'

import { resolveColor } from '../badge/colors'
import { CARD_THEMES, DEFAULT_STATS, STAT_KEYS, STAT_LAYOUTS, type StatKey } from './stats'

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
  avatar: flag(true),
  bio: flag(false),
  graph: flag(true),
  languages: flag(false),
  footer: flag(true),
  title: z.string().max(40).optional(),
  theme: z.enum(CARD_THEMES, { error: 'theme must be dark, light or auto' }).default('dark'),
  accent: color.optional(),
  bg: color.optional(),
  text: color.optional(),
  border: color.optional(),
  hideBorder: flag(false),
  layout: z.enum(STAT_LAYOUTS, { error: 'layout must be stacked or inline' }).default('stacked'),
  cols: int(1, 4).optional(),
  width: int(400, 800).default(520),
  format: z.enum(['compact', 'full'], { error: 'format must be compact or full' }).default('compact'),
  langs: int(2, 10).default(6),
  animate: flag(true),
})

export type CardOptions = z.infer<typeof cardSchema>
