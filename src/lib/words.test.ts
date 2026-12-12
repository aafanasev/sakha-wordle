import { getWordOfDay, resumeStartedPuzzle } from './words'
import { WORDS_6 } from '../constants/wordlist6'

// Run with TZ set to a zone with daylight saving time (such as
// America/Los_Angeles) to check the change of word in summer.
test('the word changes at local midnight under daylight saving time', () => {
  // The 6-letter epoch is in standard time, March 15, 2027 in summer time.
  const beforeMidnight = getWordOfDay(
    6,
    new Date(2027, 2, 14, 23, 30).valueOf()
  )
  const afterMidnight = getWordOfDay(6, new Date(2027, 2, 15, 0, 30).valueOf())

  expect(afterMidnight.solutionIndex).toBe(beforeMidnight.solutionIndex + 1)
  expect(beforeMidnight.tomorrow).toBe(new Date(2027, 2, 15).valueOf())
  expect(afterMidnight.tomorrow).toBe(new Date(2027, 2, 16).valueOf())
})

test('the 6-letter schedule starts at №1 with its first word', () => {
  const launch = getWordOfDay(6, new Date(2026, 11, 14, 12).valueOf())
  expect(launch.solutionIndex).toBe(1)
  expect(launch.solution).toBe(WORDS_6[0].toUpperCase())

  const before = getWordOfDay(6, new Date(2026, 11, 1).valueOf())
  expect(before.solutionIndex).toBe(1)

  const next = getWordOfDay(6, new Date(2026, 11, 15, 0, 1).valueOf())
  expect(next.solutionIndex).toBe(2)
  expect(next.solution).toBe(WORDS_6[1].toUpperCase())
})

test('the 5-letter numbers still count days from January 1, 2022', () => {
  expect(
    getWordOfDay(5, new Date(2022, 0, 1, 12).valueOf()).solutionIndex
  ).toBe(0)
  expect(
    getWordOfDay(5, new Date(2026, 11, 12, 12).valueOf()).solutionIndex
  ).toBe(1806)
})

describe('resumeStartedPuzzle', () => {
  test('a started puzzle keeps its word for the rest of its day', () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: 1806 }
    expect(resumeStartedPuzzle('ТӨРҮТ', 1806, stored)).toBe('ЭРЧИМ')
  })

  test("a puzzle opened but not started takes today's word", () => {
    const stored = { guesses: [], solution: 'ЭРЧИМ', day: 1806 }
    expect(resumeStartedPuzzle('ТӨРҮТ', 1806, stored)).toBe('ТӨРҮТ')
  })

  test("another day's puzzle takes today's word", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: 1805 }
    expect(resumeStartedPuzzle('ТӨРҮТ', 1806, stored)).toBe('ТӨРҮТ')
  })

  test("a state saved without its day takes today's word", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ' }
    expect(resumeStartedPuzzle('ТӨРҮТ', 1806, stored)).toBe('ТӨРҮТ')
    expect(resumeStartedPuzzle('ТӨРҮТ', 1806, null)).toBe('ТӨРҮТ')
  })
})
