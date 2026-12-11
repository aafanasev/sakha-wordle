import { hasStartedToday } from './serviceWorker'

const TODAY = 1804

describe('hasStartedToday', () => {
  test('a new player has not started', () => {
    expect(hasStartedToday(null, false, TODAY, TODAY)).toBe(false)
  })

  test("yesterday's guesses don't count", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: TODAY - 1 }
    expect(hasStartedToday(stored, false, TODAY, TODAY)).toBe(false)
  })

  test('a page opened today has not started until a guess or a letter', () => {
    const stored = { guesses: [], solution: 'ТӨРҮТ', day: TODAY }
    expect(hasStartedToday(stored, false, TODAY, TODAY)).toBe(false)
  })

  test("a guess for today's puzzle has started", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ТӨРҮТ', day: TODAY }
    expect(hasStartedToday(stored, false, TODAY, TODAY)).toBe(true)
  })

  test('a letter typed has started', () => {
    expect(hasStartedToday(null, true, TODAY, TODAY)).toBe(true)
  })

  test("a page left open overnight hasn't started today's puzzle", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: TODAY - 1 }
    expect(hasStartedToday(stored, true, TODAY - 1, TODAY)).toBe(false)
  })
})
