import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import App from './App'
import {
  GAME_TITLE,
  MODE_OPTION_TEXT,
  OTHER_MODE_TEXT,
  VIBRATION_TEXT,
  WIN_MESSAGES,
} from './constants/strings'
import {
  ALERT_TIME_MS,
  MAX_CHALLENGES,
  REVEAL_TIME_MS,
} from './constants/settings'
import { WORDS_5 } from './constants/wordlist5'
import { VALID_GUESSES_5 } from './constants/validGuesses5'
import { WORDS_6 } from './constants/wordlist6'
import { VALID_GUESSES_6 } from './constants/validGuesses6'
import { DEFINITIONS_6 } from './constants/definitions6'
import { getGame, getWordOfDay, Mode } from './lib/words'
import { log } from './lib/analytics'
import { version } from '../package.json'

jest.mock('./lib/analytics', () => ({ log: jest.fn() }))

const ALL_WORDS = [
  ...WORDS_5,
  ...VALID_GUESSES_5,
  ...WORDS_6,
  ...VALID_GUESSES_6,
]

const type = (word: string) => {
  word
    .split('')
    .forEach((letter) => fireEvent.keyUp(window, { key: letter, code: 'Key' }))
  fireEvent.keyUp(window, { key: 'Enter', code: 'Enter' })
}

beforeEach(() => {
  // missing in jsdom, used by modals
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    value: class {
      observe() {}
      disconnect() {}
    },
  })
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(), // deprecated
      removeListener: jest.fn(), // deprecated
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  })
})

test('renders App component', () => {
  render(<App />)
  const linkElement = screen.getByText(GAME_TITLE)
  expect(linkElement).toBeInTheDocument()
})

test('keyboard contains all required letters', () => {
  render(<App />)

  const allKeys = new Set(ALL_WORDS.flatMap((word) => word.split('')))

  const keyboardKeys = new Set()
  const keyboard = screen.getByTestId('keyboard')
  keyboard.querySelectorAll('button').forEach((button) => {
    if (button.textContent?.length == 1) {
      keyboardKeys.add(button.textContent.toLocaleLowerCase())
    }
  })

  expect(Array.from(keyboardKeys).sort()).toStrictEqual(
    Array.from(allKeys).sort()
  )
})

test('no repeated words in wordlist5 and validGuesses5', () => {
  let validGuesses = new Set(VALID_GUESSES_5)
  WORDS_5.forEach((word) => {
    expect(validGuesses).not.toContain(word)
  })
})

test('no repeated words in wordlist6 and validGuesses6', () => {
  let validGuesses = new Set(VALID_GUESSES_6)
  WORDS_6.forEach((word) => {
    expect(validGuesses).not.toContain(word)
  })
})

test('each mode has words of its own length', () => {
  ;[...WORDS_5, ...VALID_GUESSES_5].forEach((word) =>
    expect(Array.from(word)).toHaveLength(5)
  )
  ;[...WORDS_6, ...VALID_GUESSES_6].forEach((word) =>
    expect(Array.from(word)).toHaveLength(6)
  )
})

test('a rejected full-length guess is logged each time it is entered', () => {
  jest.useFakeTimers()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  ;(log as jest.Mock).mockClear()
  render(<App />)
  const rejectedLogs = () =>
    (log as jest.Mock).mock.calls.filter(([name]) => name === 'guess_rejected')
  const rejected = 'ъъъъъ'
  expect(ALL_WORDS).not.toContain(rejected)

  // a row that is too short has its own alert, and isn't logged
  type(rejected.slice(0, 3).toUpperCase())
  expect(rejectedLogs()).toHaveLength(0)
  fireEvent.keyUp(window, { key: 'Backspace', code: 'Backspace' })
  fireEvent.keyUp(window, { key: 'Backspace', code: 'Backspace' })
  fireEvent.keyUp(window, { key: 'Backspace', code: 'Backspace' })

  type(rejected.toUpperCase())
  expect(rejectedLogs()).toHaveLength(1)
  expect(log).toHaveBeenCalledWith('guess_rejected', {
    word: rejected,
  })

  // pressing Enter again on the same word logs it again
  fireEvent.keyUp(window, { key: 'Enter', code: 'Enter' })
  expect(rejectedLogs()).toHaveLength(2)

  localStorage.clear()
  jest.useRealTimers()
})

