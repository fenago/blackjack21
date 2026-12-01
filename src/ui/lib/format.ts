/**
 * Number and label formatting (tokens.md section 3): true minus, explicit plus, thousands separators.
 */
const MINUS = '−'
const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const compactFmt = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export const fmtInt = (n: number): string => (n < 0 ? MINUS : '') + intFmt.format(Math.abs(Math.round(n)))
export const fmtCompact = (n: number): string => (n < 0 ? MINUS : '') + compactFmt.format(Math.abs(n)).toLowerCase()

export function fmtFixed(n: number, decimals = 2): string {
  const s = new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Math.abs(n))
  const zero = Number(Math.abs(n).toFixed(decimals)) === 0
  return (n < 0 && !zero ? MINUS : '') + s
}

/** Signed number: "+0.62", "−0.48", "0.00". */
export function fmtSigned(n: number, decimals = 2): string {
  const zero = Number(Math.abs(n).toFixed(decimals)) === 0
  return (n > 0 && !zero ? '+' : '') + fmtFixed(n, decimals)
}

/** Signed percent from a fraction-of-a-unit number: 0.0062 -> "+0.62%". */
export const fmtPct = (fraction: number, decimals = 2): string => `${fmtSigned(fraction * 100, decimals)}%`

/** Signed integer for chips: "+10", "−10", "0". */
export const fmtSignedInt = (n: number): string => (n > 0 ? '+' : '') + fmtInt(n)

/** Elapsed time "0:07", "1:23". */
export function fmtElapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** "4.2 s" */
export const fmtSeconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`
