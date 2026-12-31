import { SCHEDULE_5, WORDS_5 } from '../constants/wordlist5'
import { VALID_GUESSES_5 } from '../constants/validGuesses5'
import { SCHEDULE_6, WORDS_6 } from '../constants/wordlist6'
import { VALID_GUESSES_6 } from '../constants/validGuesses6'
import { MAX_CHALLENGES } from '../constants/settings'
import { loadGameStateFromLocalStorage, StoredGameState } from './localStorage'

// The number of letters of the day's word. Each mode has its own word of
// the day, schedule, saved game and statistics.
export type Mode = 5 | 6
export const MODES: Mode[] = [5, 6]
export const DEFAULT_MODE: Mode = 5

// From `from` (YYYY-MM-DD, local time), the daily word cycles through the
// first `words` words. See SCHEDULE_5 in constants/wordlist5.ts.
export type ScheduleEra = { from: string; words: number }

type ModeConfig = {
  words: string[]
  validGuesses: string[]
  // The first era's date is the schedule's first day.
  schedule: ScheduleEra[]
  // The number the first day is shown with.
  firstNumber: number
}

const MODE_CONFIGS: Record<Mode, ModeConfig> = {
  5: {
    words: WORDS_5,
    validGuesses: VALID_GUESSES_5,
    schedule: SCHEDULE_5,
    firstNumber: 0,
  },
  6: {
    words: WORDS_6,
    validGuesses: VALID_GUESSES_6,
    // Launch day, the first era's date, is №1. Days before it show that word
    // too.
    schedule: SCHEDULE_6,
    firstNumber: 1,
  },
}

const MS_IN_DAY = 86400000

export type Game = {
  mode: Mode
  wordLength: number
  solution: string
  // The puzzle number shown on the result screen and in the share text.
  solutionIndex: number
  // When the next word of the day starts.
  tomorrow: number
  isWordInWordList: (word: string) => boolean
  isWinningWord: (word: string) => boolean
}

// A YYYY-MM-DD date as a day count in UTC.
const dayNumber = (date: string) => {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / MS_IN_DAY
}

// Days from a YYYY-MM-DD date to a local calendar date. Counting in UTC keeps
// every day 24 hours long, so a change to or from daylight saving time doesn't
// move the change of word away from local midnight.
const calendarDaysSince = (from: string, date: Date) =>
  Math.round(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_IN_DAY -
      dayNumber(from)
  )

// The position in the word list of the word played `day` days after the
// schedule's first day. Each era cycles through its first words, starting on
// its first day from the position the era before it had reached, so a new era
// changes no earlier day and skips or repeats no word.
export const getSchedulePosition = (schedule: ScheduleEra[], day: number) => {
  let position = 0
  for (let i = 0; i < schedule.length; i++) {
    const eraStart = dayNumber(schedule[i].from) - dayNumber(schedule[0].from)
    const next = schedule[i + 1]
    const nextStart = next
      ? dayNumber(next.from) - dayNumber(schedule[0].from)
      : Infinity
    // `position` is where the cycle stands on this era's first day.
    if (day < nextStart) {
      return (position + day - eraStart) % schedule[i].words
    }
    position = (position + nextStart - eraStart) % schedule[i].words
  }
  return position
}

export const getWordOfDay = (mode: Mode, now = Date.now()) => {
  const { words, schedule, firstNumber } = MODE_CONFIGS[mode]
  const today = new Date(now)
  const index = Math.max(calendarDaysSince(schedule[0].from, today), 0)

  return {
    solution: words[getSchedulePosition(schedule, index)].toUpperCase(),
    solutionIndex: index + firstNumber,
    // The next local midnight.
    tomorrow: new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1
    ).valueOf(),
  }
}

// Built once per mode, on first use.
const wordSets: Partial<Record<Mode, Set<string>>> = {}

const getWordSet = (mode: Mode) => {
  let wordSet = wordSets[mode]
  if (!wordSet) {
    const { words, validGuesses } = MODE_CONFIGS[mode]
    wordSet = wordSets[mode] = new Set([...words, ...validGuesses])
  }
  return wordSet
}

// A puzzle the player has started keeps its word for the rest of its day. A
// new version can take over mid-day, for instance when the player closes the
// game (see lib/serviceWorker.ts). Schedule eras keep today's word the same
// across releases, so this is a safety net for an era dated too early.
export const resumeStartedPuzzle = (
  solution: string,
  solutionIndex: number,
  stored: StoredGameState | null
) =>
  stored?.day === solutionIndex && stored.guesses.length > 0
    ? stored.solution
    : solution

// A mode's game for the day it is at `now`: call it when a board opens, so a
// tab left open overnight gets the new word when it switches mode.
export const getGame = (mode: Mode, now = Date.now()): Game => {
  const wordSet = getWordSet(mode)
  const today = getWordOfDay(mode, now)
  const { solutionIndex, tomorrow } = today
  const solution = resumeStartedPuzzle(
    today.solution,
    solutionIndex,
    loadGameStateFromLocalStorage(mode)
  )

  return {
    mode,
    wordLength: mode,
    solution,
    solutionIndex,
    tomorrow,
    isWordInWordList: (word) => wordSet.has(word.toLowerCase()),
    isWinningWord: (word) => word === solution,
  }
}

// The guesses saved for a game's word of the day.
export const loadGuesses = ({ mode, solution, solutionIndex }: Game) => {
  const loaded = loadGameStateFromLocalStorage(mode)
  // A state saved on another day can have the same word, now that the
  // list has wrapped around; states saved before `day` was added have none.
  const isToday = loaded?.day === undefined || loaded.day === solutionIndex
  return loaded?.solution === solution && isToday ? loaded.guesses : []
}

// Whether today's word of a mode has been guessed, or its guesses used up.
export const isFinishedToday = (mode: Mode) => {
  const game = getGame(mode)
  const guesses = loadGuesses(game)
  return guesses.includes(game.solution) || guesses.length === MAX_CHALLENGES
}

export const parseMode = (value: string | null | undefined) =>
  MODES.find((mode) => String(mode) === value)
