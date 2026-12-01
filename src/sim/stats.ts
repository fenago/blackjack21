/**
 * Online statistics for the simulator. Pure.
 * Formulas (interfaces.md / simulation-statistics): evPerHand = net / n, sd = Welford sample SD,
 * ci95 = mean +/- 1.96 sd / sqrt(n), houseEdge = -net / totalInitialBet, evPerUnitWagered = net / totalWagered.
 */

/** Numerically stable running mean and variance (Welford). */
export class Welford {
  n = 0
  mean = 0
  m2 = 0
  add(x: number): void {
    this.n++
    const d = x - this.mean
    this.mean += d / this.n
    this.m2 += d * (x - this.mean)
  }
  /** Sample variance (n - 1); 0 for fewer than two values. */
  variance(): number {
    return this.n > 1 ? this.m2 / (this.n - 1) : 0
  }
  sd(): number {
    return Math.sqrt(this.variance())
  }
  /** 95% normal-approximation confidence interval of the mean. */
  ci95(): [number, number] {
    return ci95(this.mean, this.sd(), this.n)
  }
}

export const Z95 = 1.96

/** mean +/- 1.96 sd / sqrt(n); collapses to [mean, mean] when n < 2. */
export function ci95(mean: number, sd: number, n: number): [number, number] {
  if (n < 2) return [mean, mean]
  const h = (Z95 * sd) / Math.sqrt(n)
  return [mean - h, mean + h]
}

/** Rounds between bankroll samples so that at most `points` values (start included) are kept. */
export function seriesStride(hands: number, points: number): number {
  const p = Math.max(2, Math.floor(points))
  return Math.max(1, Math.ceil(hands / (p - 1)))
}

/**
 * Downsampled bankroll series: value at round 0, then every `every` rounds, plus the final
 * value when `hands` is not a multiple of `every`. Never more than `points` values.
 */
export class SeriesSampler {
  readonly values: number[]
  readonly every: number
  constructor(every: number, start: number) {
    this.every = every
    this.values = [start]
  }
  /** Call after round `round` (1-based) with the bankroll after it. */
  add(round: number, bankroll: number): void {
    if (round % this.every === 0) this.values.push(bankroll)
  }
  /** Call once at the end. */
  finish(hands: number, bankroll: number): number[] {
    if (hands % this.every !== 0) this.values.push(bankroll)
    return this.values
  }
}
