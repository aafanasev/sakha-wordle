import { Mode } from './words'

// The 5-letter mode keeps the keys from before there were modes, so its
// saved game and statistics carry over.
const modeKey = (key: string, mode: Mode) =>
  mode === 5 ? key : `${key}${mode}`

const gameStateKey = 'gameState'

export type StoredGameState = {
  guesses: string[]
  solution: string
  // The puzzle number (solutionIndex); missing in states saved before it was
  // added.
  day?: number
}

export const saveGameStateToLocalStorage = (
  gameState: StoredGameState,
  mode: Mode
) => {
  localStorage.setItem(modeKey(gameStateKey, mode), JSON.stringify(gameState))
}

export const loadGameStateFromLocalStorage = (mode: Mode) => {
  const state = localStorage.getItem(modeKey(gameStateKey, mode))
  return state ? (JSON.parse(state) as StoredGameState) : null
}

// Every board saves its game as soon as it opens, so storage is empty only
// until the player's first board has opened.
export const hasSavedData = () => localStorage.length > 0

const gameStatKey = 'gameStats'

export type GameStats = {
  winDistribution: number[]
  gamesFailed: number
  currentStreak: number
  bestStreak: number
  totalGames: number
  successRate: number
}

export const saveStatsToLocalStorage = (gameStats: GameStats, mode: Mode) => {
  localStorage.setItem(modeKey(gameStatKey, mode), JSON.stringify(gameStats))
}

export const loadStatsFromLocalStorage = (mode: Mode) => {
  const stats = localStorage.getItem(modeKey(gameStatKey, mode))
  return stats ? (JSON.parse(stats) as GameStats) : null
}

const modeStorageKey = 'mode'

export const saveModeToLocalStorage = (mode: Mode) => {
  localStorage.setItem(modeStorageKey, String(mode))
}

export const loadModeFromLocalStorage = () =>
  localStorage.getItem(modeStorageKey)
