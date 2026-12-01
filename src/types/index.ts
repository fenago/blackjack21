/**
 * Blackjack21 canonical contracts.
 *
 * Owner: Kai (solution-architect). Explained in docs/architecture/interfaces.md.
 * Changing anything here is a contract change: propose it to Kai, who records an ADR
 * and updates interfaces.md in the same change.
 *
 * Rules for this file:
 * - Types plus a few constants only. No logic, no imports from other src/ folders.
 * - Everything that crosses the Web Worker boundary is structured-clone safe
 *   (plain objects, arrays, numbers, strings, booleans, null).
 * - Money is always in betting units (number), never currency.
 *
 * Educational use only: no real-money gambling advice.
 */

/* ------------------------------------------------------------------ */
/* Cards                                                               */
/* ------------------------------------------------------------------ */

/** Card suit, exactly as the Deck of Cards API spells it. */
export type Suit = 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS';

/** Card value, exactly as the Deck of Cards API spells it. A ten is "10" here but "0" in `Card.code`. */
export type CardValue =
  | 'ACE' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | 'JACK' | 'QUEEN' | 'KING';

/**
 * Blackjack rank used by strategies, charts and counting: all ten-valued cards collapse to "10".
 * Matches the column/row keys in data/strategy/*.json.
 */
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10';

/**
 * A playing card in the exact Deck of Cards API shape, so ApiShoe and LocalShoe are
 * indistinguishable to the engine and the UI.
 * `code` = rank char + suit char, e.g. "KS", "0H" (ten of hearts), "AD".
 * Always render `image` / `images.svg` as given (the Ace of Diamonds file is aceDiamonds.png).
 */
export interface Card {
  code: string;
  value: CardValue;
  suit: Suit;
  /** PNG URL. */
  image: string;
  images: { svg: string; png: string };
}

/** Card back image (Deck of Cards API static asset). Preload it; use for the hole card. */
export const CARD_BACK_URL = 'https://deckofcardsapi.com/static/img/back.png';

/* ------------------------------------------------------------------ */
/* Shoes                                                               */
/* ------------------------------------------------------------------ */

/** Which implementation is dealing. `local` is also used when Play falls back from the API. */
export type ShoeKind = 'api' | 'local';

/**
 * A multi-deck shoe. Implemented by ApiShoe (Play, Deck of Cards API) and LocalShoe
 * (seeded; Strategy Lab, tests, Play fallback, `?shoe=local&seed=n`). See ADR 0002.
 *
 * The engine never calls a shoe directly: the caller (useRound hook or sim runner) draws
 * `RoundState.cardsNeeded` cards and feeds them in with a `cards` event.
 */
export interface ShoeProvider {
  /** Current dealing implementation. A resilient Play shoe may change from 'api' to 'local' after fallback. */
  readonly kind: ShoeKind;
  /** Build and shuffle a fresh shoe of `decks` decks (penetration comes from the constructor options). */
  newShoe(decks: number): Promise<void>;
  /** Deal `n` cards from the top. Rejects if fewer than `n` cards are available. Never wraps silently. */
  draw(n: number): Promise<Card[]>;
  /** Undrawn cards left in the shoe. */
  remaining(): number;
  /** Total cards in a full shoe (decks x 52). Used for the shoe indicator and true count. */
  size(): number;
  /** True once the cut card (penetration) has been reached. Checked between rounds only. */
  needsReshuffle(): boolean;
  /** Rebuild and shuffle the full shoe. Call only when no round is in progress. */
  reshuffle(): Promise<void>;
}

/** Constructor options for the seeded LocalShoe. Same seed + same options = same card order. */
export interface LocalShoeOptions {
  decks: number;
  /** Fraction of the shoe dealt before the cut card, 0.5..0.9. */
  penetration: number;
  /** 32-bit integer seed. */
  seed: number;
}

/** Something the shoe wants the player to know about (UI shows a calm, dismissible notice). */
export type ShoeNotice =
  | { type: 'reshuffled' }
  | { type: 'new-shoe'; reason: 'expired' | 'started' }
  | { type: 'retrying'; attempt: number }
  | { type: 'fallback-local'; reason: string };

