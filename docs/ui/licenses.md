# Third-party licences (UI)

Owner: Lumen. Rule: **no licence identified → not used.** Vera audits this before release. Credits appear in the "About & disclaimer" sheet (section "Credits").

Verification date: 2026-12-01. Method: read the actual licence file (raw.githubusercontent.com, or `node_modules/<pkg>/LICENSE` and `package.json`), not a summary.

## React Bits: CountUp, ShinyText, Aurora
- Source: https://github.com/DavidHDev/react-bits (`main`). Licence file: https://raw.githubusercontent.com/DavidHDev/react-bits/main/LICENSE.md
- Licence: **MIT + Commons Clause License Condition v1.0**
- Copyright line: `Copyright (c) 2026 David Haz`
- What it allows: use, copy, modify, merge, publish and distribute the software **as part of an application, website or product**, including commercially.
- Restriction (Commons Clause): we may not **sell, sublicense or redistribute the components themselves**, whether alone, in a bundle or as a ported version. The same applies to the React Bits tools, sounds and exports, which we don't use.
- Obligations for us:
  1. Keep the copyright and permission notice in every copied file. Header to paste at the top of each file:
     ```ts
     /*! Adapted from React Bits (https://github.com/DavidHDev/react-bits), <Component> (TS + Tailwind).
      *  Copyright (c) 2026 David Haz. MIT + Commons Clause License Condition v1.0.
      *  See docs/ui/licenses.md. Modified for Blackjack21: <list of overrides>. */
     ```
  2. Don't publish our `src/components/reactbits/` folder as a standalone package or component kit.
  3. Credit "Animated components adapted from React Bits by David Haz" in the About sheet.
- Fit for Blackjack21: yes. It's an educational app that uses the components inside the product and doesn't sell them.
- Our modifications: see `component-manifest.md` sections A1–A3 (easing token, U+2212 minus, colour hex resolution, forced-colours fallback, mount gating).
- React Bits **Pro** items: not used. They would need Dr. Lee's approval and purchase.

## lucide-react
- Package: `lucide-react@1.85.0` (from `node_modules/lucide-react/package.json`: `"license": "ISC"`).
- Licence: **ISC**, `Copyright (c) 2026 Lucide Icons and Contributors`. Source: https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE
- Icons derived from Feather (listed in Lucide's LICENSE; ones we use include `x`, `check`, `info`, `square`, `chevron-down`) are under **MIT**, `Copyright (c) 2013-present Cole Bemis`.
- Obligations: keep the notices when distributing. The bundled JS keeps the package licence; add "Icons: Lucide (ISC) and Feather (MIT)" to the About credits.

## shadcn/ui (patterns only)
- Licence: **MIT** (shadcn). We hand-build primitives following its open patterns, and no shadcn files are copied verbatim (the registry is blocked). Credit "UI patterns inspired by shadcn/ui" in the About sheet.

## Radix UI primitives, Motion, Recharts, Tailwind CSS (installed by Kai)
Recorded so the UI audit is complete; `package.json` `license` fields were checked:
| Package | Version | Licence |
|---|---|---|
| @radix-ui/react-* (dialog, label, progress, select, slider, slot, switch, tabs, toggle-group, tooltip) | 1.x / 2.x | MIT |
| motion | 14.14.0 | MIT |
| recharts | 3.11.3 | MIT |
| tailwindcss | 4.3.5 | MIT |

## Deck of Cards API card images
- Served by deckofcardsapi.com. The API project is MIT (see `docs/deck-of-cards-api.md`). We **hot-link** the `image` / `images.svg` URLs from API responses and the back image `static/img/back.png`. We don't re-host or modify them.
- The images are not covered by our licence. If Dr. Lee wants offline/branded cards, we need our own art (open question in `screens/play.md`).

## 21st.dev
- None in use. Any future 21st.dev component needs a per-author licence read from the component page **and** the author's repo before it enters the manifest (network currently blocks this).

## Fonts
- None bundled. The system font stack only; SF Pro files are never bundled.

## Trademark note
Apple-inspired, not Apple-branded: no Apple logos, SF Symbols, product names or copied screens. The spade mark is lucide's `Spade` icon (ISC).
