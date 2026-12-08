// Shared by the API and the demo page, so keep this file free of server-only imports.

export const STATS = {
  stars: { label: 'total stars', description: 'Stars on own public repos' },
  commits: { label: 'total commits', description: 'Commits in the last year' },
  prs: { label: 'total PRs', description: 'Pull requests opened, all time' },
  issues: { label: 'total issues', description: 'Issues opened, all time' },
  contribs: { label: 'contributed to', description: 'Repos contributed to in the last year' },
  merged: { label: 'merged PRs', description: 'Pull requests merged, all time' },
  reviews: { label: 'total reviews', description: 'Pull request reviews in the last year' },
  contributions: { label: 'total contributions', description: 'Everything on the contribution graph' },
  forks: { label: 'total forks', description: 'Forks of own public repos' },
  followers: { label: 'followers', description: 'Followers' },
  following: { label: 'following', description: 'Accounts followed' },
  repos: { label: 'public repos', description: 'Public repos owned' },
  gists: { label: 'gists', description: 'Gists' },
  discussions: { label: 'discussions', description: 'Discussions started' },
  answers: { label: 'answers', description: 'Discussion answers marked as accepted' },
  orgs: { label: 'organizations', description: 'Public organization memberships' },
  streak: { label: 'current streak', description: 'Consecutive days with contributions, up to today' },
  longest: { label: 'longest streak', description: 'Longest streak in the last year' },
  joined: { label: 'joined', description: 'Year the account was created' },
} as const

export type StatKey = keyof typeof STATS

export const STAT_KEYS = Object.keys(STATS) as StatKey[]

export const DEFAULT_STATS: StatKey[] = ['stars', 'commits', 'prs', 'issues', 'contribs']

export const CARD_THEMES = ['dark', 'light'] as const
export type CardTheme = (typeof CARD_THEMES)[number]

/** stacked: label above value. inline: label left, value right, in a shorter row. */
export const STAT_LAYOUTS = ['stacked', 'inline'] as const
export type StatLayout = (typeof STAT_LAYOUTS)[number]