/** Constructor options for ApiShoe (Deck of Cards API) with built-in retry and LocalShoe fallback. */
export interface ApiShoeOptions {
  decks: number;
  penetration: number;
  /** Default https://deckofcardsapi.com/api. Lets Harbor point it at a Netlify Function proxy later. */
  baseUrl?: string;
  /** Per-request timeout, default 5000 ms. */
  timeoutMs?: number;
  /** Retries per call before counting a failure, default 2 (backoff 300 ms, 900 ms). */
  retries?: number;
  /** Failures in a session before switching to LocalShoe for good, default 3. */
  failuresBeforeFallback?: number;
  /** Seed for the fallback LocalShoe. Default: random at construction (Play only; never in engine code). */
  fallbackSeed?: number;
  onNotice?: (notice: ShoeNotice) => void;
}

/**
 * Play-screen URL parameters (testability contract for Vera).
 * `?shoe=local&seed=<n>` makes Play deal from a seeded LocalShoe so e2e tests are repeatable.
 */
export interface PlayUrlParams {
  shoe: ShoeKind;
  /** Required when `shoe === 'local'` for determinism; ignored for 'api'. */
  seed: number | null;
}

/* ------------------------------------------------------------------ */
/* Rules                                                               */
/* ------------------------------------------------------------------ */

/** Hard totals a player may double on. Soft doubles are allowed only with 'any'. */
export type DoubleOn = 'any' | '9-11' | '10-11';

/** Surrender option. Only late surrender (after the dealer peeks) is modelled. */
export type SurrenderRule = 'none' | 'late';

/** Table rules. Semantics are defined by Vance in docs/strategy/rules-spec.md. */
export interface RulesConfig {
  /** Decks in the shoe. Basic-strategy charts cover 4-8 decks; 1-2 show an approximation warning. */
  decks: 1 | 2 | 4 | 6 | 8;
  /** H17 = true, S17 = false. */
  dealerHitsSoft17: boolean;
  /** DAS. */
  doubleAfterSplit: boolean;
  doubleOn: DoubleOn;
  surrender: SurrenderRule;
  /** 1.5 = 3:2, 1.2 = 6:5. */
  blackjackPays: 1.5 | 1.2;
  /** Maximum hands after splitting, 2..4. */
  maxSplitHands: number;
  resplitAces: boolean;
  hitSplitAces: boolean;
  /** US hole-card peek with an A or ten-value upcard. */
  dealerPeeks: boolean;
  /** Fraction of the shoe dealt before reshuffle, 0.5..0.9. */
  penetration: number;
}

/**
 * Project default (CLAUDE.md): 6 decks, S17, DAS, double any two, no surrender, 3:2,
 * dealer peeks, split to 4 hands, no resplitting aces, 75% penetration.
 */
export const DEFAULT_RULES: RulesConfig = {
  decks: 6,
  dealerHitsSoft17: false,
  doubleAfterSplit: true,
  doubleOn: 'any',
  surrender: 'none',
  blackjackPays: 1.5,
  maxSplitHands: 4,
  resplitAces: false,
  hitSplitAces: false,
  dealerPeeks: true,
  penetration: 0.75,
};

/** Ids of the built-in rule presets (docs/strategy/rules-spec.md section 1). */
export type RulesPresetId = '6d-s17-das-32' | '6d-h17-das-32' | '6d-s17-das-65' | '6d-s17-das-ls-32';

/** A named rule set for pickers. `label` and `description` are user-facing copy (Juni may refine). */
export interface RulesPreset {
  id: RulesPresetId;
  label: string;
  description: string;
  rules: RulesConfig;
}

