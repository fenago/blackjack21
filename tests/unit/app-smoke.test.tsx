import { render, screen } from '@testing-library/react'
import PlayScreen from '@/ui/screens/PlayScreen'

// Placeholder (Kai scaffold): proves React Testing Library + jsdom + jest-dom matchers work.
it('renders the Play placeholder with the disclaimer', () => {
  render(<PlayScreen />)
  expect(screen.getByText(/no real money/i)).toBeInTheDocument()
})
