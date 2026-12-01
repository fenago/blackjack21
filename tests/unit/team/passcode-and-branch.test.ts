// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { budgetCents, redact } from '../../../netlify/functions/_lib/config.ts'
import { isAgentBranch, previewUrlFor } from '../../../netlify/functions/_lib/github.ts'
import { branchName } from '../../../netlify/functions/_lib/handlers.ts'
import { passcodeMatches } from '../../../netlify/functions/_lib/http.ts'

describe('passcodeMatches (constant-time)', () => {
  it('accepts only the exact passcode', () => {
    expect(passcodeMatches('correct horse battery', 'correct horse battery')).toBe(true)
    expect(passcodeMatches('correct horse batterY', 'correct horse battery')).toBe(false)
    expect(passcodeMatches('short', 'correct horse battery')).toBe(false) // different length: no throw
    expect(passcodeMatches('correct horse battery and more', 'correct horse battery')).toBe(false)
  })
  it('never matches a missing value or an unset passcode', () => {
    expect(passcodeMatches(null, 'x')).toBe(false)
    expect(passcodeMatches(undefined, 'x')).toBe(false)
    expect(passcodeMatches('', '')).toBe(false)
    expect(passcodeMatches('anything', undefined)).toBe(false)
    expect(passcodeMatches('', undefined)).toBe(false)
  })
})

describe('branchName', () => {
  it('is agent/<yyyymmdd-hhmm>-<slug> in UTC', () => {
    expect(branchName('frontend-developer', new Date('2026-12-01T09:05:59Z'))).toBe('agent/20261201-0905-frontend-developer')
    expect(branchName('orchestrator', new Date('2027-01-31T23:59:00Z'))).toBe('agent/20270131-2359-orchestrator')
  })
  it('produces a valid agent branch', () => {
    expect(isAgentBranch(branchName('qa-verification', new Date()))).toBe(true)
  })
})

describe('isAgentBranch', () => {
  it('accepts only simple agent/* names', () => {
    expect(isAgentBranch('agent/20261201-0905-ui-designer')).toBe(true)
    expect(isAgentBranch('main')).toBe(false)
    expect(isAgentBranch('agent/')).toBe(false)
    expect(isAgentBranch('agent/../main')).toBe(false)
    expect(isAgentBranch('agent/a b')).toBe(false)
    expect(isAgentBranch('feature/agent/x')).toBe(false)
    expect(isAgentBranch(42)).toBe(false)
  })
})

describe('previewUrlFor', () => {
  it('follows the Netlify branch-deploy pattern', () => {
    expect(previewUrlFor('agent/20261201-0905-ui-designer', 'blackjack21')).toBe(
      'https://agent-20261201-0905-ui-designer--blackjack21.netlify.app',
    )
    expect(previewUrlFor('agent/x', undefined)).toBeNull()
  })
})

describe('budgetCents', () => {
  it('defaults to $10 and converts dollars to integer cents', () => {
    expect(budgetCents({})).toBe('1000')
    expect(budgetCents({ TEAM_SESSION_BUDGET_USD: '25' })).toBe('2500')
    expect(budgetCents({ TEAM_SESSION_BUDGET_USD: '2.5' })).toBe('250')
    expect(budgetCents({ TEAM_SESSION_BUDGET_USD: 'abc' })).toBe('1000')
    expect(budgetCents({ TEAM_SESSION_BUDGET_USD: '-3' })).toBe('1000')
  })
})

describe('redact', () => {
  it('removes configured secrets and token-shaped strings', () => {
    const env = { ANTHROPIC_API_KEY: 'sk-ant-secretvalue123', GITHUB_TOKEN: 'github_pat_abcdefgh12345', TEAM_PASSCODE: 'letmein-please' }
    const out = redact('key sk-ant-secretvalue123 tok github_pat_abcdefgh12345 pass letmein-please other ghp_ZZZZZZZZZZZZ', env)
    expect(out).not.toMatch(/secretvalue|abcdefgh|letmein|ZZZZ/)
  })
})
