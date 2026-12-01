import { useRef, useState } from 'react'
import CountUp from '@/components/reactbits/CountUp/CountUp'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { duration } from '@/ui/motion'
import type { MotionState } from '@/types'

/**
 * Count-up number (MI-11 / MV-11) on React Bits CountUp. The sr-only final value is in the DOM from
 * the first frame (AC-MOTION-05); reduced motion shows the final value instantly.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  prefix,
  suffix = '',
  signed = false,
  trigger = 'load',
  className,
}: {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  signed?: boolean
  trigger?: 'load' | 'view'
  className?: string
}) {
  const reduced = useReducedMotion()
  const [from] = useState(value)
  const ref = useRef<HTMLSpanElement>(null)
  const setState = (s: MotionState) => ref.current?.setAttribute('data-motion-state', s)
  const sign = prefix ?? (signed && Number(value.toFixed(decimals)) > 0 ? '+' : '')
  return (
    <span ref={ref} data-motion-state="idle" className="tabular">
      <CountUp
        from={signed ? 0 : from}
        to={value}
        duration={reduced ? 0 : duration.countUp}
        easing="standard"
        mode="count"
        decimals={decimals}
        separator=","
        prefix={sign}
        suffix={suffix}
        trigger={trigger}
        className={className}
        onStart={() => setState('running')}
        onEnd={() => setState('done')}
      />
    </span>
  )
}
