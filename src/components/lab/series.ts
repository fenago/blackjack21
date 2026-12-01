/** Series encoding (lab.md 4.6): colour token + dash pattern, by selection order. */
export const SERIES = [
  { token: '--chart-1', dash: undefined, cls: 'bg-chart-1' },
  { token: '--chart-2', dash: '6 4', cls: 'bg-chart-2' },
  { token: '--chart-3', dash: '2 3', cls: 'bg-chart-3' },
  { token: '--chart-4', dash: '10 3 2 3', cls: 'bg-chart-4' },
] as const

export function seriesIndex(strategyIds: readonly string[], id: string): number {
  const i = strategyIds.indexOf(id)
  return i < 0 ? 0 : i % SERIES.length
}
