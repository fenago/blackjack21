import { useEffect, useState } from 'react'
import ShinyText from '@/components/reactbits/ShinyText/ShinyText'
import { useReducedMotion } from '@/ui/hooks/useReducedMotion'
import { usePrefs } from '@/ui/hooks/usePrefs'
import { duration } from '@/ui/motion'
import { tokenHex } from '@/ui/lib/tokens'

const forcedColors = () => typeof window.matchMedia === 'function' && window.matchMedia('(forced-colors: active)').matches

/** "Blackjack!" with one ShinyText sweep (MV-05). Plain accent text under reduced motion or forced colours. */
export function BlackjackTitle() {
  const reduced = useReducedMotion()
  const { prefs } = usePrefs()
  const [accent, setAccent] = useState('')
  useEffect(() => {
    setAccent(tokenHex('--accent'))
  }, [prefs.theme])
  if (reduced || forcedColors() || !accent) return <span className="text-title-2 text-accent">Blackjack!</span>
  const dark = document.documentElement.dataset.theme !== 'light'
  return (
    <ShinyText
      text="Blackjack!"
      color={accent}
      shineColor={dark ? '#FFF3C4' : '#F3D78A'}
      speed={duration.celebrate}
      trigger="view"
      angle={115}
      shineWidth={40}
      softness={0.8}
      glow={0}
      bands={1}
      className="text-title-2"
    />
  )
}
