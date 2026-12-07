// Shared by the API and the demo page, so keep this file free of server-only imports.

export const STATS = {
  stars: { label: 'Stars earned', description: 'Stars on own public repos' },
  commits: { label: 'Commits · 1y', description: 'Commits in the last year' },
  prs: { label: 'Pull requests', description: 'Pull requests opened, all time' },
  issues: { label: 'Issues', description: 'Issues opened, all time' },
  contribs: { label: 'Contributed to', description: 'Repos contributed to in the last year' },
  merged: { label: 'PRs merged', description: 'Pull requests merged, all time' },
  reviews: { label: 'Reviews · 1y', description: 'Pull request reviews in the last year' },
  contributions: { label: 'Contributions · 1y', description: 'Everything on the contribution graph' },
  forks: { label: 'Forks earned', description: 'Forks of own public repos' },
  followers: { label: 'Followers', description: 'Followers' },
  following: { label: 'Following', description: 'Accounts followed' },
  repos: { label: 'Public repos', description: 'Public repos owned' },
  gists: { label: 'Gists', description: 'Gists' },
  discussions: { label: 'Discussions', description: 'Discussions started' },
  answers: { label: 'Answers', description: 'Discussion answers marked as accepted' },
  orgs: { label: 'Organizations', description: 'Public organization memberships' },
  streak: { label: 'Current streak', description: 'Consecutive days with contributions, up to today' },
  longest: { label: 'Longest streak', description: 'Longest streak in the last year' },
  joined: { label: 'Joined', description: 'Year the account was created' },
} as const

export type StatKey = keyof typeof STATS

export const STAT_KEYS = Object.keys(STATS) as StatKey[]

export const DEFAULT_STATS: StatKey[] = ['stars', 'commits', 'prs', 'issues', 'contribs']

export const CARD_THEMES = ['dark', 'light', 'auto'] as const
export type CardTheme = (typeof CARD_THEMES)[number]

/** stacked: label above value. inline: label left, value right, in a shorter row. */
export const STAT_LAYOUTS = ['stacked', 'inline'] as const
export type StatLayout = (typeof STAT_LAYOUTS)[number]
