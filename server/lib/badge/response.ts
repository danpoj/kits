import type { Context } from 'hono'

import { NAMED_COLORS, resolveColor } from './colors'
import { renderBadge, type BadgeStyle } from './render'
import type { Appearance } from './schema'

const CACHE = {
  /** Output depends only on the URL. */
  static: 'public, max-age=86400, s-maxage=86400, immutable',
  /** Output follows upstream data; CDNs may serve a stale copy while refetching. */
  dynamic: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
  /** Upstream failed; try again soon. */
  error: 'public, max-age=300, s-maxage=300',
  none: 'no-store',
} as const

export type BadgeContent = {
  label?: string
  message: string
  /** Named color or hex, used unless the query sets `color` */
  color: string
}

type BadgeResponseOptions = {
  status?: 200 | 400
  cache: keyof typeof CACHE
}

/** Renders a badge, letting query params override label and colors. */
export function badgeResponse(
  c: Context,
  content: BadgeContent,
  appearance: Partial<Appearance>,
  { status = 200, cache }: BadgeResponseOptions
) {
  const svg = renderBadge({
    label: appearance.label ?? content.label,
    message: content.message,
    color: appearance.color ?? resolveColor(content.color) ?? NAMED_COLORS.lightgrey,
    labelColor: appearance.labelColor ?? NAMED_COLORS.grey,
    style: (appearance.style ?? 'flat') as BadgeStyle,
  })
  return c.body(svg, status, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    'Cache-Control': CACHE[cache],
  })
}

/** zValidator hook: show what's wrong as a red badge instead of JSON, since READMEs only show images. */
export function invalidBadgeHook(
  result: { success: true } | { success: false; error: { issues: { message: string }[] } },
  c: Context
) {
  if (result.success) return
  const reason = result.error.issues[0]?.message ?? 'invalid request'
  return badgeResponse(c, { label: 'badge', message: reason, color: 'critical' }, {}, { status: 400, cache: 'none' })
}
