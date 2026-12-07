const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

/** 1234 → "1.2k", 138234 → "138.2k", 2500000 → "2.5m" */
export function formatCount(n: number) {
  return compact.format(n).toLowerCase()
}