test('the mode switch shows the board and keeps the game of each mode', () => {
  jest.useFakeTimers()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  const { unmount } = render(<App />)
  const cellsInRow = () =>
    screen.getByTestId('keyboard').previousElementSibling!.firstElementChild!
      .children.length

  expect(cellsInRow()).toBe(5)
  type(WORDS_5[0].toUpperCase())

  // the switch waits until the row has turned
  const six = screen.getByTitle(MODE_OPTION_TEXT(6))
  expect(six).toBeDisabled()
  act(() => {
    jest.runOnlyPendingTimers()
  })

  fireEvent.click(screen.getByTitle(MODE_OPTION_TEXT(6)))
  expect(cellsInRow()).toBe(6)
  expect(window.location.hash).toBe('#6')
  expect(localStorage.getItem('mode')).toBe('6')
  expect(JSON.parse(localStorage.getItem('gameState6')!)).toEqual({
    guesses: [],
    solution: getGame(6).solution,
    day: getGame(6).solutionIndex,
  })
  expect(JSON.parse(localStorage.getItem('gameState')!)).toEqual({
    guesses: [WORDS_5[0].toUpperCase()],
    solution: getGame(5).solution,
    day: getGame(5).solutionIndex,
  })

  // the last mode played opens next time
  unmount()
  window.history.replaceState(null, '', '/')
  render(<App />)
  expect(cellsInRow()).toBe(6)

  localStorage.clear()
  window.history.replaceState(null, '', '/')
  jest.useRealTimers()
})

test('a board opened after midnight gets the new word', () => {
  jest.useFakeTimers('modern')
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  jest.setSystemTime(new Date(2027, 0, 10, 23, 59))
  render(<App />)

  // the tab stays open overnight, then switches mode
  jest.setSystemTime(new Date(2027, 0, 11, 0, 1))
  fireEvent.click(screen.getByTitle(MODE_OPTION_TEXT(6)))
  const nextDay = getWordOfDay(6, Date.now())
  expect(JSON.parse(localStorage.getItem('gameState6')!).solution).toBe(
    nextDay.solution
  )
  expect(nextDay.solution).not.toBe(
    getWordOfDay(6, new Date(2027, 0, 10, 23, 59).valueOf()).solution
  )

  localStorage.clear()
  window.history.replaceState(null, '', '/')
  jest.useRealTimers()
})

test('a started puzzle keeps its word when a new version has another word for today', () => {
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  const today = getGame(5)
  // Saved by a version whose list gave today another word.
  const saved = {
    guesses: [WORDS_5[0].toUpperCase()],
    solution: WORDS_5.find(
      (word) => word.toUpperCase() !== today.solution
    )!.toUpperCase(),
    day: today.solutionIndex,
  }
  localStorage.setItem('gameState', JSON.stringify(saved))

  const { unmount } = render(<App />)
  expect(JSON.parse(localStorage.getItem('gameState')!)).toEqual(saved)

  unmount()
  localStorage.clear()
})

// The result screen of a finished game, titled with its puzzle number.
const isResultShown = (mode: Mode) =>
  screen.queryByText(`${GAME_TITLE} №${getGame(mode).solutionIndex}`) !== null

const isWinMessageShown = () =>
  WIN_MESSAGES.some((message) => screen.queryByText(message) !== null)

const saveWonGame = (mode: Mode) => {
  const { solution } = getGame(mode)
  const key = mode === 5 ? 'gameState' : `gameState${mode}`
  localStorage.setItem(key, JSON.stringify({ guesses: [solution], solution }))
}