/** Built-in presets, exactly Vance's draft list. Values must pass Dex's validateRules(). */
export const RULES_PRESETS: readonly RulesPreset[] = [
  { id: '6d-s17-das-32', label: '6 decks, S17, 3:2 (default)', description: 'Dealer stands on soft 17, double after split, blackjack pays 3:2.', rules: DEFAULT_RULES },
  { id: '6d-h17-das-32', label: '6 decks, H17, 3:2', description: 'Dealer hits soft 17. Slightly worse for the player.', rules: { ...DEFAULT_RULES, dealerHitsSoft17: true } },
  { id: '6d-s17-das-65', label: '6 decks, S17, 6:5', description: 'Default rules but blackjack pays only 6:5. Much worse for the player.', rules: { ...DEFAULT_RULES, blackjackPays: 1.2 } },
  { id: '6d-s17-das-ls-32', label: '6 decks, S17, late surrender, 3:2', description: 'Default rules plus late surrender: give up half your bet on your first two cards, after the dealer checks for blackjack. Slightly better for the player.', rules: { ...DEFAULT_RULES, surrender: 'late' } },
];

/** Default preset id. */
export const DEFAULT_PRESET_ID: RulesPresetId = '6d-s17-das-32';

/**
 * Play-table default (Dr. Lee, 2026-12-01): surrender on. The Lab, benchmarks and DEFAULT_RULES
 * keep surrender off ('6d-s17-das-32'); Play starts on the late-surrender preset.
 */
export const PLAY_DEFAULT_PRESET_ID: RulesPresetId = '6d-s17-das-ls-32';

/** Rules of the Play-table default preset (= RULES_PRESETS entry '6d-s17-das-ls-32'). */
export const PLAY_DEFAULT_RULES: RulesConfig = RULES_PRESETS.find((p) => p.id === PLAY_DEFAULT_PRESET_ID)!.rules;

/** Table betting limits in units. Martingale stops doubling at `max`. */
export interface TableLimits {
  min: number;
  max: number;
}

/** Strategy Lab limits: 1 to 500 units (real limits are what break Martingale). */
export const DEFAULT_LIMITS: TableLimits = { min: 1, max: 500 };

/** Play table limits in chips (1 chip = 1 unit), decision D3. */
export const PLAY_LIMITS: TableLimits = { min: 5, max: 500 };

/** Chip denominations on the Play rack, decision D3. */
export const CHIP_VALUES = [5, 10, 25, 100] as const;

/** Play bankroll at session start (session-only, not persisted), decision D3. */
export const PLAY_STARTING_BANKROLL = 1000;

/* ------------------------------------------------------------------ */
/* Counting                                                            */
/* ------------------------------------------------------------------ */

/** Supported counting systems. First draft implements 'hilo' only; 'none' = no count. */
export type CountSystemId = 'none' | 'hilo' | 'ko' | 'omega2';

/**
 * Count at a moment in time, passed to strategies and shown by the Play count overlay.
 * Includes only cards the player could have seen (the hole card counts once revealed).
 */
export interface CountSnapshot {
  system: CountSystemId;
  running: number;
  /** Rounded true count (truncated toward zero by default). For unbalanced systems (KO) this holds the running count. */
  trueCount: number;
  /** Unrounded running / decksRemaining. */
  trueExact: number;
  decksRemaining: number;
}

/** Snapshot used when no count is tracked. */
export const NO_COUNT: CountSnapshot = { system: 'none', running: 0, trueCount: 0, trueExact: 0, decksRemaining: 0 };

/* ------------------------------------------------------------------ */
/* Engine: actions, hands, round                                       */
/* ------------------------------------------------------------------ */

/** A player decision. Strategy charts use letters internally (H S D P R); they map to these at the edge. */
export type Action = 'hit' | 'stand' | 'double' | 'split' | 'surrender';

/** Final result of one player hand. */
export type HandOutcome = 'win' | 'loss' | 'push' | 'blackjack' | 'surrender' | 'bust';

/** Where a player hand is in its life. */
export type HandStatus = 'waiting' | 'active' | 'stood' | 'doubled' | 'bust' | 'blackjack' | 'surrendered';

/** Value of a set of cards. `soft` = an ace is counted as 11. */
export interface HandValue {
  total: number;
  soft: boolean;
}

