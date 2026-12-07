import { Hono } from 'hono'

import { card } from './routes/card'

export const app = new Hono().basePath('/api').route('/card', card)

export type AppType = typeof app

export default app
