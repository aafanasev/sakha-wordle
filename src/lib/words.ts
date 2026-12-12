import { ANSWERS, WORDS } from '../constants/wordlist5'
import { VALID_GUESSES } from '../constants/validGuesses5'
import { ANSWERS_6, WORDS_6 } from '../constants/wordlist6'
import { VALID_GUESSES_6 } from '../constants/validGuesses6'

// The number of letters of the day's word. Each mode has its own word of
// the day, schedule, saved game and statistics.
export type Mode = 5 | 6
export const MODES: Mode[] = [5, 6]
export const DEFAULT_MODE: Mode = 5

type ModeConfig = {
  answers: Record<string, string>
  words: string[]
  validGuesses: string[]
  // Local midnight of the schedule's first day.
  epoch: string
  // The number the first day is shown with.
  firstNumber: number
}

const MODE_CONFIGS: Record<Mode, ModeConfig> = {
  5: {
    answers: ANSWERS,
    words: WORDS,
    validGuesses: VALID_GUESSES,
    epoch: 'January 1, 2022 00:00:00',
    firstNumber: 0,
  },
  6: {
    answers: ANSWERS_6,
    words: WORDS_6,
    validGuesses: VALID_GUESSES_6,
    // Launch day: the first word of wordlist6 is №1 on this day. Days
    // before it show that word too.
    epoch: 'December 14, 2026 00:00:00',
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

export const getWordOfDay = (mode: Mode, now = Date.now()) => {
  const { words, epoch, firstNumber } = MODE_CONFIGS[mode]
  const epochMs = new Date(epoch).valueOf()
  const day = Math.floor((now - epochMs) / MS_IN_DAY)
  const index = Math.max(day, 0)

  return {
    solution: words[index % words.length].toUpperCase(),
    solutionIndex: index + firstNumber,
    tomorrow: (day + 1) * MS_IN_DAY + epochMs,
  }
}

const createGame = (mode: Mode): Game => {
  const { answers, words, validGuesses } = MODE_CONFIGS[mode]
  const wordSet = new Set([...words, ...validGuesses])
  const { solution, solutionIndex, tomorrow } = getWordOfDay(mode)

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

export const GAMES: Record<Mode, Game> = {
  5: createGame(5),
  6: createGame(6),
}

export const parseMode = (value: string | null | undefined) =>
  MODES.find((mode) => String(mode) === value)