/** One player hand as the UI renders it. Produced by the engine; the UI never re-derives it. */
export interface HandState extends HandValue {
  cards: Card[];
  /** Current stake on this hand in units (already doubled if doubled). */
  bet: number;
  status: HandStatus;
  isBlackjack: boolean;
  isBust: boolean;
  doubled: boolean;
  fromSplit: boolean;
  /** Hand created by splitting aces (gets one card unless hitSplitAces). */
  splitAces: boolean;
  /** Set when the round is settled. */
  outcome: HandOutcome | null;
  /** Set when the round is settled: net units won (+) or lost (-) on this hand. */
  net: number | null;
}

/** Dealer hand as the UI renders it. */
export interface DealerState {
  /** All dealer cards including the hole card (index 1). Render a back while `holeCardHidden`. */
  cards: Card[];
  holeCardHidden: boolean;
  /** Value of the visible cards only (upcard alone while the hole card is hidden). */
  visible: HandValue;
  isBlackjack: boolean;
  isBust: boolean;
}

/**
 * Round phase. Flow: betting -> dealing -> (peek, internal) -> playerTurn -> dealerTurn -> settled.
 * A dealer or player blackjack jumps straight to 'settled'. Insurance is not offered in the draft
 * (rules-spec section 6); adding it later is a contract change.
 */
export type RoundPhase = 'betting' | 'dealing' | 'playerTurn' | 'dealerTurn' | 'settled';

/** Settlement of one round. `cardsSeen` (all cards incl. the hole card) feeds the counter. */
export interface RoundResult {
  hands: { cards: Card[]; bet: number; doubled: boolean; outcome: HandOutcome; net: number }[];
  dealer: Card[];
  dealerBlackjack: boolean;
  /** Total units staked this round: initial bet + doubles + splits. */
  wagered: number;
  net: number;
  cardsSeen: Card[];
}

/**
 * Immutable round state, the single source of truth for the Play table.
 * Engine: `step(state, event) -> state` (pure). UI: render this, dispatch `RoundEvent`s.
 */
export interface RoundState {
  phase: RoundPhase;
  rules: RulesConfig;
  /** Initial bet in units (0 while betting). */
  baseBet: number;
  hands: HandState[];
  /** Index into `hands` of the hand being played (meaningful in 'playerTurn'). */
  activeHand: number;
  dealer: DealerState;
  /** Legal actions for the active hand right now. Drives the action bar. Empty outside 'playerTurn'. */
  legalActions: Action[];
  /**
   * Cards the engine needs before it can continue. When > 0, the caller draws exactly this many
   * from the shoe and dispatches `{ type: 'cards', cards }`. 4 at the deal (P, D, P, D), then 1 at a time.
   */
  cardsNeeded: number;
  /** Set in 'settled'. */
  result: RoundResult | null;
}

/** Inputs to the round engine. Illegal events return the state unchanged (never throw in UI paths). */
export type RoundEvent =
  | { type: 'bet'; amount: number }
  | { type: 'cards'; cards: Card[] }
  | { type: 'action'; action: Action }
  | { type: 'next' };

/* ------------------------------------------------------------------ */
/* Strategies                                                          */
/* ------------------------------------------------------------------ */

/** What a strategy sees about the hand it must play. */
export interface HandView extends HandValue {
  cards: Card[];
  /** Pair rank if the hand is a splittable pair (two cards of the same Rank), else null. */
  pairRank: Rank | null;
  fromSplit: boolean;
  canDouble: boolean;
  canSplit: boolean;
  canSurrender: boolean;
}

/** Context for `Strategy.decide`. Built by the engine from RoundState + count + bankroll. */
export interface RoundContext {
  rules: RulesConfig;
  hand: HandView;
  dealerUp: Card;
  /** Includes cards visible so far this round. */
  count: CountSnapshot;
  /** Current bankroll in units, or null when unlimited (Strategy Lab, decision D5). */
  bankroll: number | null;
  handIndex: number;
  handCount: number;
}

/** Previous-round result as betting systems see it (pushes are 'push'; ties count as no result). */
export type LastResult = 'win' | 'loss' | 'push' | null;

