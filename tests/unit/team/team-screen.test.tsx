import '../dom-stubs'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AnnouncerProvider } from '@/ui/hooks/useAnnouncer'
import { PrefsProvider } from '@/ui/hooks/usePrefs'
import { ToastProvider } from '@/ui/hooks/useToasts'
import TeamScreen from '@/ui/screens/TeamScreen'
import { MOCK_DEMO_BRANCH, MOCK_DEMO_SESSION } from '@/ui/team/mock'
import { TEAM_KEYS } from '@/ui/team/storage'

/** Screen smoke test against the dev mock backend (?mock=1), real timers. */
function renderTeam(url = '/team?mock=1') {
  return render(
    <PrefsProvider>
      <AnnouncerProvider>
        <ToastProvider>
          <TooltipProvider>
            <MemoryRouter initialEntries={[url]}>
              <TeamScreen />
            </MemoryRouter>
          </TooltipProvider>
        </ToastProvider>
      </AnnouncerProvider>
    </PrefsProvider>,
  )
}

beforeEach(() => window.sessionStorage.clear())

describe('TeamScreen (mock backend)', () => {
  it('shows the passcode gate, rejects a wrong code, then unlocks', async () => {
    const user = userEvent.setup()
    renderTeam()
    const input = await screen.findByLabelText('Team passcode')
    await user.type(input, 'wrong{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent(/wasn't accepted/)
    expect(window.sessionStorage.getItem(TEAM_KEYS.passcode)).toBeNull()
    await user.type(screen.getByLabelText('Team passcode'), 'letmein{Enter}')
    const rail = await screen.findByTestId('agent-rail')
    expect(within(rail).getByText('Talks to the whole team')).toBeInTheDocument()
    expect(within(rail).getAllByText('1:1')).toHaveLength(10)
    expect(window.sessionStorage.getItem(TEAM_KEYS.passcode)).toBe('letmein')
  })

  it('resumes a stored conversation, groups activity, and answers a confirmation', async () => {
    window.sessionStorage.setItem(TEAM_KEYS.passcode, 'ok')
    window.sessionStorage.setItem(TEAM_KEYS.sessions, JSON.stringify({ orchestrator: { sessionId: MOCK_DEMO_SESSION, branch: MOCK_DEMO_BRANCH } }))
    const user = userEvent.setup()
    renderTeam()
    const card = await screen.findByTestId('confirm-card', {}, { timeout: 3000 })
    expect(screen.getByTestId('session-branch')).toHaveTextContent(MOCK_DEMO_BRANCH)
    // the chip renders twice (header row on sm+, second row on phones; CSS hides one)
    expect(screen.getAllByTestId('team-status')[0]).toHaveTextContent('Waiting for you')
    expect(screen.getAllByTestId('thread-row')[0]).toHaveTextContent('Ace → Vance')
    expect(screen.getAllByTestId('activity-group').length).toBeGreaterThan(0)
    await user.click(within(card).getByRole('button', { name: 'Allow' }))
    await waitFor(() => expect(within(card).getByText('You allowed this.')).toBeInTheDocument())
  })

  it('creates a session on the first message and shows the branch', async () => {
    window.sessionStorage.setItem(TEAM_KEYS.passcode, 'ok')
    const user = userEvent.setup()
    renderTeam()
    const box = await screen.findByTestId('composer')
    await user.type(box, 'Hello team{Enter}')
    await waitFor(() => expect(screen.getByTestId('session-branch')).toHaveTextContent(/agent\/\d{8}-\d{4}-orchestrator/))
    expect(await screen.findByText('Hello team')).toBeInTheDocument()
    expect(JSON.parse(window.sessionStorage.getItem(TEAM_KEYS.sessions) ?? '{}').orchestrator.sessionId).toMatch(/^mock-/)
  })

  it('shows the setup card when the env vars are missing', async () => {
    window.sessionStorage.setItem(TEAM_KEYS.passcode, 'ok')
    renderTeam('/team?mock=unconfigured')
    const setup = await screen.findByTestId('team-setup')
    expect(setup).toHaveTextContent('ANTHROPIC_API_KEY')
    expect(setup).toHaveTextContent('docs/ops/team-console-setup.md')
    expect(screen.getByTestId('composer')).toBeDisabled()
  })
})
