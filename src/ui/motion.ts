/**
 * Blackjack21 motion tokens for Motion (motion/react).
 * Owner: Lumen (ui-designer). Source of truth for VALUES: the motion-ux-principles
 * skill (Juni). CSS twin: --motion-* variables in src/ui/theme.css.
 * Visual usage per moment: docs/ui/motion-specs.md (MV-01 ... MV-13).
 *
 * Units: Motion uses SECONDS. No imports here on purpose (pure data, tree-shakeable,
 * usable from tests). Every preset has a reduced-motion twin; pick with `choose()`.
 */

/** Durations in seconds. */
export const duration = {
  instant: 0.1,
  fast: 0.15,
  base: 0.25,
  deal: 0.3,
  flip: 0.4,
  slow: 0.4,
  countUp: 0.9,
  celebrate: 1.2, // maximum, never blocks input
} as const;

/** Staggers in seconds (start-to-start). */
export const stagger = {
  deal: 0.12,
  list: 0.06,
} as const;

/** Cubic-bezier easings. */
export const ease = {
  standard: [0.2, 0, 0, 1],
  enter: [0, 0, 0.2, 1],
  exit: [0.4, 0, 1, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** Exit durations are ~75% of the matching enter duration. */
export const exitOf = (enterSeconds: number): number => Math.round(enterSeconds * 0.75 * 1000) / 1000;

/** Spring presets. */
export const spring = {
  snappy: { type: 'spring', stiffness: 400, damping: 30 },
  bouncy: { type: 'spring', stiffness: 260, damping: 18 },
  gentle: { type: 'spring', stiffness: 170, damping: 26 },
} as const;

/** Distances, angles and scales used by the visual specs (px / deg / unitless). */
export const distance = {
  pressScale: 0.97, // action buttons (MI-04)
  chipPressScale: 0.96, // chips (MI-03)
  dealRotateFrom: -8, // deg, card leaves the shoe tilted
  dealScaleFrom: 0.92,
  dealSettleJitter: 1.5, // deg, random ±, applied once on landing (seeded by card index)
  flipPerspective: 800, // px
  chipStackOffset: 2, // px vertical per chip in a stack
  chipNudgeX: 4, // px, over-limit nudge amplitude
  activeHandLift: -8, // px translateY of the active split hand
  inactiveHandCardOpacity: 0.7, // finished split hands: card images only, never text
  riseSheet: 24, // px
  riseBanner: 12,
  riseHint: 8,
  riseList: 12,
  riseToast: 12,
  clearTableDrift: 24, // px toward discard (up-left) when the table clears
} as const;

/** Shared reduced-motion fade: opacity only, duration.fast. */
export const reducedFade = { duration: duration.fast, ease: ease.standard } as const;

/** Ready-made transitions (full motion). Use with `choose(reduced, t.x, t.xReduced)`. */
export const transition = {
  // MV-01 card deal: per card; delay = index * stagger.deal
  deal: { duration: duration.deal, ease: ease.enter },
  dealShadowSettle: { duration: duration.fast, ease: ease.standard },
  // MV-02 hole-card flip
  flip: { duration: duration.flip, ease: ease.standard },
  // MV-03 chips
  chipPress: { duration: duration.instant, ease: ease.standard },
  chipTravel: spring.bouncy,
  chipSettle: spring.snappy,
  // MV-04 buttons
  press: spring.snappy,
  hover: { duration: duration.fast, ease: ease.standard },
  // MV-05/06 result banner
  bannerEnter: { duration: duration.base, ease: ease.enter },
  bannerExit: { duration: duration.fast, ease: ease.exit },
  shimmer: { duration: duration.celebrate, ease: ease.standard },
  // MV-07 coach hint, MV-10 toast
  hintEnter: { duration: duration.base, ease: ease.enter },
  hintExit: { duration: duration.fast, ease: ease.exit },
  toastEnter: { duration: duration.base, ease: ease.enter },
  toastExit: { duration: duration.fast, ease: ease.exit },
  // Sheets / panels / layout
  sheetEnter: spring.gentle,
  sheetExit: { duration: exitOf(duration.slow), ease: ease.exit },
  layout: spring.gentle,
  activeHand: spring.gentle,
  // MV-08 progress, MV-09 results, MV-11 count-up
  progress: { duration: duration.base, ease: ease.standard },
  listItem: { duration: duration.base, ease: ease.enter },
  countUp: { duration: duration.countUp, ease: ease.standard },
  chartDraw: { duration: duration.slow, ease: ease.enter },
  // MV-12 table clear
  clearTable: { duration: duration.base, ease: ease.exit },
} as const;

/** Pick the reduced variant when reduced motion is on (OS or Settings). */
export function choose<T, R>(reduced: boolean, full: T, reducedVariant: R): T | R {
  return reduced ? reducedVariant : full;
}

/**
 * Motion `variants` for the recurring moments. `custom` = index for staggers.
 * Reduced twins keep order and meaning, drop travel/scale/rotation.
 */
export const variants = {
  card: {
    // `from` = shoe offset relative to the slot, measured at runtime: { x, y }
    initial: (from: { x: number; y: number }) => ({
      x: from.x,
      y: from.y,
      rotate: distance.dealRotateFrom,
      scale: distance.dealScaleFrom,
      opacity: 1,
    }),
    landed: (i: number) => ({
      x: 0,
      y: 0,
      rotate: (((i * 7919) % 3) - 1) * distance.dealSettleJitter, // deterministic -1.5 | 0 | +1.5 deg
      scale: 1,
      transition: { ...transition.deal, delay: i * stagger.deal },
    }),
  },
  cardReduced: {
    initial: { opacity: 0 },
    landed: { opacity: 1, transition: reducedFade },
  },
  banner: {
    hidden: { opacity: 0, y: distance.riseBanner, scale: 0.98 },
    shown: { opacity: 1, y: 0, scale: 1, transition: transition.bannerEnter },
    exit: { opacity: 0, transition: transition.bannerExit },
  },
  hint: {
    hidden: { opacity: 0, y: distance.riseHint },
    shown: { opacity: 1, y: 0, transition: transition.hintEnter },
    exit: { opacity: 0, transition: transition.hintExit },
  },
  toast: {
    hidden: { opacity: 0, y: -distance.riseToast },
    shown: { opacity: 1, y: 0, transition: transition.toastEnter },
    exit: { opacity: 0, transition: transition.toastExit },
  },
  sheet: {
    hidden: { opacity: 0, y: distance.riseSheet },
    shown: { opacity: 1, y: 0, transition: transition.sheetEnter },
    exit: { opacity: 0, y: distance.riseSheet / 2, transition: transition.sheetExit },
  },
  listItem: {
    hidden: { opacity: 0, y: distance.riseList },
    shown: (i: number) => ({ opacity: 1, y: 0, transition: { ...transition.listItem, delay: i * stagger.list } }),
  },
  fadeReduced: {
    hidden: { opacity: 0 },
    shown: { opacity: 1, transition: reducedFade },
    exit: { opacity: 0, transition: reducedFade },
  },
} as const;

/** Throttle for live simulation UI (MI-08: <= 5 updates per second). */
export const simUiThrottleMs = 200;

export type MotionDuration = keyof typeof duration;
export type MotionEase = keyof typeof ease;
export type MotionSpring = keyof typeof spring;
