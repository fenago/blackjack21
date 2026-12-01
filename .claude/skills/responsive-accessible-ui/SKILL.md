---
name: responsive-accessible-ui
description: Makes every Blackjack21 screen responsive from 360 px phones to desktop and accessible to WCAG 2.2 AA - keyboard paths, focus management, ARIA live announcements for dealt cards and results, touch target sizes, color-independent suit and outcome cues, prefers-reduced-motion, prefers-reduced-transparency and prefers-color-scheme. Use when building or reviewing any screen, component, or interaction.
---

# Responsive + Accessible UI (Nova)

## Responsive
- Phone-first. Breakpoints: base (360-639), `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- Action bar sticky at the bottom on phones; respects safe-area insets (`env(safe-area-inset-bottom)`).
- Cards scale with viewport width via CSS `clamp()`; minimum readable size on 360 px.
- No horizontal scroll at any width (Lab tables scroll inside their own container).

## Accessibility (WCAG 2.2 AA)
- Every control reachable by keyboard in a logical order; visible focus ring (token `--ring`), never removed.
- Touch targets at least 44x44 px for action buttons and chips (WCAG 2.2 minimum is 24x24; we exceed it).
- `aria-live="polite"` region announces: "Dealer shows 7 of Hearts", "You have soft 17", "You win 1.5 units". Results use `assertive` only for round end.
- Dialogs (settings, onboarding) trap focus and restore it on close (shadcn Dialog does this; keep it).
- Never rely on color alone: suits use symbols; win/loss uses text + icon, not only green/red.
- Charts have a data table equivalent.
- Contrast: text 4.5:1, large text and UI components 3:1 - check on glass over the busiest backdrop.

## Preferences
| Preference | Behavior |
|---|---|
| `prefers-reduced-motion` | Motion via `MotionConfig reducedMotion="user"`; React Bits effects static |
| `prefers-reduced-transparency` | Glass becomes solid fallback |
| `prefers-color-scheme` | Initial theme; user toggle overrides and persists |
| In-app "Reduce effects" | Same as both above, for users who don't set OS prefs |

## Verify loop
```
- [ ] Keyboard-only: play a full round including split
- [ ] Screen reader (VoiceOver or NVDA): round is understandable without seeing it
- [ ] axe scan has no serious/critical issues
- [ ] 360 px, 768 px, 1440 px screenshots look right
Fix, then re-run until all pass.
```

Handoff: -> Vera (accessibility-testing).
