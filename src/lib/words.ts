import { WORDS } from '../constants/wordlist'
import { VALID_GUESSES } from '../constants/validGuesses'
import { loadGameStateFromLocalStorage, StoredGameState } from './localStorage'

const wordSet = new Set([...WORDS, ...VALID_GUESSES])

export const isWordInWordList = (word: string) => {
  return wordSet.has(word.toLowerCase())
}

export const isWinningWord = (word: string) => {
  return solution === word
}

export const getWordOfDay = () => {
  // January 1, 2022 Game Epoch
  const epochMs = new Date('January 1, 2022 00:00:00').valueOf()
  const now = Date.now()
  const msInDay = 86400000
  const index = Math.floor((now - epochMs) / msInDay)
  const nextday = (index + 1) * msInDay + epochMs

  return {
    solution: WORDS[index % WORDS.length].toUpperCase(),
    solutionIndex: index,
    tomorrow: nextday,
  }
}

type WordOfDay = ReturnType<typeof getWordOfDay>

// A puzzle the player has started keeps its word for the rest of its day. A
// new version of the app can have a different word for today, as the answer
// list has wrapped around and adding a word moves every day's word, and it can
// take over mid-day, for instance when the player closes the game.
export const resumeStartedPuzzle = (
  today: WordOfDay,
  stored: StoredGameState | null
): WordOfDay =>
  stored?.day === today.solutionIndex && stored.guesses.length > 0
    ? { ...today, solution: stored.solution }
    : today

export const { solution, solutionIndex, tomorrow } = resumeStartedPuzzle(
  getWordOfDay(),
  loadGameStateFromLocalStorage()
)
