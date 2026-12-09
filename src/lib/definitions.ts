import { DEFINITIONS } from '../constants/definitions'

// The definition of an answer word, or undefined if it has none (no entry or
// an empty string).
export const getDefinition = (word: string): string | undefined =>
  DEFINITIONS[word.toLowerCase()] || undefined
