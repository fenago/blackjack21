# OPS-01: Educational disclaimer and Netlify-ready build
_Priority: Must · Persona: Curious Strategist · Status: ready_

**As** Dr. Lee, **I want** the app clearly labelled as an educational simulator and deployable to Netlify from `main`, **so that** I can share it safely and host it myself.

## Acceptance criteria
1. **Given** any screen **Then** the text "Educational simulator, no real money" is visible (footer or header) without scrolling on desktop and reachable within one scroll on mobile.
2. **Given** first visit **Then** a short dismissible intro states it is for learning, uses play chips only, and does not give gambling advice.
3. **Given** the repo on `main` **When** Netlify builds with the settings in `netlify.toml` **Then** the build succeeds and both Play and Lab load on direct URL access (SPA fallback, no 404 on refresh).
4. **Given** the built site **Then** no external calls are made except to the Deck of Cards API (and its card images).

## Rules / specs
- netlify.toml, runbook: docs/ops/ - Harbor

## Out of scope
- Production deploy by agents (Dr. Lee deploys manually), analytics, custom domain
