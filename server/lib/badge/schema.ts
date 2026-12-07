import { z } from 'zod'

import { resolveColor } from './colors'

const hexColor = z.string().transform((value, ctx) => {
  const resolved = resolveColor(value)
  if (!resolved) {
    ctx.addIssue({ code: 'custom', message: `invalid color "${value}"` })
    return z.NEVER
  }
  return resolved
})

export const styleSchema = z.enum(['flat', 'flat-square']).default('flat')

/** Query params every badge accepts to override its look. */
export const appearanceSchema = z.object({
  label: z.string().max(100).optional(),
  color: hexColor.optional(),
  labelColor: hexColor.optional(),
  style: styleSchema,
})

export type Appearance = z.infer<typeof appearanceSchema>

/** Static badge: everything comes from the query. */
export const staticBadgeSchema = appearanceSchema.extend({
  message: z.string({ error: 'message is required' }).min(1, 'message is required').max(100),
})
