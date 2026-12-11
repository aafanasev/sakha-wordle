import { resumeStartedPuzzle } from './words'

const today = { solution: 'ТӨРҮТ', solutionIndex: 1804, tomorrow: 0 }

describe('resumeStartedPuzzle', () => {
  test('a started puzzle keeps its word for the rest of its day', () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: 1804 }
    expect(resumeStartedPuzzle(today, stored).solution).toBe('ЭРЧИМ')
  })

  test("a puzzle opened but not started takes today's word", () => {
    const stored = { guesses: [], solution: 'ЭРЧИМ', day: 1804 }
    expect(resumeStartedPuzzle(today, stored)).toBe(today)
  })

  test("another day's puzzle takes today's word", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: 1803 }
    expect(resumeStartedPuzzle(today, stored)).toBe(today)
  })

  test("a state saved without its day takes today's word", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ' }
    expect(resumeStartedPuzzle(today, stored)).toBe(today)
    expect(resumeStartedPuzzle(today, null)).toBe(today)
  })
})
