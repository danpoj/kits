import { zValidator } from '@hono/zod-validator'
import { Hono, type Context } from 'hono'
import { z } from 'zod'

import { badgeResponse, invalidBadgeHook, type BadgeContent } from '../lib/badge/response'
import { appearanceSchema, type Appearance } from '../lib/badge/schema'
import { ageColor, formatAge, formatCount } from '../lib/format'
import {
  getLastCommitDate,
  getLatestRelease,
  getLatestWorkflowRun,
  getRepo,
  getUser,
  type GitHubResult,
} from '../lib/github'

// GitHub names: letters, digits, '-', '_' and '.' (no path tricks like '..').
const name = z.string().regex(/^(?!\.+$)[\w.-]{1,100}$/, 'invalid name')
const repoParams = z.object({ owner: name, repo: name })
const appearance = zValidator('query', appearanceSchema, invalidBadgeHook)

/** Turns a GitHub lookup into a badge: the value on success, a grey reason on failure. */
async function respond<T>(
  c: Context,
  query: Appearance,
  label: string,
  lookup: Promise<GitHubResult<T>>,
  toBadge: (data: T) => Omit<BadgeContent, 'label'>
) {
  const result = await lookup
  if (!result.ok) {
    // 200 so the error still renders in a README image instead of a broken icon.
    return badgeResponse(c, { label, message: result.message, color: 'lightgrey' }, query, { cache: 'error' })
  }
  return badgeResponse(c, { label, ...toBadge(result.data) }, query, { cache: 'dynamic' })
}

export const github = new Hono()
  .get('/stars/:owner/:repo', zValidator('param', repoParams, invalidBadgeHook), appearance, (c) => {
    const { owner, repo } = c.req.valid('param')
    return respond(c, c.req.valid('query'), 'stars', getRepo(owner, repo), (r) => ({
      message: formatCount(r.stargazers_count),
      color: 'blue',
    }))
  })
  .get('/forks/:owner/:repo', zValidator('param', repoParams, invalidBadgeHook), appearance, (c) => {
    const { owner, repo } = c.req.valid('param')
    return respond(c, c.req.valid('query'), 'forks', getRepo(owner, repo), (r) => ({
      message: formatCount(r.forks_count),
      color: 'blue',
    }))
  })
  .get('/license/:owner/:repo', zValidator('param', repoParams, invalidBadgeHook), appearance, (c) => {
    const { owner, repo } = c.req.valid('param')
    return respond(c, c.req.valid('query'), 'license', getRepo(owner, repo), (r) => {
      // spdx_id is "NOASSERTION" for licenses GitHub can't identify.
      const id = r.license?.spdx_id
      if (!r.license) return { message: 'none', color: 'lightgrey' }
      return { message: id && id !== 'NOASSERTION' ? id : r.license.name, color: 'blue' }
    })
  })
  .get('/language/:owner/:repo', zValidator('param', repoParams, invalidBadgeHook), appearance, (c) => {
    const { owner, repo } = c.req.valid('param')
    return respond(c, c.req.valid('query'), 'language', getRepo(owner, repo), (r) => ({
      message: r.language ?? 'none',
      color: r.language ? 'blue' : 'lightgrey',
    }))
  })
  .get('/release/:owner/:repo', zValidator('param', repoParams, invalidBadgeHook), appearance, (c) => {
    const { owner, repo } = c.req.valid('param')
    return respond(c, c.req.valid('query'), 'release', getLatestRelease(owner, repo), (r) => ({
      message: r.tag,
      color: r.prerelease ? 'orange' : 'blue',
    }))
  })
  .get('/last-commit/:owner/:repo', zValidator('param', repoParams, invalidBadgeHook), appearance, (c) => {
    const { owner, repo } = c.req.valid('param')
    return respond(c, c.req.valid('query'), 'last commit', getLastCommitDate(owner, repo), (r) => {
      const date = new Date(r.date)
      return { message: formatAge(date), color: ageColor(date) }
    })
  })
  .get(
    '/workflow/:owner/:repo/:workflow',
    zValidator('param', repoParams.extend({ workflow: name }), invalidBadgeHook),
    zValidator('query', appearanceSchema.extend({ branch: z.string().max(100).optional() }), invalidBadgeHook),
    (c) => {
      const { owner, repo, workflow } = c.req.valid('param')
      const { branch } = c.req.valid('query')
      return respond(c, c.req.valid('query'), 'build', getLatestWorkflowRun(owner, repo, workflow, branch), (run) => {
        if (run.status !== 'completed') return { message: run.status.replace('_', ' '), color: 'yellow' }
        if (run.conclusion === 'success') return { message: 'passing', color: 'brightgreen' }
        if (run.conclusion === 'failure') return { message: 'failing', color: 'red' }
        return { message: run.conclusion ?? 'unknown', color: 'lightgrey' }
      })
    }
  )
  .get('/followers/:user', zValidator('param', z.object({ user: name }), invalidBadgeHook), appearance, (c) => {
    const { user } = c.req.valid('param')
    return respond(c, c.req.valid('query'), 'followers', getUser(user), (u) => ({
      message: formatCount(u.followers),
      color: 'blue',
    }))
  })
