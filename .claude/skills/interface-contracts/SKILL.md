---
name: interface-contracts
description: Owns the canonical TypeScript contracts for Blackjack21 - Card, ShoeProvider, RulesConfig, Strategy, Action, RoundContext, SimConfig, SimResult and worker messages - and publishes them to docs/architecture/interfaces.md and src code. Use when defining or changing any type shared between engine, shoe, strategies, simulation worker and UI, or when an agent proposes a contract change.
---

# Interface Contracts (Kai)

The contracts are the agreement between Dex (engine/sim), Nova (UI) and Vera (tests). Full canonical definitions: [types-reference.md](types-reference.md).

## Rules
- Card mirrors the Deck of Cards API card shape exactly, so `ApiShoe` and `LocalShoe` are indistinguishable. Ten is `"0"` in `code` but `"10"` in `value`.
- Everything crossing the worker boundary must be structured-clone safe: plain objects, arrays, numbers, strings. No functions, classes, Maps.
- Strategies cross the worker boundary by **id**, never as objects; the worker looks them up in a registry.
- Money values are in betting units (number), never currency.
- Make invalid states hard: string-literal unions over booleans when there are more than two options.

## Where they live
- Code: `src/engine/types.ts`, `src/shoe/types.ts`, `src/strategies/types.ts`, `src/sim/protocol.ts`
- Doc: `docs/architecture/interfaces.md` (copy of the types + one-line meaning per field)

## Change process
```
Contract change:
- [ ] 1. Write the proposed diff and who it affects (Dex / Nova / Vera)
- [ ] 2. Record an ADR if behavior changes (decision-records)
- [ ] 3. Update types + interfaces.md in the same change
- [ ] 4. Run `npx tsc --noEmit`; fix every break; repeat until clean
- [ ] 5. Notify affected agents via Ace
```

Handoff: interfaces.md -> Dex, Nova, Vera, Harbor (via Ace).
