import { animate, motion } from 'motion/react'
import { memo, useLayoutEffect, useRef, useState } from 'react'
import type { Card } from '@/types'
import { CardBack } from './CardBack'
import { cn } from '@/lib/utils'
import { cardAlt, cardRankShort, isRedSuit, suitSymbol } from '@/ui/lib/cards'
import { distance, duration, ease, stagger, transition } from '@/ui/motion'

/** Element id of the shoe object every deal starts from (MV-01). */
export const SHOE_ORIGIN_ID = 'shoe-origin'

function TextCard({ card }: { card: Card }) {
  const color = isRedSuit(card) ? 'text-suit-red' : 'text-suit-black'
  return (
    <div className={cn('card-fallback', color)} aria-hidden>
      <div className="flex flex-col items-start leading-none">
        <span className="text-headline">{cardRankShort(card)}</span>
        <span className="text-callout">{suitSymbol(card)}</span>
      </div>
      <div className="grid place-items-center text-title-1">{suitSymbol(card)}</div>
    </div>
  )
}

/**
 * Card face. The API PNG (226x314) is a full face with rank + suit in the corners; the API SVGs draw
 * small art with no edge corner index, so they are not used. Falls back to TextCard if the PNG fails.
 */
function Face({ card }: { card: Card }) {
  const [failed, setFailed] = useState(false)
  const src = card.image || card.images?.png
  return failed || !src ? (
    <TextCard card={card} />
  ) : (
    <img
      src={src}
      width={226}
      height={314}
      alt=""
      decoding="async"
      draggable={false}
      className="block h-full w-full object-cover"
      onError={() => setFailed(true)}
    />
  )
}

/**
 * One card slot. `card === null` = card not known yet (optimistic face-down while the API answers).
 * Mount: travels from the shoe (MV-01) or fades in place (reduced). `faceDown` -> face-up: 3D flip
 * (MV-02; quick turn for the optimistic case) or crossfade (reduced). Cards are never glass.
 */
export const PlayingCard = memo(function PlayingCard({
  card,
  faceDown = false,
  dealOrder = 0,
  jitterIndex = 0,
  reduced,
  dimmed = false,
}: {
  card: Card | null
  faceDown?: boolean
  dealOrder?: number
  jitterIndex?: number
  reduced: boolean
  dimmed?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const showFace = card != null && !faceDown
  const wasPlaceholder = useRef(card == null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.dataset.motionState = 'running'
    const done = () => {
      if (el.isConnected) el.dataset.motionState = 'done'
    }
    if (reduced) {
      const c = animate(el, { opacity: [0, 1] }, { duration: duration.fast, ease: ease.standard })
      c.then(done)
      return () => c.stop()
    }
    const shoe = document.getElementById(SHOE_ORIGIN_ID)
    const a = el.getBoundingClientRect()
    const b = shoe?.getBoundingClientRect()
    const dx = b ? b.left + b.width / 2 - (a.left + a.width / 2) : 0
    const dy = b ? b.top + b.height / 2 - (a.top + a.height / 2) : -160
    const jitter = (((jitterIndex * 7919) % 3) - 1) * distance.dealSettleJitter
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${distance.dealRotateFrom}deg) scale(${distance.dealScaleFrom})`
    el.style.setProperty('--card-lift', '1')
    const c = animate(
      el,
      { x: [dx, 0], y: [dy, 0], rotate: [distance.dealRotateFrom, jitter], scale: [distance.dealScaleFrom, 1] },
      { ...transition.deal, delay: dealOrder * stagger.deal },
    )
    c.then(() => {
      el.style.setProperty('--card-lift', '0')
      done()
    })
    return () => c.stop()
    // Mount-only: a slot animates in once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const label = card && !faceDown ? cardAlt(card) : 'Face-down card'
  const flipDuration = reduced ? duration.fast : wasPlaceholder.current ? duration.fast : duration.flip

  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      data-motion-state="idle"
      data-card={showFace ? card.code : 'back'}
      className={cn('playing-card card-3d', dimmed && 'opacity-70')}
      style={{ transition: 'opacity var(--motion-dur-base) var(--motion-ease-standard)' }}
    >
      {reduced ? (
        <div className="relative h-full w-full rounded-[inherit]">
          <motion.div
            className="absolute inset-0 rounded-[inherit]"
            initial={false}
            animate={{ opacity: showFace ? 0 : 1 }}
            transition={{ duration: duration.fast }}
          >
            <CardBack className="rounded-[inherit]" />
          </motion.div>
          {card && (
            <motion.div
              className="absolute inset-0 overflow-hidden rounded-[inherit]"
              initial={false}
              animate={{ opacity: showFace ? 1 : 0 }}
              transition={{ duration: duration.fast }}
            >
              <Face card={card} />
            </motion.div>
          )}
        </div>
      ) : (
        <motion.div
          className="card-3d__inner rounded-[inherit]"
          initial={false}
          animate={{ rotateY: showFace ? 180 : 0, y: showFace ? [0, -4, 0] : 0 }}
          transition={{ duration: flipDuration, ease: ease.standard }}
        >
          <div className="card-3d__face overflow-hidden">
            <CardBack />
          </div>
          <div className="card-3d__face card-3d__face--front overflow-hidden bg-card-face">
            {card && <Face card={card} />}
          </div>
        </motion.div>
      )}
    </div>
  )
})
