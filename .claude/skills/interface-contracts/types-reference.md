# Blackjack21 Canonical Types

## Contents
- Cards and shoes
- Rules
- Engine actions and context
- Strategies
- Simulation config, results and worker protocol

## Cards and shoes
```ts
export type Suit = 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS';
export type CardValue =
  | 'ACE' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | 'JACK' | 'QUEEN' | 'KING';

export interface Card {
  code: string;            // e.g. "KS", "0H" (ten = "0")
  value: CardValue;
  suit: Suit;
  image: string;           // PNG URL (Ace of Diamonds uses aceDiamonds.png)
  images: { svg: string; png: string };
}

export interface ShoeProvider {
  readonly kind: 'api' | 'local';
  newShoe(decks: number): Promise<void>;
  draw(n: number): Promise<Card[]>;   // rejects if fewer than n cards are available
  remaining(): number;                // undrawn cards in the shoe
  needsReshuffle(): boolean;          // true once the cut card (penetration) is reached
  reshuffle(): Promise<void>;         // rebuild + shuffle the full shoe
}

export interface LocalShoeOptions { seed: number; penetration: number }
```

## Rules
```ts
export interface RulesConfig {
  decks: 1 | 2 | 4 | 6 | 8;
  dealerHitsSoft17: boolean;          // H17 = true, S17 = false
  doubleAfterSplit: boolean;          // DAS
  doubleOn: 'any2' | '9-11' | '10-11';
  surrender: 'none' | 'late' | 'early';
  blackjackPays: 1.5 | 1.2;           // 3:2 or 6:5
  maxSplitHands: number;              // e.g. 4
  resplitAces: boolean;
  hitSplitAces: boolean;
  dealerPeeks: boolean;               // US hole-card peek
  penetration: number;                // 0..1, fraction dealt before reshuffle
}

export const DEFAULT_RULES: RulesConfig = {
  decks: 6, dealerHitsSoft17: false, doubleAfterSplit: true, doubleOn: 'any2',
  surrender: 'late', blackjackPays: 1.5, maxSplitHands: 4, resplitAces: false,
  hitSplitAces: false, dealerPeeks: true, penetration: 0.75,
};
```

## Engine actions and context
```ts
export type Action = 'hit' | 'stand' | 'double' | 'split' | 'surrender';

export interface HandView {
  cards: Card[];
  total: number;
  soft: boolean;
  isPair: boolean;
  fromSplit: boolean;
  canDouble: boolean;
  canSplit: boolean;
  canSurrender: boolean;
}

export interface CountState {
  system: 'none' | 'hilo' | 'ko' | 'omega2';
  running: number;
  trueCount: number;        // running / decks remaining (KO: running only)
  decksRemaining: number;
}

export interface RoundContext {
  rules: RulesConfig;
  hand: HandView;
  dealerUp: Card;
  count: CountState;
  bankroll: number;         // units
  handIndex: number;
}

export interface BetContext {
  rules: RulesConfig;
  count: CountState;
  bankroll: number;
  baseUnit: number;
  lastResult: 'win' | 'loss' | 'push' | null;
  lastBet: number;
}
```

## Strategies
```ts
export interface Strategy {
  id: string;               // registry key, e.g. "basic", "hilo-1-8"
  name: string;
  decide(ctx: RoundContext): Action;  // must return a legal action
  bet(ctx: BetContext): number;       // units, >= table minimum
}
```

## Simulation config, results and worker protocol
```ts
export interface SimConfig {
  rules: RulesConfig;
  strategyIds: string[];
  hands: number;
  seed: number;             // same seed = same shoes for every strategy
  startingBankroll: number;
  sampleEvery: number;      // bankroll series sampling interval
}

export interface StrategyResult {
  strategyId: string;
  hands: number;
  totalWagered: number;
  net: number;
  evPerHand: number;        // net / hands (units)
  evPerUnitWagered: number; // net / totalWagered
  sd: number;               // per-hand standard deviation (units)
  ci95: [number, number];   // evPerHand +/- 1.96 * sd / sqrt(hands)
  bankrollSeries: number[];
  outcomes: { wins: number; losses: number; pushes: number; blackjacks: number; busts: number };
}

export interface SimResult {
  hands: number;
  totalWagered: number;
  net: number;
  evPerHand: number;
  sd: number;
  ci95: [number, number];
  bankrollSeries: number[];
  perStrategy: StrategyResult[];
  seed: number;
  durationMs: number;
}

export type WorkerRequest =
  | { type: 'start'; runId: string; config: SimConfig }
  | { type: 'cancel'; runId: string };

export type WorkerResponse =
  | { type: 'progress'; runId: string; done: number; total: number; partial?: Partial<SimResult> }
  | { type: 'done'; runId: string; result: SimResult }
  | { type: 'error'; runId: string; message: string };
```
