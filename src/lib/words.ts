import { ANSWERS, WORDS } from '../constants/wordlist5'
import { VALID_GUESSES } from '../constants/validGuesses5'
import { ANSWERS_6, WORDS_6 } from '../constants/wordlist6'
import { VALID_GUESSES_6 } from '../constants/validGuesses6'
import { loadGameStateFromLocalStorage, StoredGameState } from './localStorage'

// The number of letters of the day's word. Each mode has its own word of
// the day, schedule, saved game and statistics.
export type Mode = 5 | 6
export const MODES: Mode[] = [5, 6]
export const DEFAULT_MODE: Mode = 5

type ModeConfig = {
  answers: Record<string, string>
  words: string[]
  validGuesses: string[]
  // The schedule's first day, [year, month (1-12), day], in local time.
  epoch: [number, number, number]
  // The number the first day is shown with.
  firstNumber: number
}

const MODE_CONFIGS: Record<Mode, ModeConfig> = {
  5: {
    answers: ANSWERS,
    words: WORDS,
    validGuesses: VALID_GUESSES,
    epoch: [2022, 1, 1],
    firstNumber: 0,
  },
  6: {
    answers: ANSWERS_6,
    words: WORDS_6,
    validGuesses: VALID_GUESSES_6,
    // Launch day: the first word of wordlist6 is №1 on this day. Days
    // before it show that word too.
    epoch: [2026, 12, 14],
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
  getDefinition: (word: string) => string | undefined
}

// Days between two local calendar dates. Counting in UTC keeps every day
// 24 hours long, so a change to or from daylight saving time doesn't move
// the change of word away from local midnight.
const calendarDaysSince = (
  [year, month, day]: [number, number, number],
  date: Date
) =>
  Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(year, month - 1, day)) /
      MS_IN_DAY
  )

export const getWordOfDay = (mode: Mode, now = Date.now()) => {
  const { words, epoch, firstNumber } = MODE_CONFIGS[mode]
  const today = new Date(now)
  const index = Math.max(calendarDaysSince(epoch, today), 0)

  return {
    solution: words[index % words.length].toUpperCase(),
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
// new version of the app can have a different word for today, as the answer
// list has wrapped around and adding a word moves every day's word, and it can
// take over mid-day, for instance when the player closes the game (see
// lib/serviceWorker.ts).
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
  const { answers } = MODE_CONFIGS[mode]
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
    // The definition of an answer word, or undefined if it has none (not an
    // answer word, or an empty string).
    getDefinition: (word) => answers[word.toLowerCase()] || undefined,
  }
}

export const parseMode = (value: string | null | undefined) =>
  MODES.find((mode) => String(mode) === value)
