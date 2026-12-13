import React from 'react'
import { render, screen } from '@testing-library/react'
import { StatsModal } from './StatsModal'
import { getGame } from '../../lib/words'
import { NEW_WORD_BUTTON_TEXT, NEW_WORD_TEXT } from '../../constants/strings'

const mockDisplayMode = (standalone: boolean) =>
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: standalone && query === '(display-mode: standalone)',
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  })

beforeEach(() => {
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    value: class {
      observe() {}
      disconnect() {}
    },
  })
})

// A game won on a day that has already ended.
const renderEndedDay = () => {
  const game = { ...getGame(5), tomorrow: Date.now() - 1000 }
  render(
    <StatsModal
      game={game}
      isOpen={true}
      handleClose={() => {}}
      guesses={[game.solution]}
      gameStats={{
        winDistribution: [1, 0, 0, 0, 0, 0],
        gamesFailed: 0,
        currentStreak: 1,
        bestStreak: 1,
        totalGames: 1,
        successRate: 100,
      }}
      isGameLost={false}
      isGameWon={true}
      handleCopy={() => {}}
    />
  )
}

test('a home-screen app offers to load the new word at midnight', () => {
  mockDisplayMode(true)
  renderEndedDay()
  expect(screen.getByText(NEW_WORD_BUTTON_TEXT)).toBeInTheDocument()
  expect(screen.queryByText(NEW_WORD_TEXT)).not.toBeInTheDocument()
})

test('a browser tab keeps the countdown at midnight', () => {
  mockDisplayMode(false)
  renderEndedDay()
  expect(screen.queryByText(NEW_WORD_BUTTON_TEXT)).not.toBeInTheDocument()
  expect(screen.getByText('00:00:00')).toBeInTheDocument()
})
