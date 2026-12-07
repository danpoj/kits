// Verdana advance widths (units per em = 2048) for printable ASCII (0x20–0x7E).
// SVG in <img> can't measure text, so badge width is computed from this table.
// prettier-ignore
const VERDANA_WIDTHS = [
  720, 823, 940, 1716, 1303, 2215, 1499, 550, 909, 909, 1303, 1716, 745, 909, 745, 1303, // ' ' – '/'
  1303, 1303, 1303, 1303, 1303, 1303, 1303, 1303, 1303, 1303, 909, 909, 1716, 1716, 1716, 1110, // '0' – '?'
  2048, 1401, 1405, 1430, 1577, 1294, 1178, 1587, 1540, 862, 931, 1423, 1145, 1726, 1532, 1612, // '@' – 'O'
  1235, 1612, 1424, 1405, 1240, 1499, 1401, 2025, 1403, 1239, 1405, 909, 1303, 909, 1716, 1303, // 'P' – '_'
  1303, 1229, 1276, 1067, 1276, 1220, 720, 1276, 1296, 562, 705, 1193, 562, 1995, 1296, 1243, // '`' – 'o'
  1276, 1276, 874, 1067, 807, 1296, 1193, 1665, 1193, 1193, 1069, 1300, 909, 1300, 1716, // 'p' – '~'
]

const UNITS_PER_EM = 2048
const AVERAGE_WIDTH = 1303
// Fallback fonts render CJK/Hangul a bit narrower than a full em.
const WIDE_WIDTH = 1850

// CJK, Hangul, fullwidth forms and emoji take roughly a full em.
export function isWide(codePoint: number) {
  return (
    (codePoint >= 0x1100 && codePoint <= 0x115f) ||
    (codePoint >= 0x2600 && codePoint <= 0x27bf) ||
    (codePoint >= 0x2b00 && codePoint <= 0x2bff) ||
    (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xff00 && codePoint <= 0xff60) ||
    (codePoint >= 0x1f300 && codePoint <= 0x1faff)
  )
}

/** True when the text has glyphs that aren't Verdana, so the measured width is only an estimate. */
export function hasWideChars(text: string) {
  for (const char of text) if (isWide(char.codePointAt(0)!)) return true
  return false
}

export function measureText(text: string, fontSize = 11) {
  let units = 0
  for (const char of text) {
    const codePoint = char.codePointAt(0)!
    if (codePoint >= 0x20 && codePoint <= 0x7e) units += VERDANA_WIDTHS[codePoint - 0x20]
    else if (isWide(codePoint)) units += WIDE_WIDTH
    else units += AVERAGE_WIDTH
  }
  return (units / UNITS_PER_EM) * fontSize
}
