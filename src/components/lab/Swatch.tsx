import { SERIES } from './series'

/** 12px swatch + 24px dash sample, so the colour mapping is also learnable without colour. */
export function Swatch({ index }: { index: number }) {
  const s = SERIES[index]
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center gap-1">
      <span className="size-3 rounded-full" style={{ background: `var(${s.token})` }} />
      <svg width="24" height="4" viewBox="0 0 24 4">
        <line x1="0" y1="2" x2="24" y2="2" strokeWidth="2" strokeDasharray={s.dash} style={{ stroke: `var(${s.token})` }} />
      </svg>
    </span>
  )
}
