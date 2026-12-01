# 0005. Component sourcing: hand-built shadcn-style components, React Bits copied from GitHub

- Status: accepted
- Date: 2026-12-01
- Deciders: Kai, Lumen, Nova

## Context
The stack calls for shadcn/ui, 21st.dev and React Bits components owned as source code. In this agent environment ui.shadcn.com, 21st.dev and reactbits.dev are blocked, so the shadcn CLI cannot fetch registry items, while npm and raw.githubusercontent.com work.

## Decision
We own all UI component source in the repo:
- `src/components/ui/`: shadcn-style components written by hand (Radix primitive + `cva` variants + `cn()` + our CSS variables), following shadcn's public source patterns. All Radix primitives they need are already installed.
- `src/components/reactbits/`: React Bits source copied from its GitHub repository through raw.githubusercontent.com, after a license check.
- `src/components/21st/`: only if a component's source is reachable on GitHub with a clear license; otherwise build the pattern by hand in `ui/`.
Every third-party file is recorded in `docs/ui/component-manifest.md` (source URL, commit or date, license, local changes).

## Consequences
- Good: no dependency on blocked registries; components are themed by Lumen's tokens and have no hidden runtime dependencies.
- Bad / trade-offs: hand-built components can drift from upstream shadcn and need our own accessibility checks; copying from GitHub skips registry metadata, so the manifest must record the license by hand.
- Follow-ups: if the registries become reachable (for example on Dr. Lee's machine), `npx shadcn@latest add` may replace hand-built files one by one; note each swap in the manifest. React Bits components that need extra packages (for example WebGL libraries) need Kai's approval and must be lazy-loaded.
