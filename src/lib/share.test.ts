import { log } from './analytics'
import { copyStatus } from './share'
import { getGame } from './words'

jest.mock('./analytics', () => ({ log: jest.fn() }))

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

test('copying a result counts as a share', () => {
  const game = getGame(5)
  copyStatus(game, [game.solution], false)

  expect(log).toHaveBeenCalledTimes(1)
  expect(log).toHaveBeenCalledWith('share')
})
