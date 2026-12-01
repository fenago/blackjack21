# A11Y-01: Accessible glass UI, dark and light, responsive
_Priority: Must · Persona: Curious Strategist, Aspiring Counter · Status: ready_

**As** any user, **I want** a calm Apple-inspired glass interface that I can use on phone or laptop, with any input and in either theme, **so that** experimenting feels pleasant and nobody is excluded.

## Acceptance criteria
1. **Given** first visit **Then** the dark theme is active; **When** I use the theme toggle **Then** light theme applies to every screen and persists for the session.
2. **Given** viewport widths 375 px, 768 px and 1440 px **Then** Play and Lab have no horizontal scroll and all controls are visible and usable (touch targets ≥ 44×44 px on mobile).
3. **Given** an axe scan of Play and Lab in both themes **Then** 0 serious or critical violations; text on glass meets 4.5:1 contrast.
4. **Given** keyboard only **Then** a full round and a full Lab run can be completed with visible focus at all times.
5. **Given** `prefers-reduced-motion` **Then** card deals, chips and chart use reduced or no motion. **Given** `prefers-reduced-transparency` or no `backdrop-filter` support **Then** glass falls back to solid surfaces with readable text.
6. **Given** a screen reader **Then** dealt cards, totals, results and reshuffle/fallback notices are announced.
7. Navigation between Play and Lab is always one tap/click away.

## Rules / specs
- docs/ui/ tokens and glass recipes - Lumen; docs/ux/ UX criteria - Juni

## Out of scope
- Theme persistence across reloads (Could), custom themes