describe('the win message', () => {
  beforeEach(() => {
    jest.useFakeTimers('modern')
    jest.setSystemTime(new Date(2027, 0, 10, 12))
    localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  afterEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    jest.useRealTimers()
  })

  test('shows after the winning guess has turned, then the result', () => {
    render(<App />)
    type(getGame(5).solution)

    act(() => {
      jest.advanceTimersByTime(REVEAL_TIME_MS * 5 - 1)
    })
    expect(isWinMessageShown()).toBe(false)
    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(isWinMessageShown()).toBe(true)
    expect(isResultShown(5)).toBe(false)

    act(() => {
      jest.advanceTimersByTime(ALERT_TIME_MS)
    })
    expect(isResultShown(5)).toBe(true)
  })

  test('does not show again when the page opens on a won game', () => {
    saveWonGame(5)
    render(<App />)

    // the result opens at once
    expect(isResultShown(5)).toBe(true)
    act(() => {
      jest.advanceTimersByTime(REVEAL_TIME_MS * 5)
    })
    expect(isWinMessageShown()).toBe(false)
    act(() => {
      jest.advanceTimersByTime(ALERT_TIME_MS)
    })
    expect(isWinMessageShown()).toBe(false)
    expect(isResultShown(5)).toBe(true)
  })

  test('does not show again on a switch to a won mode', () => {
    saveWonGame(6)
    render(<App />)
    expect(isResultShown(6)).toBe(false)

    fireEvent.click(screen.getByTitle(MODE_OPTION_TEXT(6)))
    expect(isResultShown(6)).toBe(true)
    act(() => {
      jest.advanceTimersByTime(REVEAL_TIME_MS * 6)
    })
    expect(isWinMessageShown()).toBe(false)
    act(() => {
      jest.advanceTimersByTime(ALERT_TIME_MS)
    })
    expect(isWinMessageShown()).toBe(false)
    expect(isResultShown(6)).toBe(true)
  })
})

describe('the link to the other mode on the result screen', () => {
  const saveGuesses = (mode: Mode, guesses: string[], day?: number) =>
    localStorage.setItem(
      mode === 5 ? 'gameState' : `gameState${mode}`,
      JSON.stringify({ guesses, solution: getWordOfDay(mode).solution, day })
    )
  const link = (mode: Mode) => screen.queryByText(OTHER_MODE_TEXT(mode))
  const wrongWord = 'ъъъъъъ'

  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  afterEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  test.each<[Mode, Mode, string]>([
    [5, 6, '/'],
    [6, 5, '/#6'],
  ])('leads from %s letters to %s', (mode, other, url) => {
    saveWonGame(mode)
    window.history.replaceState(null, '', url)
    render(<App />)

    fireEvent.click(link(other)!)
    expect(screen.getByTitle(MODE_OPTION_TEXT(other))).toBeChecked()
    expect(isResultShown(mode)).toBe(false)
  })

  test('shows while the other game is started but not finished', () => {
    saveWonGame(5)
    saveGuesses(6, [wrongWord])
    render(<App />)
    expect(link(6)).toBeInTheDocument()
  })

  test('shows when the other game was finished on another day', () => {
    saveWonGame(5)
    const { solution, solutionIndex } = getWordOfDay(6)
    saveGuesses(6, [solution], solutionIndex - 1)
    render(<App />)
    expect(link(6)).toBeInTheDocument()
  })

  test.each([
    ['won', () => [getWordOfDay(6).solution]],
    ['lost', () => Array(MAX_CHALLENGES).fill(wrongWord)],
  ])('is gone once the other game is %s', (_, guesses) => {
    saveWonGame(5)
    saveGuesses(6, guesses())
    render(<App />)
    expect(isResultShown(5)).toBe(true)
    expect(link(6)).toBeNull()
  })
})

describe('How to play on the first visit', () => {
  const isHelpShown = () => screen.queryByText('Хайдах оонньоонор') !== null

  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  afterEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  test('opens for a new player, and not on the next visit', () => {
    const { unmount } = render(<App />)
    expect(isHelpShown()).toBe(true)

    unmount()
    render(<App />)
    expect(isHelpShown()).toBe(false)
  })

  test('does not open again on a switch of mode', () => {
    render(<App />)
    fireEvent.click(screen.getByTitle(MODE_OPTION_TEXT(6)))
    expect(isHelpShown()).toBe(false)
  })

  test.each([
    ['gameState', '/#6'],
    ['gameState6', '/'],
  ])('stays closed for a player with a saved %s', (key, url) => {
    localStorage.setItem(key, JSON.stringify({ guesses: [], solution: '' }))
    window.history.replaceState(null, '', url)
    render(<App />)
    expect(isHelpShown()).toBe(false)
  })
})

