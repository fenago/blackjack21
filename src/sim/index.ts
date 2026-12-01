/**
 * Simulation: pure runner + stats (testable in Vitest) and the worker client.
 * The UI creates workers only through `createSimWorker()` (client.ts).
 */
export { runSimulation, playRound, validateSimConfig, PROGRESS_INTERVAL_MS, DEFAULT_SERIES_POINTS, type LaneRound } from './runner'
export { Welford, ci95, seriesStride, SeriesSampler, Z95 } from './stats'
export { createSimWorker, type SimWorker } from './client'
