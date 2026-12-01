# Motion Patterns for Blackjack21

## Contents
- Spring presets
- Staggered deal from the shoe
- 3D card flip (hole card reveal)
- Chip press and stack
- Layout animation (split hands)
- Count-up numbers
- Win / blackjack / bust moments

All imports: `import { motion, AnimatePresence, useReducedMotion, animate, useMotionValue, useTransform } from 'motion/react'`. Verify names against motion.dev docs if anything errors.

## Spring presets
```ts
// src/ui/motion/presets.ts  (numbers come from Lumen's motion tokens)
export const spring = {
  snappy: { type: 'spring', stiffness: 500, damping: 32 },   // buttons, chips
  card:   { type: 'spring', stiffness: 260, damping: 24 },   // card travel
  gentle: { type: 'spring', stiffness: 160, damping: 22 },   // panels
} as const;
export const dealStagger = 0.12; // seconds between cards
```

## Staggered deal from the shoe
```tsx
<AnimatePresence initial={false}>
  {cards.map((c, i) => (
    <motion.div
      key={c.key}
      initial={{ x: shoeOffset.x, y: shoeOffset.y, rotate: -8, opacity: 0 }}
      animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ ...spring.card, delay: c.dealOrder * dealStagger }}
    >
      <PlayingCard card={c.card} faceDown={c.faceDown} />
    </motion.div>
  ))}
</AnimatePresence>
```
`dealOrder` comes from the engine event queue (P1, D1, P2, D2), not array index.

## 3D card flip (hole card reveal)
```tsx
function FlipCard({ faceDown, front, back }: Props) {
  const reduce = useReducedMotion();
  if (reduce) return faceDown ? back : front;          // instant swap
  return (
    <div style={{ perspective: 800 }}>
      <motion.div
        style={{ transformStyle: 'preserve-3d', position: 'relative' }}
        animate={{ rotateY: faceDown ? 180 : 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div style={{ backfaceVisibility: 'hidden' }}>{front}</div>
        <div style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', position: 'absolute', inset: 0 }}>{back}</div>
      </motion.div>
    </div>
  );
}
```

## Chip press and stack
```tsx
<motion.button
  whileHover={{ y: -2 }}
  whileTap={{ scale: 0.92 }}
  transition={spring.snappy}
  onClick={() => addChip(value)}
  aria-label={`Add ${value} unit chip`}
/>
// Stacked chips: map the bet's chips with layoutId={`chip-${id}`} so a chip
// travels from the rack to the bet circle via shared layout animation.
```

## Layout animation (split hands)
```tsx
<motion.div layout transition={spring.gentle} className="flex gap-4">
  {hands.map(h => <motion.div layout key={h.id}><Hand hand={h} /></motion.div>)}
</motion.div>
```

## Count-up numbers
```tsx
function CountUp({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, v => v.toFixed(decimals));
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const controls = animate(mv, value, { duration: 0.8, ease: 'easeOut' });
    return () => controls.stop();
  }, [value, reduce, mv]);
  return <motion.span aria-live="polite">{text}</motion.span>;
}
```
For screen readers, put the final value in a visually hidden span and mark the animated span `aria-hidden`.

## Win / blackjack / bust moments
- Win: hand glow pulse (opacity of an edge highlight 0 -> 1 -> 0.4), payout chips slide to the player.
- Blackjack: short React Bits text effect "Blackjack!" over the hand, <= 1.2 s, never blocks the Deal button.
- Bust: quick 1-2 shake (x: [0, -6, 6, -3, 0], 250 ms) + dim the hand. Reduced motion: dim only.
