import { DEFINITIONS, Definition } from '../constants/definitions'

export const getDefinition = (word: string): Definition | undefined =>
  DEFINITIONS[word.toLowerCase()]
