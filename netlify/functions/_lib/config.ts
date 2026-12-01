// Environment configuration for the Team Console. Secrets are read here only and never
// returned in responses or written to logs (see redact()).

export const REQUIRED_ENV = ['ANTHROPIC_API_KEY', 'GITHUB_TOKEN', 'TEAM_PASSCODE'] as const
const SECRET_ENV = ['ANTHROPIC_API_KEY', 'GITHUB_TOKEN', 'TEAM_PASSCODE'] as const

export const DEFAULT_REPO = 'fenago/blackjack21'
export const DEFAULT_BUDGET_USD = 10
export const MODEL = 'claude-opus-5-5'
export const ENVIRONMENT_NAME = 'blackjack21-team'
export const MOUNT_PATH = '/workspace/blackjack21'
export const METADATA_APP = 'blackjack21-team'

export type Env = Record<string, string | undefined>

/** Reads env vars (Netlify.env when present, else process.env). */
export function readEnv(): Env {
  const names = [
    ...REQUIRED_ENV,
    'GITHUB_REPO',
    'TEAM_SESSION_BUDGET_USD',
    'SITE_NAME',
    'ANTHROPIC_WORKSPACE_ID',
  ]
  const g = globalThis as { Netlify?: { env?: { get(name: string): string | undefined } } }
  const env: Env = {}
  for (const name of names) {
    const v = g.Netlify?.env?.get(name) ?? process.env[name]
    env[name] = v && v.trim() !== '' ? v.trim() : undefined
  }
  return env
}

export function missingEnv(env: Env): string[] {
  return REQUIRED_ENV.filter((k) => !env[k])
}

export function repoOf(env: Env): string {
  const repo = env.GITHUB_REPO ?? DEFAULT_REPO
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    throw new Error('GITHUB_REPO must look like owner/name')
  }
  return repo
}

/** Session budget in USD cents as the integer string the API expects ("1000" = $10.00). */
export function budgetCents(env: Env): string {
  const raw = env.TEAM_SESSION_BUDGET_USD
  const usd = raw === undefined ? DEFAULT_BUDGET_USD : Number(raw)
  if (!Number.isFinite(usd) || usd <= 0) return String(DEFAULT_BUDGET_USD * 100)
  return String(Math.max(1, Math.round(usd * 100)))
}

/** Replace any secret value that slipped into a string (error messages, logs). */
export function redact(text: string, env: Env): string {
  let out = text
  for (const k of SECRET_ENV) {
    const v = env[k]
    if (v && v.length >= 4) out = out.split(v).join('[redacted]')
  }
  // Belt and braces: token-shaped strings.
  return out
    .replace(/sk-ant-[A-Za-z0-9_-]{8,}/g, '[redacted]')
    .replace(/(github_pat_|ghp_|gho_|ghs_)[A-Za-z0-9_]{8,}/g, '[redacted]')
}