test('vibration is on by default and can be turned off', () => {
  localStorage.removeItem('vibration')
  const vibrate = jest.fn()
  Object.defineProperty(navigator, 'vibrate', {
    configurable: true,
    value: vibrate,
  })
  const { container, unmount } = render(<App />)
  const tapKey = () =>
    fireEvent.click(screen.getByTestId('keyboard').querySelector('button')!)

  tapKey()
  expect(vibrate).toHaveBeenCalledTimes(1)

  // info, stats, settings
  fireEvent.click(container.querySelectorAll('svg')[2])
  const toggle = screen.getByLabelText(VIBRATION_TEXT)
  expect(toggle).toBeChecked()
  fireEvent.click(toggle)
  expect(toggle).not.toBeChecked()
  expect(localStorage.getItem('vibration')).toBe('off')

  tapKey()
  expect(vibrate).toHaveBeenCalledTimes(1)

  // the choice survives a restart
  unmount()
  render(<App />)
  tapKey()
  expect(vibrate).toHaveBeenCalledTimes(1)

  localStorage.removeItem('vibration')
  Reflect.deleteProperty(navigator, 'vibrate')
})

test('settings show the app version', () => {
  const { container } = render(<App />)
  fireEvent.click(container.querySelectorAll('svg')[2])
  expect(
    screen.getByText((_, element) => element?.textContent === `v${version}`)
  ).toBeInTheDocument()
})

describe('analytics events of a finished game', () => {
  beforeEach(() => {
    jest.useFakeTimers('modern')
    jest.setSystemTime(new Date(2027, 0, 10, 12))
    localStorage.clear()
    jest.mocked(log).mockClear()
  })

  afterEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    jest.useRealTimers()
  })

  const gameEvents = () =>
    jest
      .mocked(log)
      .mock.calls.filter(([name]) => /^game_(won|lost)$/.test(name))

  const wrongWord = (mode: Mode) =>
    (mode === 5 ? WORDS_5 : WORDS_6).find(
      (word) => word !== getGame(mode).solution
    )!

  test.each([5, 6] as Mode[])(
    'game_won in mode %i sends the word and first guess',
    (mode) => {
      window.history.replaceState(null, '', `/#${mode}`)
      const { solution } = getGame(mode)
      const first = wrongWord(mode)
      render(<App />)
      type(first)
      act(() => {
        jest.advanceTimersByTime(REVEAL_TIME_MS * mode)
      })
      type(solution)

      expect(gameEvents()).toHaveLength(1)
      expect(log).toHaveBeenCalledWith('game_won', {
        word: solution.toLowerCase(),
        first_guess: first.toLowerCase(),
        guesses: 2,
      })
    }
  )

  test('game_won on the first guess has it as the first guess', () => {
    window.history.replaceState(null, '', '/#5')
    const { solution } = getGame(5)
    render(<App />)
    type(solution)

    expect(log).toHaveBeenCalledWith('game_won', {
      word: solution.toLowerCase(),
      first_guess: solution.toLowerCase(),
      guesses: 1,
    })
  })

  test('game_lost sends the word and first guess', () => {
    window.history.replaceState(null, '', '/#5')
    const { solution } = getGame(5)
    const wrong = wrongWord(5)
    render(<App />)
    for (let i = 0; i < 6; i++) {
      type(wrong)
      act(() => {
        jest.advanceTimersByTime(REVEAL_TIME_MS * 5)
      })
    }

    expect(gameEvents()).toHaveLength(1)
    expect(log).toHaveBeenCalledWith('game_lost', {
      word: solution.toLowerCase(),
      first_guess: wrong.toLowerCase(),
    })
  })
})

test('a won game shows the definition once it has loaded', async () => {
  localStorage.clear()
  window.history.replaceState(null, '', '#6')
  const { solution } = getGame(6)
  localStorage.setItem(
    'gameState6',
    JSON.stringify({ guesses: [solution], solution })
  )
  render(<App />)

  // the result screen opens at once, and the definition arrives after it
  expect(
    await screen.findByText(DEFINITIONS_6[solution.toLowerCase()])
  ).toBeInTheDocument()

  localStorage.clear()
  window.history.replaceState(null, '', '/')
})