/** Context for `Strategy.bet`. Bets are chosen before any card of the round is dealt. */
export interface BetContext {
  rules: RulesConfig;
  limits: TableLimits;
  /** Count after the previous round. */
  count: CountSnapshot;
  /** Current bankroll in units, or null when unlimited (Strategy Lab, decision D5). */
  bankroll: number | null;
  baseUnit: number;
  lastResult: LastResult;
  /** Net units of the previous round, null on the first round. */
  lastNet: number | null;
  /** Initial bet of the previous round, null on the first round. */
  lastBet: number | null;
}

/**
 * A playing + betting strategy. Pure apart from its own small state (e.g. Martingale's step),
 * which `reset()` clears. Never draws cards, never touches the DOM, so it runs in the worker.
 * Strategies cross the worker boundary by `id` only.
 */
export interface Strategy {
  /** Registry key, e.g. 'basic-flat'. */
  id: string;
  name: string;
  /** One or two sentences for the Lab picker. */
  description: string;
  /** Count system this strategy needs tracked ('none' if it ignores the count). */
  countSystem: CountSystemId;
  /** Must return one of `ctx.hand`'s legal actions. */
  decide(ctx: RoundContext): Action;
  /** Initial bet in units, clamped by the caller to `ctx.limits` and bankroll. */
  bet(ctx: BetContext): number;
  /** Clear internal state (new session / new Lab run). Not called on reshuffle unless the strategy wants it. */
  reset?(): void;
  /** Extra strategy-specific tallies for the results table, e.g. { progressionBusts: 3 } for Martingale. */
  report?(): Record<string, number>;
}

/** Ids of the first-draft built-in strategies. */
export const BUILTIN_STRATEGY_IDS = [
  'basic-flat',
  'hilo-1-8',
  'mimic-dealer',
  'never-bust',
  'basic-martingale',
] as const;

/** A built-in strategy id. `SimConfig.strategyIds` stays `string[]` so new strategies need no contract change. */
export type BuiltinStrategyId = (typeof BUILTIN_STRATEGY_IDS)[number];

/** Serializable strategy metadata for pickers and legends (what `listStrategies()` returns). */
export interface StrategyInfo {
  id: string;
  name: string;
  description: string;
  countSystem: CountSystemId;
}

/* ------------------------------------------------------------------ */
/* Simulation                                                          */
/* ------------------------------------------------------------------ */

/** Hand-count choices offered in the Lab (100k is the default). */
export const SIM_HAND_OPTIONS = [10_000, 100_000, 1_000_000] as const;

/** Default Lab seed (Juni's Lab flow). */
export const DEFAULT_SEED = 21;

/** Input for one Strategy Lab run. Structured-clone safe. */
export interface SimConfig {
  rules: RulesConfig;
  /** First id is the baseline for paired comparisons. */
  strategyIds: string[];
  /** Rounds per strategy. */
  hands: number;
  /** Same seed -> same shoes for every strategy (common random numbers). */
  seed: number;
  /**
   * Start of the bankroll chart. The Lab bankroll is unlimited (decision D5): bets and doubles
   * are never refused for lack of funds, the series may go below 0, and `ruinedAtHand` records it.
   */
  startingBankroll: number;
  baseUnit: number;
  /** Table limits; Martingale resets when its next bet would exceed `limits.max`. */
  limits: TableLimits;
  /** Max points per bankroll series (downsampled), default 500. */
  seriesPoints: number;
}

/** Outcome tallies for one strategy (per hand, so splits add hands). */
export interface OutcomeCounts {
  wins: number;
  losses: number;
  pushes: number;
  blackjacks: number;
  busts: number;
  surrenders: number;
}

/**
 * Metrics for one strategy over `hands` rounds. Units are betting units; "per hand" = per round.
 * - evPerHand = net / hands
 * - sd = per-round standard deviation (Welford)
 * - ci95 = evPerHand +/- 1.96 * sd / sqrt(hands)
 * - houseEdge = -net / totalInitialBet, a fraction (0.0041 = 0.41%)
 * - evPerUnitWagered = net / totalWagered (stays ~ -houseEdge for betting progressions)
 */
