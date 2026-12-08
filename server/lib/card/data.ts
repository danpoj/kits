import { cacheLife } from 'next/cache'

import { getUser, type GitHubResult } from '../github'

const GRAPHQL = 'https://api.github.com/graphql'
/** Star totals page through owned repos; this caps it at 1,000 repos. */
const MAX_REPO_PAGES = 10

export type Level = 0 | 1 | 2 | 3 | 4
export type Language = { name: string; color: string; size: number }

/** Everything a card can show. Counts are plain numbers; formatting happens at render time. */
export type Profile = {
  login: string
  name: string | null
  location: string | null
  company: string | null
  avatar: string | null
  createdAt: string
  /** When this snapshot was taken (results are cached). */
  fetchedAt: string
  stats: {
    stars: number
    forks: number
    commits: number
    prs: number
    merged: number
    reviews: number
    issues: number
    contribs: number
    contributions: number
    followers: number
    following: number
    repos: number
    gists: number
    discussions: number
    answers: number
    orgs: number
    streak: number
    longest: number
  }
  /** One entry per day for the last year, oldest first. */
  calendar: { date: string; count: number; level: Level }[]
  /** Share of code by size across the user's own public, non-fork repos, largest first. */
  languages: Language[]
}

type RepoNode = {
  stargazerCount: number
  forkCount: number
  languages?: { edges: { size: number; node: { name: string; color: string | null } }[] }
}

type RepoPage = {
  nodes: RepoNode[]
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
}

/*
 * The profile is fetched as four queries sent at once. GitHub gives one GraphQL query about ten seconds;
 * for busy accounts the contribution calendar and repositoriesContributedTo each take several seconds,
 * so asking for everything in one query times out (502/504) while the split queries finish in parallel.
 */

const PROFILE_QUERY = /* GraphQL */ `
  query ($login: String!) {
    user(login: $login) {
      login
      name
      location
      company
      createdAt
      avatarUrl(size: 160)
      followers {
        totalCount
      }
      following {
        totalCount
      }
      organizations {
        totalCount
      }
      pullRequests {
        totalCount
      }
      mergedPullRequests: pullRequests(states: MERGED) {
        totalCount
      }
      issues {
        totalCount
      }
      repositoryDiscussions {
        totalCount
      }
      repositoryDiscussionComments(onlyAnswers: true) {
        totalCount
      }
      publicRepos: repositories(ownerAffiliations: OWNER, privacy: PUBLIC) {
        totalCount
      }
    }
  }
`

const CONTRIBUTIONS_QUERY = /* GraphQL */ `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestReviewContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`

const CONTRIBUTED_TO_QUERY = /* GraphQL */ `
  query ($login: String!) {
    user(login: $login) {
      repositoriesContributedTo(first: 1, contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) {
        totalCount
      }
    }
  }
`

/** The first page of repos also carries languages; later pages only need star and fork counts. */
const TOP_REPOS_QUERY = /* GraphQL */ `
  query ($login: String!) {
    user(login: $login) {
      repositories(
        first: 100
        ownerAffiliations: OWNER
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        nodes {
          stargazerCount
          forkCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`

const REPOS_QUERY = /* GraphQL */ `
  query ($login: String!, $after: String) {
    user(login: $login) {
      repositories(
        first: 100
        after: $after
        ownerAffiliations: OWNER
        privacy: PUBLIC
        isFork: false
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        nodes {
          stargazerCount
          forkCount
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`

async function graphql<T>(query: string, variables: Record<string, unknown>): Promise<GitHubResult<T>> {
  const token = process.env.GITHUB_TOKEN
  // The GraphQL API has no anonymous access.
  if (!token) return { ok: false, status: 500, message: 'GITHUB_TOKEN is not set' }

  try {
    const res = await fetch(GRAPHQL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'kits-cards',
      },
      body: JSON.stringify({ query, variables }),
    })
    if (res.status === 401) return { ok: false, status: 401, message: 'bad GITHUB_TOKEN' }
    if (res.status === 403 || res.status === 429) return { ok: false, status: res.status, message: 'rate limited' }
    if (!res.ok) return { ok: false, status: res.status, message: 'github error' }

    const body = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] }
    const error = body.errors?.[0]
    if (error?.type === 'NOT_FOUND') return { ok: false, status: 404, message: 'user not found' }
    if (error?.type === 'RATE_LIMITED') return { ok: false, status: 429, message: 'rate limited' }
    if (error || !body.data) return { ok: false, status: 502, message: 'github error' }
    return { ok: true, data: body.data }
  } catch {
    return { ok: false, status: 502, message: 'github unreachable' }
  }
}

const LEVELS: Record<string, Level> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
}

/** Current streak counts back from today; a quiet today doesn't break it yet. */
function streaks(days: { count: number }[]) {
  let longest = 0
  let run = 0
  for (const day of days) {
    run = day.count > 0 ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  let current = 0
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++
    else if (i !== days.length - 1) break
  }
  return { current, longest }
}

function topLanguages(repos: RepoNode[]): Language[] {
  const totals = new Map<string, Language>()
  for (const repo of repos) {
    for (const { size, node } of repo.languages?.edges ?? []) {
      const entry = totals.get(node.name) ?? { name: node.name, color: node.color ?? '#858585', size: 0 }
      entry.size += size
      totals.set(node.name, entry)
    }
  }
  return [...totals.values()].sort((a, b) => b.size - a.size).slice(0, 10)
}

