import { cacheLife } from 'next/cache'

const API = 'https://api.github.com'

export type GitHubResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string }

/**
 * Calls the GitHub REST API. Never throws: failures come back as `{ ok: false }` so the
 * cached functions below can store them for a short time instead of retrying on every request.
 */
async function request<T>(path: string): Promise<GitHubResult<T>> {
  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'kits',
  }
  const token = process.env.GITHUB_TOKEN
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    const res = await fetch(`${API}${path}`, { headers })
    if (res.ok) return { ok: true, data: (await res.json()) as T }

    if (res.status === 404) return { ok: false, status: 404, message: 'not found' }
    if (res.status === 403 || res.status === 429) return { ok: false, status: res.status, message: 'rate limited' }
    return { ok: false, status: res.status, message: 'github error' }
  } catch {
    return { ok: false, status: 502, message: 'github unreachable' }
  }
}

/** Successful results refresh daily and are kept up to a week; failures are retried after about a minute. */
function setLifetime(result: GitHubResult<unknown>) {
  if (result.ok) cacheLife('days')
  else cacheLife('minutes')
}

export async function getUser(user: string) {
  'use cache'
  const result = await request<{ followers: number; public_repos: number; public_gists: number }>(`/users/${user}`)
  setLifetime(result)
  if (!result.ok) return result
  const { followers, public_repos, public_gists } = result.data
  return { ok: true as const, data: { followers, publicRepos: public_repos, publicGists: public_gists } }
}
