/**
 * Strategies: registry, chart lookup and the Play coach. Pure; runs in the worker and on the main thread.
 */
export { getStrategy, listStrategies, registerStrategy, hasStrategy, type StrategyFactory } from './registry'
export {
  chartLookup, chartAction, chartFor, collapse, CHART_S17, CHART_H17, UPCARDS,
  type Chart, type ChartCell, type ChartLookup, type ChartTable, type LookupHand,
} from './chart'
export { basicAction, rampUnits, HILO_RAMP } from './builtins'
export { coachAdvice, coachAction, isBasicMove, actionLabel, type CoachAdvice } from './coach'
