---
name: strategy-plugin-api
description: Defines the Blackjack21 Strategy plug-in interface (decide and bet), the decision context, the strategy registry, and reference implementations for chart-based basic strategy, Hi-Lo with bet ramp and deviations, and betting-system strategies. Use when adding a new strategy, loading strategy JSON from data/strategy/, implementing decide or bet, or making strategies comparable in the Lab.
---

# Strategy plug-in API (owner: Dex)

Files: `src/strategies/types.ts`, `src/strategies/registry.ts`, one file per strategy.

## Interface

```ts
export type Action = 'H' | 'S' | 'D' | 'P' | 'R';
export interface DecisionContext {
  hand: Card[]; handValue: HandValue; pairRank: string | null; fromSplit: boolean;
  dealerUp: Card; canDouble: boolean; canSplit: boolean; canSurrender: boolean;
  rules: RulesConfig; count: CountSnapshot;          // { running, true, decksRemaining, system }
}
export interface BetContext { count: CountSnapshot; bankroll: number; lastResult: number | null; rules: RulesConfig }
export interface Strategy {
  id: string; name: string; description: string;
  decide(ctx: DecisionContext): Action;
  bet(ctx: BetContext): number;                       // units, >= tableMin
  insurance?(ctx: DecisionContext): boolean;          // default false
  reset?(): void;                                     // called on new shoe/session
}
```

Strategies are **pure apart from their own small state** (e.g. Martingale's last bet), never draw cards, never touch the DOM — so they run in the Web Worker.

## Chart lookup with code collapse

```ts
export function chartAction(chart: Chart, ctx: DecisionContext): Action {
  const col = UPCARDS.indexOf(rankKey(ctx.dealerUp));               // '2'..'10','A'
  const cell =
    ctx.pairRank && ctx.canSplit ? chart.pairs[ctx.pairRank][col]
    : ctx.handValue.soft && ctx.handValue.total >= 13 ? chart.soft[String(ctx.handValue.total)][col]
    : ctx.handValue.soft ? 'H'                                         // soft 12
    : chart.hard[String(Math.max(ctx.handValue.total, 5))][col];
  switch (cell) {
    case 'D':  return ctx.canDouble ? 'D' : 'H';
    case 'Ds': return ctx.canDouble ? 'D' : 'S';
    case 'Ph': return ctx.rules.doubleAfterSplit ? 'P' : 'H';
    case 'Rh': return ctx.canSurrender ? 'R' : 'H';
    case 'Rs': return ctx.canSurrender ? 'R' : 'S';
    case 'Rp': return ctx.canSurrender ? 'R' : 'P';
    default:   return cell as Action;
  }
}
```

If the pair cell resolves to something other than P (e.g. 5,5 → D), fall through as the hard total — the pairs table already encodes that.

## Built-in strategies

| id | decide | bet |
|---|---|---|
| `basic` | chartAction(chart for rules) | 1 |
| `hilo-ramp` | basic + deviations JSON when TC ≥ index | ramp JSON (bet-spread-design) |
| `hilo-flat` | basic + deviations | 1 (isolates the value of deviations) |
| `martingale`, `paroli`, … | basic | per betting-systems spec |
| `mimic-dealer` | hit < 17 | 1 (teaching baseline, ~5.5% HE) |

Registry: `registerStrategy(factory)`; factories take `{ chart, deviations?, ramp? }` loaded from `data/strategy/*.json` (Vite JSON import).

**Handoff:** Vera's strategy-validation compares `chartAction` over every cell against the JSON; Nova lists strategies from the registry.
