---
name: react-typescript
description: Applies Blackjack21's React + TypeScript + Vite coding conventions - strict TS, function components, hooks over classes, reducer-driven game state, typed props from the shared contracts, file naming and testing with Vitest and React Testing Library. Use when writing or reviewing any React component, hook, or screen in src/ui or src/components.
---

# React + TypeScript (Nova)

## Conventions
- `tsconfig` strict mode on; no `any` (use `unknown` + narrowing). Import shared types from the contract files (skill `interface-contracts`), never redefine them.
- Function components + hooks only. One component per file, `PascalCase.tsx`; hooks `useThing.ts`; path alias `@/`.
- Game state: `useReducer(engineReducer, initialState)` - the reducer comes from `src/engine`. Components dispatch actions; they never compute totals or outcomes.
- Derive, don't store: compute display values with `useMemo` from state; avoid duplicate state.
- Effects only for real side effects (worker, fetch, storage). Clean up every effect.
- Lists of cards use `card.code + index` as key only when codes can repeat (multi-deck); otherwise a stable id from the engine.
- Errors: wrap each screen in an error boundary with Juni's error state.

## Hook skeleton
```ts
export function useRound(shoe: ShoeProvider, rules: RulesConfig) {
  const [state, dispatch] = useReducer(roundReducer, rules, initRound);
  const act = useCallback(async (action: Action) => {
    dispatch({ type: 'player-action', action });
  }, []);
  return { state, act } as const;
}
```

## Done checklist
```
- [ ] `npx tsc --noEmit` clean
- [ ] `npx vitest run` passes; new component has a test for its key behavior
- [ ] No game logic in components
- [ ] Accessible names on interactive elements
```

Handoff: components -> Vera for tests and review.
