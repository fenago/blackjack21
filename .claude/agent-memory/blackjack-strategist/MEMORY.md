# Vance memory

- 2026-12-01 first draft: published data/strategy/{multi-deck-s17-das,multi-deck-h17-das,strategies}.json, docs/strategy/{rules-spec,benchmarks}.md. Charts copied byte-identical from the skill and validated.
- Ruling: draft offers NO insurance/even money at all (== always decline). Hi-Lo TC>=+3 insurance deferred with deviations.
- Ruling: dealer does not draw when all player hands bust/surrender or after a player natural (Play and Lab alike). Split hands: second card dealt when the hand is reached, left to right.
- Never Bust = basic strategy, but stand instead of hit on any hard 12+ (WoO definition, 3.91%). Mimic = hit <17, soft 17 follows table, no double/split (WoO 5.48%).
- wizardofodds.com is blocked in the sandbox (DNS); figures confirmed via search only. Re-verify primary page when allowed.
- Hi-Lo 1-8 benchmark is an ESTIMATE (Snyder +0.50% with indices is the closest source); replace with first reviewed 10M run.
- Useful exact check: strategies with identical play decisions (hilo, martingale) on same seed => result_i = bet_i x flat result_i (invariant I-1).
