import { ANSWERS } from '../constants/wordlist'

// The definition of an answer word, or undefined if it has none (not an
// answer word, or an empty string).
export const getDefinition = (word: string): string | undefined =>
  ANSWERS[word.toLowerCase()] || undefined
