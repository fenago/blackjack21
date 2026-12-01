/**
 * Seeded PRNG: sfc32 seeded through splitmix32. Pure; never use Math.random in engine/sim code.
 */

/** splitmix32 stream: good for expanding one 32-bit seed into several state words. */
export function splitmix32(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x9e3779b9) | 0
    let t = a ^ (a >>> 16)
    t = Math.imul(t, 0x21f0aaad)
    t ^= t >>> 15
    t = Math.imul(t, 0x735a2d97)
    return (t ^ (t >>> 15)) >>> 0
  }
}

/** sfc32 generator returning uint32 values. */
export function sfc32(seed: number): () => number {
  const sm = splitmix32(seed)
  let a = sm() | 0, b = sm() | 0, c = sm() | 0, d = sm() | 0
  const rng = () => {
    const t = (((a + b) | 0) + d) | 0
    d = (d + 1) | 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) | 0
    c = (c << 21) | (c >>> 11)
    c = (c + t) | 0
    return t >>> 0
  }
  for (let i = 0; i < 12; i++) rng() // warm up
  return rng
}

/** Unbiased integer in [0, n) by rejection sampling (no modulo bias). */
export function randInt(rng: () => number, n: number): number {
  const limit = 0x1_0000_0000 - (0x1_0000_0000 % n)
  let x: number
  do { x = rng() } while (x >= limit)
  return x % n
}

/** Derive an independent 32-bit seed for sub-stream `index` (e.g. shoe N) of a session seed. */
export function mixSeed(seed: number, index: number): number {
  let h = Math.imul((seed | 0) ^ 0x85ebca6b, 0xc2b2ae35)
  h ^= Math.imul((index | 0) + 0x632be5ab, 0x27d4eb2f)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return h >>> 0
}

/** In-place Fisher-Yates shuffle with an injected RNG. */
export function shuffleInPlace<T>(arr: T[], rng: () => number, end = arr.length): void {
  for (let i = end - 1; i > 0; i--) {
    const j = randInt(rng, i + 1)
    const t = arr[i]
    arr[i] = arr[j]
    arr[j] = t
  }
}
