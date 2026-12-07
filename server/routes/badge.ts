import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { badgeResponse, invalidBadgeHook } from '../lib/badge/response'
import { staticBadgeSchema } from '../lib/badge/schema'
import { github } from './github'

export const badge = new Hono()
  // Static badge: /api/badge?label=build&message=passing&color=brightgreen
  .get('/', zValidator('query', staticBadgeSchema, invalidBadgeHook), (c) => {
    const { message, ...appearance } = c.req.valid('query')
    return badgeResponse(c, { message, color: 'blue' }, appearance, { cache: 'static' })
  })
  // Dynamic badges backed by the GitHub API: /api/badge/github/...
  .route('/github', github)