/** Avatars are inlined: images inside an SVG served through <img> can't load external URLs. */
async function inlineImage(url: string) {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const type = res.headers.get('content-type') ?? 'image/png'
    const bytes = Buffer.from(await res.arrayBuffer())
    return `data:${type};base64,${bytes.toString('base64')}`
  } catch {
    return null
  }
}

type ProfileResponse = {
  user: {
    login: string
    name: string | null
    location: string | null
    company: string | null
    createdAt: string
    avatarUrl: string
    followers: { totalCount: number }
    following: { totalCount: number }
    organizations: { totalCount: number }
    pullRequests: { totalCount: number }
    mergedPullRequests: { totalCount: number }
    issues: { totalCount: number }
    repositoryDiscussions: { totalCount: number }
    repositoryDiscussionComments: { totalCount: number }
    publicRepos: { totalCount: number }
  } | null
}

type ContributionsResponse = {
  user: {
    contributionsCollection: {
      totalCommitContributions: number
      totalPullRequestReviewContributions: number
      contributionCalendar: {
        totalContributions: number
        weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }[]
      }
    }
  } | null
}

type ContributedToResponse = { user: { repositoriesContributedTo: { totalCount: number } } | null }

type ReposResponse = { user: { repositories: RepoPage } | null }

/**
 * Remote, so every serverless instance shares one cache: a cold instance reuses a profile another one
 * already fetched instead of calling GitHub again. Entries reset on each deploy.
 */
export async function getProfile(login: string): Promise<GitHubResult<Profile>> {
  'use cache: remote'
  const to = new Date()
  const from = new Date(to.getTime() - 365 * 24 * 60 * 60 * 1000)

  const variables = { login }
  // None of these depend on each other, so they all go out at once. Fine-grained tokens can't read
  // gists over GraphQL, so that one count comes from REST.
  const [profile, contributions, contributedTo, topRepos, rest] = await Promise.all([
    graphql<ProfileResponse>(PROFILE_QUERY, variables),
    graphql<ContributionsResponse>(CONTRIBUTIONS_QUERY, { login, from: from.toISOString(), to: to.toISOString() }),
    graphql<ContributedToResponse>(CONTRIBUTED_TO_QUERY, variables),
    graphql<ReposResponse>(TOP_REPOS_QUERY, variables),
    getUser(login),
  ])
  const failed = [profile, contributions, contributedTo, topRepos].find((result) => !result.ok)
  if (failed) {
    cacheLife('minutes')
    return failed
  }
  const user = profile.ok ? profile.data.user : null
  const collection = contributions.ok ? contributions.data.user?.contributionsCollection : undefined
  const contributedCount = contributedTo.ok ? contributedTo.data.user?.repositoriesContributedTo.totalCount : undefined
  const firstPage = topRepos.ok ? topRepos.data.user?.repositories : undefined
  if (!user || !collection || contributedCount === undefined || !firstPage) {
    cacheLife('minutes')
    return { ok: false, status: 404, message: 'user not found' }
  }

  // Repos come sorted by stars, so paging can stop at the first page that ends with an unstarred repo.
  const repos: RepoNode[] = [...firstPage.nodes]
  let page = firstPage.pageInfo
  for (let i = 1; i < MAX_REPO_PAGES && page.hasNextPage && (repos.at(-1)?.stargazerCount ?? 0) > 0; i++) {
    const next = await graphql<ReposResponse>(REPOS_QUERY, { login, after: page.endCursor })
    if (!next.ok || !next.data.user) break
    repos.push(...next.data.user.repositories.nodes)
    page = next.data.user.repositories.pageInfo
  }

  const calendar = collection.contributionCalendar.weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVELS[day.contributionLevel] ?? 0,
    }))
  )
  const { current, longest } = streaks(calendar)

  cacheLife('hours')
  return {
    ok: true,
    data: {
      login: user.login,
      name: user.name,
      location: user.location,
      company: user.company,
      avatar: await inlineImage(user.avatarUrl),
      createdAt: user.createdAt,
      fetchedAt: to.toISOString(),
      stats: {
        stars: repos.reduce((sum, r) => sum + r.stargazerCount, 0),
        forks: repos.reduce((sum, r) => sum + r.forkCount, 0),
        commits: collection.totalCommitContributions,
        prs: user.pullRequests.totalCount,
        merged: user.mergedPullRequests.totalCount,
        reviews: collection.totalPullRequestReviewContributions,
        issues: user.issues.totalCount,
        contribs: contributedCount,
        contributions: collection.contributionCalendar.totalContributions,
        followers: user.followers.totalCount,
        following: user.following.totalCount,
        repos: user.publicRepos.totalCount,
        gists: rest.ok ? rest.data.publicGists : 0,
        discussions: user.repositoryDiscussions.totalCount,
        answers: user.repositoryDiscussionComments.totalCount,
        orgs: user.organizations.totalCount,
        streak: current,
        longest,
      },
      calendar,
      languages: topLanguages(firstPage.nodes),
    },
  }
}
