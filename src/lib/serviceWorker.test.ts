import { hasStartedToday } from './serviceWorker'

describe('hasStartedToday', () => {
  test('a new player has not started', () => {
    expect(hasStartedToday(null, 'ТӨРҮТ', false)).toBe(false)
  })

  test("yesterday's guesses don't count", () => {
    expect(
      hasStartedToday({ guesses: ['САХАЛ'], solution: 'ЭРЧИМ' }, 'ТӨРҮТ', false)
    ).toBe(false)
  })

  test("a page opened today hasn't started until a guess or a letter", () => {
    expect(
      hasStartedToday({ guesses: [], solution: 'ТӨРҮТ' }, 'ТӨРҮТ', false)
    ).toBe(false)
  })

  test("a guess for today's word has started", () => {
    expect(
      hasStartedToday({ guesses: ['САХАЛ'], solution: 'ТӨРҮТ' }, 'ТӨРҮТ', false)
    ).toBe(true)
  })

  test('a letter typed has started', () => {
    expect(hasStartedToday(null, 'ТӨРҮТ', true)).toBe(true)
  })
})
