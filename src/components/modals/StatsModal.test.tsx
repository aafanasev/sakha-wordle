import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { REMINDERS_TEXT } from '../../constants/strings'
import { getGame } from '../../lib/words'
import {
  areRemindersOn,
  getReminderSupport,
  turnOnReminders,
} from '../../lib/reminders'
import { StatsModal } from './StatsModal'

jest.mock('../../lib/reminders')
const mockAreOn = areRemindersOn as jest.Mock
const mockSupport = getReminderSupport as jest.Mock
const mockTurnOn = turnOnReminders as jest.Mock

beforeEach(() => {
  // missing in jsdom, used by modals
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    value: class {
      observe() {}
      disconnect() {}
    },
  })
  mockAreOn.mockReturnValue(false)
  mockSupport.mockReturnValue('available')
})

const open = (isGameWon = true) => {
  const game = getGame(5)
  render(
    <StatsModal
      game={game}
      isOpen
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
      isGameLost={!isGameWon}
      isGameWon={isGameWon}
      onModeChange={() => {}}
      handleCopy={() => {}}
    />
  )
}

const button = () => screen.queryByRole('button', { name: REMINDERS_TEXT })

test('a winner can turn on the daily reminder', async () => {
  mockTurnOn.mockResolvedValue(true)
  open()
  fireEvent.click(button()!)
  await waitFor(() => expect(button()).toHaveAttribute('aria-pressed', 'true'))
})

test('the reminder button stays when turning it on fails', async () => {
  mockTurnOn.mockResolvedValue(false)
  open()
  fireEvent.click(button()!)
  expect(button()).toBeDisabled()
  await waitFor(() => expect(button()).toBeEnabled())
  expect(button()).toHaveAttribute('aria-pressed', 'false')
})

test('no reminder button after a loss', () => {
  open(false)
  expect(button()).toBeNull()
})

test('no reminder button when reminders are on', () => {
  mockAreOn.mockReturnValue(true)
  open()
  expect(button()).toBeNull()
})

test('no reminder button where reminders cannot be turned on', () => {
  mockSupport.mockReturnValue('blocked')
  open()
  expect(button()).toBeNull()
})
