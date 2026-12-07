const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

/** 1234 → "1.2k", 138234 → "138.2k", 2500000 → "2.5m" */
export function formatCount(n: number) {
  return compact.format(n).toLowerCase()
}

const DAY = 24 * 60 * 60 * 1000

/** "today", "yesterday", "3 days ago", "2 months ago", "1 year ago" */
export function formatAge(date: Date, now = Date.now()) {
  const days = Math.floor((now - date.getTime()) / DAY)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days} days ago`
  const months = Math.floor(days / 30)
  if (months < 12) return months === 1 ? '1 month ago' : `${months} months ago`
  const years = Math.floor(days / 365)
  return years <= 1 ? '1 year ago' : `${years} years ago`
}

/** Fresher activity gets a greener color. */
export function ageColor(date: Date, now = Date.now()) {
  const days = (now - date.getTime()) / DAY
  if (days < 7) return 'brightgreen'
  if (days < 30) return 'green'
  if (days < 90) return 'yellowgreen'
  if (days < 180) return 'yellow'
  if (days < 365) return 'orange'
  return 'red'
}
