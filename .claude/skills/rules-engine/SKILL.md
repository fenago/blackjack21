---
name: rules-engine
description: Implements RulesConfig handling for the Blackjack21 engine - defaults, validation, presets, chart selection, and the functions that apply each rule (S17/H17 dealer play, DAS, doubling restrictions, surrender, payouts, split limits, penetration). Use when adding or changing a rule option, writing src/engine/rules.ts, choosing which strategy chart matches a rule set, or debugging payout math.
---

# Rules engine (owner: Dex)

File: `src/engine/rules.ts`. Semantics come from `docs/strategy/rules-spec.md` (Vance) — this skill is about code.

## Defaults and presets

```ts
export const DEFAULT_RULES: RulesConfig = {
  decks: 6, dealerHitsSoft17: false, doubleAfterSplit: true, doubleOn: 'any',
  surrender: 'none', blackjackPays: 1.5, maxSplitHands: 4, resplitAces: false,
  hitSplitAces: false, dealerPeeks: true, penetration: 0.75,
};
export const PRESETS = {
  'vegas-6d-s17': DEFAULT_RULES,
  'vegas-6d-h17': { ...DEFAULT_RULES, dealerHitsSoft17: true },
  'bad-6-5':      { ...DEFAULT_RULES, blackjackPays: 1.2 },
  'with-surrender': { ...DEFAULT_RULES, surrender: 'late' },
} satisfies Record<string, RulesConfig>;
```

## Validation (`validateRules(r): string[]`)

decks integer 1–8 · penetration 0.5–0.9 · maxSplitHands 2–4 · blackjackPays ∈ {1.5, 1.2} · `hitSplitAces` implies nothing else; return messages, never throw in UI paths.

## Rule application helpers

```ts
export const dealerShouldHit = (v: HandValue, r: RulesConfig) =>
  v.total < 17 || (v.total === 17 && v.soft && r.dealerHitsSoft17);

export const canDoubleTotal = (total: number, r: RulesConfig) =>
  r.doubleOn === 'any' || (r.doubleOn === '9-11' ? total >= 9 && total <= 11 : total === 10 || total === 11);

export const payout = (o: Outcome, bet: number, r: RulesConfig) =>
  o === 'blackjack' ? bet * r.blackjackPays : o === 'win' ? bet : o === 'push' ? 0 : o === 'surrender' ? -bet / 2 : -bet;

export const chartIdFor = (r: RulesConfig) =>
  r.dealerHitsSoft17 ? 'multi-deck-h17-das' : 'multi-deck-s17-das';   // DAS=false handled by Ph collapse
export const cutCardAt = (r: RulesConfig) => Math.floor(r.decks * 52 * r.penetration);
```

`bet` passed to `payout` is the hand's final stake (already doubled). `doubleOn` restricts **hard** totals; soft doubles are allowed only when `doubleOn === 'any'`.

## Chart caveat

Charts are for 4–8 decks. If `decks < 4`, show a warning "strategy chart approximates 1–2 deck play" until Vance supplies single/double-deck charts.

## Checklist

```
- [ ] Every RulesConfig field has a helper or is read in exactly one place
- [ ] payout() covered for all 6 outcomes at 3:2 and 6:5
- [ ] dealerShouldHit tested on soft 17 (A,6 and A,2,4) for S17 and H17
- [ ] PRESETS validate with zero messages
```

**Handoff:** Kai keeps `RulesConfig` in docs/architecture/interfaces.md in sync; Vera tests the helpers.
