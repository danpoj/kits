import { app } from '@/server/app'

// Every /api/* request is handled by the Hono app in /server.
function handler(request: Request) {
  return app.fetch(request)
}

export { handler as GET, handler as HEAD }
