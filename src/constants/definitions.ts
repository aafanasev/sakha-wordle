// Definitions of answer words, keyed by the lower-case word as it appears in
// wordlist.ts. Only words with an entry show a definition on the result
// screen; the rest show the word alone.
export type Definition = {
  // Part of speech, short form, e.g. 'аат т.'
  pos?: string
  def: string
}

export const DEFINITIONS: Record<string, Definition> = {}
