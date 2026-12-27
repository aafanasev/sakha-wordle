import { copyStatus, shareToTelegram } from './share'
import { getGame } from './words'
import { TELEGRAM_URL } from '../constants/settings'

const writeText = jest.fn()
// Before each test: Jest resets mocks between tests.
beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
})
afterAll(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

test('a 6-letter result names its mode and links to the site', () => {
  const game = getGame(6)
  copyStatus(game, [game.solution], false)
  const text: string = writeText.mock.calls[0][0]

  expect(text.startsWith(`Буордулу (6) #${game.solutionIndex} 1/6\n`)).toBe(
    true
  )
  expect(text.endsWith(`\n${window.location.origin}`)).toBe(true)
})

test('a 5-letter result keeps its text', () => {
  const game = getGame(5)
  copyStatus(game, [game.solution], false)
  const text: string = writeText.mock.calls[0][0]

  expect(text.startsWith(`Буордулу #${game.solutionIndex} 1/6\n`)).toBe(true)
  expect(text.endsWith(`\n${window.location.origin}`)).toBe(true)
})

test('the Telegram button copies the result and opens the channel', () => {
  const open = jest.spyOn(window, 'open').mockReturnValue(null)
  const game = getGame(5)
  shareToTelegram(game, [game.solution], false)
  const text: string = writeText.mock.calls[0][0]

  expect(text.startsWith(`Буордулу #${game.solutionIndex} 1/6\n`)).toBe(true)
  expect(
    text.endsWith(`\n${window.location.origin}/?utm_source=telegram`)
  ).toBe(true)
  expect(open).toHaveBeenCalledWith(TELEGRAM_URL, '_blank')
})
