import { zValidator } from '@hono/zod-validator'
import { Hono, type Context } from 'hono'
import { z } from 'zod'

import { getProfile } from '../lib/card/data'
import { getFontFaces } from '../lib/card/font-embed'
import { FONT_KEYS } from '../lib/card/fonts'
import { renderCard, renderErrorCard } from '../lib/card/render'
import { cardSchema, type CardOptions } from '../lib/card/schema'
import { CARD_THEMES } from '../lib/card/stats'

const CACHE = {
  ok: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
  error: 'public, max-age=300, s-maxage=300',
  invalid: 'no-store',
} as const

function svg(c: Context, body: string, cache: keyof typeof CACHE, status: 200 | 400 = 200) {
  return c.body(body, status, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    // In dev, let every reload show the card as the code now renders it.
    'Cache-Control': process.env.NODE_ENV === 'development' ? 'no-store' : CACHE[cache],
  })
}

/** Theme and width still apply to the error card so it matches what was asked for. */
function looks(query: Record<string, string>): Partial<CardOptions> {
  const theme = z.enum(CARD_THEMES).safeParse(query.theme)
  const width = z.coerce.number().int().min(400).max(800).safeParse(query.width)
  return { theme: theme.success ? theme.data : undefined, width: width.success ? width.data : undefined }
}

function invalidHook(
  result: { success: true } | { success: false; error: { issues: { message: string }[] } },
  c: Context
) {
  if (result.success) return
  const reason = result.error.issues[0]?.message ?? 'invalid request'
  const options = Object.fromEntries(Object.entries(looks(c.req.query())).filter(([, v]) => v !== undefined))
  return svg(c, renderErrorCard(reason, options), 'invalid', 400)
}

// GitHub logins: letters, digits and single hyphens, up to 39 characters.
const params = z.object({ user: z.string().regex(/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i, 'invalid username') })

export const card = new Hono()
  // The card's data as JSON, so the playground can render previews in the browser without a round trip per tweak.
  .get('/github/:user/data', zValidator('param', params), async (c) => {
    const { user } = c.req.valid('param')
    const result = await getProfile(user.toLowerCase())
    const cache = process.env.NODE_ENV === 'development' ? 'no-store' : CACHE[result.ok ? 'ok' : 'error']
    return c.json(result, 200, { 'Cache-Control': cache })
  })
  // A card font's @font-face rules with the files inlined, so playground previews match the served card.
  .get('/font/:font', zValidator('param', z.object({ font: z.enum(FONT_KEYS) })), async (c) => {
    const css = await getFontFaces(c.req.valid('param').font)
    // An empty result means Google Fonts was unreachable; don't let browsers keep it.
    const cache = css ? 'public, max-age=86400, s-maxage=604800' : 'no-store'
    return c.body(css, 200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': cache })
  })
  // GitHub profile card: /api/card/github/danpoj?stats=stars,prs&theme=light
  .get(
    '/github/:user',
    zValidator('param', params, invalidHook),
    zValidator('query', cardSchema, invalidHook),
    async (c) => {
      const { user } = c.req.valid('param')
      const options = c.req.valid('query')
      const [result, fontFaces] = await Promise.all([getProfile(user.toLowerCase()), getFontFaces(options.font)])
      if (!result.ok) return svg(c, renderErrorCard(result.message, options, user, fontFaces), 'error')
      return svg(c, renderCard(result.data, options, fontFaces), 'ok')
    }
  )
