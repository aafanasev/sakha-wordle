import {
  getSchedulePosition,
  getWordOfDay,
  resumeStartedPuzzle,
  ScheduleEra,
} from './words'
import { SCHEDULE_5, WORDS_5 } from '../constants/wordlist5'
import { SCHEDULE_6, WORDS_6 } from '../constants/wordlist6'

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
  const launch = getWordOfDay(6, new Date(2026, 11, 12, 12).valueOf())
  expect(launch.solutionIndex).toBe(1)
  expect(launch.solution).toBe(WORDS_6[0].toUpperCase())

  const before = getWordOfDay(6, new Date(2026, 11, 1).valueOf())
  expect(before.solutionIndex).toBe(1)

  const next = getWordOfDay(6, new Date(2026, 11, 13, 0, 1).valueOf())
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

describe('schedule eras', () => {
  const positions = (schedule: ScheduleEra[], days: number) =>
    Array.from({ length: days }, (_, day) => getSchedulePosition(schedule, day))

  test('one era cycles through its words', () => {
    expect(positions([{ from: '2027-01-01', words: 3 }], 7)).toEqual([
      0, 1, 2, 0, 1, 2, 0,
    ])
  })

  test('a new era keeps earlier days and carries on the cycle', () => {
    // Day 4 is position 1 of the second pass; the new era starts there and
    // plays the rest of the pass, then the two new words.
    const schedule = [
      { from: '2027-01-01', words: 3 },
      { from: '2027-01-05', words: 5 },
    ]
    expect(positions(schedule, 12)).toEqual([
      0, 1, 2, 0, 1, 2, 3, 4, 0, 1, 2, 3,
    ])
    expect(positions(schedule, 4)).toEqual(positions([schedule[0]], 4))
  })

  test('eras carry on across several additions, including a month change', () => {
    const schedule = [
      { from: '2027-01-30', words: 2 },
      { from: '2027-02-01', words: 3 },
      { from: '2027-02-03', words: 4 },
    ]
    expect(positions(schedule, 8)).toEqual([0, 1, 0, 1, 2, 3, 0, 1])
  })
})

describe.each([
  [5, SCHEDULE_5, WORDS_5],
  [6, SCHEDULE_6, WORDS_6],
] as const)('the %i-letter schedule', (mode, schedule, words) => {
  test('has its era dates in order, each once', () => {
    schedule.forEach(({ from }) => expect(from).toMatch(/^\d{4}-\d{2}-\d{2}$/))
    const dates = schedule.map(({ from }) => from)
    expect([...dates].sort()).toEqual(dates)
    expect(new Set(dates).size).toBe(dates.length)
  })

  test('grows with each era and plays every answer word', () => {
    const counts = schedule.map(({ words }) => words)
    counts
      .slice(1)
      .forEach((count, i) => expect(count).toBeGreaterThan(counts[i]))
    // Words appended to the list need an era in the schedule.
    expect(counts[counts.length - 1]).toBe(words.length)
  })
})

// The words of days already played. A change to the word lists or the
// schedule must never change these.
test.each([
  [5, '2022-01-01', 'төрүт'],
  [5, '2026-12-20', 'тирии'],
  [6, '2026-12-12', 'олоҥхо'],
  [6, '2026-12-20', 'суолта'],
] as const)('the %i-letter word of %s stays the same', (mode, date, word) => {
  const [year, month, day] = date.split('-').map(Number)
  expect(
    getWordOfDay(mode, new Date(year, month - 1, day, 12).valueOf()).solution
  ).toBe(word.toUpperCase())
})

test('appending words to a long-running list changes no day before their era', () => {
  // Its own schedule, not SCHEDULE_5: a real era may be dated after this one.
  const count = 275
  const schedule = [{ from: '2022-01-01', words: count }]
  const grown = [...schedule, { from: '2027-01-10', words: count + 30 }]
  const start = new Date(2022, 0, 1)
  const daysTo = (date: Date) =>
    Math.round((date.valueOf() - start.valueOf()) / 86400000)
  const eraDay = daysTo(new Date(2027, 0, 10))
  for (let day = 0; day < eraDay; day++) {
    expect(getSchedulePosition(grown, day)).toBe(
      getSchedulePosition(schedule, day)
    )
  }
  // From the era on, the rest of the current pass comes first, then the new
  // words, then the next pass.
  const before = getSchedulePosition(schedule, eraDay - 1)
  const rest = count - 1 - before
  for (let i = 0; i < rest + 30 + 2; i++) {
    expect(getSchedulePosition(grown, eraDay + i)).toBe(
      (before + 1 + i) % (count + 30)
    )
  }
})