export interface SimStats {
  hands: number;
  /** Sum of initial bets. */
  totalInitialBet: number;
  /** Sum of all stakes incl. doubles and splits. */
  totalWagered: number;
  net: number;
  evPerHand: number;
  sd: number;
  ci95: [number, number];
  houseEdge: number;
  evPerUnitWagered: number;
  avgBet: number;
  maxBet: number;
  /** Bankroll after each sampled round, starting with startingBankroll; at most `seriesPoints` values. */
  bankrollSeries: number[];
  /** Rounds between consecutive bankroll samples. */
  seriesEvery: number;
  finalBankroll: number;
  minBankroll: number;
  /** First round where bankroll reached <= 0, or null. Play continues after ruin so EV uses all hands. */
  ruinedAtHand: number | null;
  outcomes: OutcomeCounts;
  /** Strategy-specific tallies from `Strategy.report()`; {} if none. */
  extras: Record<string, number>;
}

/** Results for one strategy in a run. */
export interface StrategyResult extends SimStats {
  strategyId: string;
  strategyName: string;
}

/** Paired difference vs the baseline on identical seeded shoes: mean(a_i - b_i) with its 95% CI. */
export interface PairedComparison {
  strategyId: string;
  baselineId: string;
  meanDiff: number;
  ci95: [number, number];
}

/**
 * Result of a Lab run. The top-level SimStats fields mirror `perStrategy[0]` (the baseline), so a
 * single-strategy run can be read directly; comparisons use `perStrategy` and `comparisons`.
 */
export interface SimResult extends SimStats {
  config: SimConfig;
  perStrategy: StrategyResult[];
  /** One entry per non-baseline strategy. Empty for single-strategy runs. */
  comparisons: PairedComparison[];
  handsPerSecond: number;
}

/** Live per-strategy figures shown while a run is in progress. */
export interface StrategyProgress {
  strategyId: string;
  hands: number;
  evPerHand: number;
}

/** Progress/cancel hooks for the pure runner (`runSimulation(config, hooks)` in src/sim/runner.ts). */
export interface SimHooks {
  /**
   * Called at most ~10 times per second. Strategies run in lockstep on identically seeded shoes,
   * so `done` = rounds completed per strategy and `total` = config.hands.
   */
  onProgress?: (done: number, total: number, partial: StrategyProgress[]) => void;
  isCancelled?: () => boolean;
  /** Injected clock in ms (performance.now in the worker, fake in tests). */
  now?: () => number;
}

/** UI -> worker messages. */
export type WorkerRequest =
  | { type: 'start'; runId: string; config: SimConfig }
  | { type: 'cancel'; runId: string };

/**
 * Worker -> UI messages. Every message carries the `runId` it belongs to; the UI ignores stale runs.
 * `done.elapsedMs` is a testability contract (Vera's performance tests).
 */
export type WorkerResponse =
  | { type: 'progress'; runId: string; done: number; total: number; elapsedMs: number; partial: StrategyProgress[] }
  | { type: 'done'; runId: string; result: SimResult; elapsedMs: number }
  | { type: 'error'; runId: string; message: string };

/* ------------------------------------------------------------------ */
/* UI / testability                                                    */
/* ------------------------------------------------------------------ */

/** Value of the `data-motion-state` attribute on every animated element (motion QA contract). */
export type MotionState = 'idle' | 'running' | 'done';

/** Theme preference. Dark is the default. */
export type ThemePreference = 'dark' | 'light' | 'system';

/** Coach mode: off, show the chart move before acting, or flag mistakes after the move (D7, non-blocking). */
export type CoachMode = 'off' | 'before' | 'after';

/** Cross-screen preferences persisted to localStorage (with try/catch; in-memory fallback). */
export interface Preferences {
  theme: ThemePreference;
  coach: CoachMode;
  showCount: boolean;
  reducedEffects: boolean;
  rulesPresetId: RulesPresetId;
}

/** Defaults for a first visit. */
export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'dark',
  coach: 'off',
  showCount: false,
  reducedEffects: false,
  rulesPresetId: DEFAULT_PRESET_ID,
};
