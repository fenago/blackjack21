import './dom-stubs'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '@/App'

// Reduced motion is on in these tests (matchMedia stub), so animations are short fades.
describe('Play screen (seeded LocalShoe via ?shoe=local&seed=1)', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.pushState({}, '', '/?shoe=local&seed=1')
  })

  it('shows the disclaimer, starting bankroll and a disabled Deal until a bet is placed', async () => {
    render(<App />)
    expect(screen.getAllByText(/Educational simulator\. No real money\./).length).toBeGreaterThan(0)
    const deal = await screen.findByTestId('deal')
    expect(deal).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByTestId('bankroll')).toHaveTextContent('1,000')
  })

  it('bets with chips (AC-PLAY-01), deals four cards and announces the hand', async () => {
    const user = userEvent.setup()
    render(<App />)
    await waitFor(() => expect(screen.getByText(/Minimum bet is 5/)).toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Add 25' }))
    await user.click(screen.getByRole('button', { name: 'Add 25' }))
    expect(screen.getByTestId('bet-amount')).toHaveTextContent('Bet 50')
    const deal = screen.getByTestId('deal')
    await waitFor(() => expect(deal).toHaveAttribute('aria-disabled', 'false'))
    await user.click(deal)
    await waitFor(() => expect(document.querySelectorAll('.playing-card').length).toBeGreaterThanOrEqual(4))
    await waitFor(() => expect(screen.getByTestId('live-region').textContent).toMatch(/You have .+\. Dealer shows .+\./))
    expect(screen.getByTestId('live-region').textContent).not.toMatch(/\b[0-9AJQK][SHDC]\b/)
  })

  it('caps the bet at the table maximum with visible text (AC-PLAY-11)', async () => {
    const user = userEvent.setup()
    render(<App />)
    const add100 = await screen.findByRole('button', { name: 'Add 100' })
    for (let i = 0; i < 5; i++) await user.click(add100)
    expect(screen.getByTestId('bet-amount')).toHaveTextContent('Bet 500')
    await user.click(screen.getByRole('button', { name: 'Add 5' }))
    expect(screen.getByTestId('bet-amount')).toHaveTextContent('Bet 500')
    expect(screen.getByTestId('bet-message')).toHaveTextContent('Table max is 500')
  })

  it('opens the shortcuts sheet with "?" and closes it with Esc', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByTestId('deal')
    await user.keyboard('?')
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Keyboard shortcuts' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('plays a hand to settlement with the keyboard', { timeout: 15_000 }, async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Add 10' }))
    await waitFor(() => expect(screen.getByTestId('deal')).toHaveAttribute('aria-disabled', 'false'))
    act(() => (document.activeElement as HTMLElement | null)?.blur())
    await user.keyboard(' ')
    await waitFor(() => expect(document.querySelectorAll('.playing-card').length).toBeGreaterThanOrEqual(4))
    // Stand on every decision until the round settles.
    await waitFor(
      async () => {
        const stand = document.querySelector<HTMLButtonElement>('[data-action="stand"][aria-disabled="false"]')
        if (stand) await user.keyboard('s')
        expect(screen.getByTestId('result-banner')).toBeInTheDocument()
      },
      { timeout: 5000 },
    )
    expect(screen.getByTestId('live-region').textContent).toMatch(/Bankroll [\d,]+\./)
  })
})
