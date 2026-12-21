import { useEffect, useState } from 'react'
import { Mode } from './words'

type Definitions = Record<string, string>

// Each mode's definitions are a separate file, so they stay out of the first
// load. Game starts loading them as soon as the board is on screen, which is
// seconds before the result screen can open.
const importers: Record<Mode, () => Promise<Definitions>> = {
  5: () =>
    import(
      /* webpackChunkName: "definitions5" */ '../constants/definitions5'
    ).then((m) => m.DEFINITIONS_5),
  6: () =>
    import(
      /* webpackChunkName: "definitions6" */ '../constants/definitions6'
    ).then((m) => m.DEFINITIONS_6),
}

const loaded: Partial<Record<Mode, Definitions>> = {}
const loading: Partial<Record<Mode, Promise<Definitions | undefined>>> = {}

// Starts loading a mode's definitions, once. A failed load (offline, or a
// file replaced by a newer release) resolves to undefined and is tried again
// on the next call.
export const loadDefinitions = (mode: Mode) => {
  if (!loading[mode]) {
    loading[mode] = importers[mode]().then(
      (definitions) => (loaded[mode] = definitions),
      () => {
        delete loading[mode]
        return undefined
      }
    )
  }
  return loading[mode]!
}

const findDefinition = (mode: Mode, word: string) =>
  loaded[mode]?.[word.toLowerCase()] || undefined

// The definition of an answer word, or undefined while it loads, if loading
// failed, or if the word has none (an empty string). Shows as soon as it
// arrives.
export const useDefinition = (mode: Mode, word: string) => {
  const [definition, setDefinition] = useState(() => findDefinition(mode, word))

  useEffect(() => {
    let isCurrent = true
    loadDefinitions(mode).then(() => {
      if (isCurrent) setDefinition(findDefinition(mode, word))
    })
    return () => {
      isCurrent = false
    }
  }, [mode, word])

  return definition
}
