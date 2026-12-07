import { Hono } from 'hono'

import { badge } from './routes/badge'
import { card } from './routes/card'

export const app = new Hono().basePath('/api').route('/badge', badge).route('/card', card)

export type AppType = typeof app

export default app
