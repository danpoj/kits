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
    'User-Agent': 'kits-badges',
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

/** Successful results live for an hour; failures are retried after about a minute. */
function setLifetime(result: GitHubResult<unknown>) {
  if (result.ok) cacheLife('hours')
  else cacheLife('minutes')
}

export type Repo = {
  stargazers_count: number
  forks_count: number
  language: string | null
  license: { spdx_id: string | null; name: string } | null
}

export async function getRepo(owner: string, repo: string) {
  'use cache'
  const result = await request<Repo>(`/repos/${owner}/${repo}`)
  setLifetime(result)
  if (!result.ok) return result
  // Keep only what badges need, so the cache entry stays small.
  const { stargazers_count, forks_count, language, license } = result.data
  return {
    ok: true as const,
    data: {
      stargazers_count,
      forks_count,
      language,
      license: license && { spdx_id: license.spdx_id, name: license.name },
    },
  }
}

export async function getLatestRelease(owner: string, repo: string) {
  'use cache'
  const result = await request<{ tag_name: string; prerelease: boolean }>(`/repos/${owner}/${repo}/releases/latest`)
  setLifetime(result)
  if (!result.ok) return result
  return { ok: true as const, data: { tag: result.data.tag_name, prerelease: result.data.prerelease } }
}

export async function getLastCommitDate(owner: string, repo: string) {
  'use cache'
  const result = await request<{ commit: { committer: { date: string } } }[]>(
    `/repos/${owner}/${repo}/commits?per_page=1`
  )
  setLifetime(result)
  if (!result.ok) return result
  const date = result.data[0]?.commit.committer.date
  if (!date) return { ok: false as const, status: 404, message: 'no commits' }
  return { ok: true as const, data: { date } }
}

export async function getUser(user: string) {
  'use cache'
  const result = await request<{ followers: number; public_repos: number; public_gists: number }>(`/users/${user}`)
  setLifetime(result)
  if (!result.ok) return result
  const { followers, public_repos, public_gists } = result.data
  return { ok: true as const, data: { followers, publicRepos: public_repos, publicGists: public_gists } }
}

export type WorkflowRun = {
  status: string
  conclusion: string | null
}

export async function getLatestWorkflowRun(owner: string, repo: string, workflow: string, branch?: string) {
  'use cache'
  const query = new URLSearchParams({ per_page: '1' })
  if (branch) query.set('branch', branch)
  const result = await request<{ workflow_runs: WorkflowRun[] }>(
    `/repos/${owner}/${repo}/actions/workflows/${workflow}/runs?${query}`
  )
  // CI status changes quickly, so even successful lookups are refreshed every minute.
  cacheLife('minutes')
  if (!result.ok) return result
  const run = result.data.workflow_runs[0]
  if (!run) return { ok: false as const, status: 404, message: 'no runs' }
  return { ok: true as const, data: { status: run.status, conclusion: run.conclusion } }
}
