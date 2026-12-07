import { Hono } from 'hono'

import { badge } from './routes/badge'

export const app = new Hono().basePath('/api').route('/badge', badge)

export type AppType = typeof app

export default app
