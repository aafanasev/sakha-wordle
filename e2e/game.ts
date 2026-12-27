import { expect, Locator, Page, test as base } from '@playwright/test'
import { MAX_CHALLENGES, REVEAL_TIME_MS } from '../src/constants/settings'
import {
  CORRECT_WORD_MESSAGE,
  ENTER_TEXT,
  DELETE_TEXT,
  GAME_TITLE,
  WIN_MESSAGES,
} from '../src/constants/strings'
import { WORDS_5 } from '../src/constants/wordlist5'
import { VALID_GUESSES_5 } from '../src/constants/validGuesses5'
import { WORDS_6 } from '../src/constants/wordlist6'
import { VALID_GUESSES_6 } from '../src/constants/validGuesses6'
import { DEFINITIONS_5 } from '../src/constants/definitions5'
import { DEFINITIONS_6 } from '../src/constants/definitions6'
import { getGuessStatuses } from '../src/lib/statuses'
import { getWordOfDay, Mode } from '../src/lib/words'

export { expect }
export { MAX_CHALLENGES }

// Every test plays on this day, in the time zone of playwright.config.ts.
export const NOW = new Date('2026-12-20T12:00:00+09:00')

export const MODES: Mode[] = [5, 6]

export const dayOf = (mode: Mode) => getWordOfDay(mode, NOW.valueOf())

export const solutionOf = (mode: Mode) => dayOf(mode).solution

// The day's definition, shown on the result screen.
export const definitionOf = (mode: Mode) =>
  (mode === 5 ? DEFINITIONS_5 : DEFINITIONS_6)[solutionOf(mode).toLowerCase()]

// The separate file of a mode's definitions.
export const definitionsFile = (mode: Mode) =>
  new RegExp(`/static/js/definitions${mode}\\.[0-9a-f]+\\.chunk\\.js$`)

// Valid words that aren't the day's word, the same ones on every run.
export const wrongGuesses = (mode: Mode, count: number) => {
  const solution = solutionOf(mode)
  const words =
    mode === 5
      ? [...WORDS_5, ...VALID_GUESSES_5]
      : [...WORDS_6, ...VALID_GUESSES_6]
  const candidates = Array.from(
    new Set(words.map((word) => word.toUpperCase()))
  ).filter((word) => word !== solution)
  // Spread out over the list, so the guesses have different letters.
  const step = Math.floor(candidates.length / count)
  return Array.from({ length: count }, (_, i) => candidates[i * step])
}

// Opens the game on the fixed day, analytics blocked, and fails the test on any
// uncaught error in the page. The player has opened the game on an earlier day,
// so How to play stays closed, unless the test sets `isFirstVisit`.
export const test = base.extend<{
  isFirstVisit: boolean
  pageErrors: Error[]
}>({
  isFirstVisit: [false, { option: true }],
  pageErrors: [
    async ({ page }, use) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await use(errors)
      expect(errors, 'uncaught errors in the page').toEqual([])
    },
    { auto: true },
  ],
  page: async ({ page, isFirstVisit }, use) => {
    await page.route(
      (url) => url.hostname !== 'localhost',
      (route) => route.abort()
    )
    await page.clock.setFixedTime(NOW)
    if (!isFirstVisit) {
      await page.addInitScript(() => {
        if (!localStorage.getItem('gameState')) {
          const state = { guesses: [], solution: '' }
          localStorage.setItem('gameState', JSON.stringify(state))
        }
      })
    }
    await use(page)
  },
})

export const openGame = async (page: Page, mode: Mode) => {
  await page.goto(mode === 5 ? '/' : `/#${mode}`)
  await expect(
    page.getByRole('heading', { name: GAME_TITLE, exact: true })
  ).toBeVisible()
  await expect(modeRadio(page, mode)).toBeChecked()
}

export const modeRadio = (page: Page, mode: Mode) =>
  page.getByRole('radio', { name: String(mode), exact: true })

export const rows = (page: Page) => page.getByTestId('row')

export const cells = (row: Locator) => row.getByTestId('cell')

export const key = (page: Page, name: string) =>
  page.getByTestId('keyboard').getByRole('button', { name, exact: true })

// A tap on a key as a finger or a mouse makes it. `force` lets the tap land on
// whatever covers the key, as a real one does: on iOS that is the switch that
// plays a haptic tick, see Key.tsx.
export const tapKey = async (page: Page, name: string) => {
  const target = key(page, name)
  const hasTouch = await page.evaluate(() => navigator.maxTouchPoints > 0)
  if (hasTouch) {
    await target.tap({ force: true })
  } else {
    await target.click({ force: true })
  }
}

export const typeWord = async (page: Page, word: string) => {
  for (const letter of word) {
    await tapKey(page, letter)
  }
}

export const tapEnter = (page: Page) => tapKey(page, ENTER_TEXT)

export const tapDelete = (page: Page) => tapKey(page, DELETE_TEXT)

// Each tile of a completed row has the colour statuses.ts gives it.
export const expectRow = async (
  page: Page,
  index: number,
  guess: string,
  solution: string
) => {
  const statuses = getGuessStatuses(guess, solution)
  const row = cells(rows(page).nth(index))
  await expect(row).toHaveText(guess.split(''))
  for (let i = 0; i < statuses.length; i++) {
    await expect(row.nth(i)).toHaveAttribute('data-status', statuses[i])
  }
}

// Enters a guess and waits for its row to be completed.
export const guess = async (page: Page, mode: Mode, word: string) => {
  const index = await page
    .locator('[data-testid="row"]:has([data-status])')
    .count()
  await typeWord(page, word)
  await tapEnter(page)
  await expectRow(page, index, word, solutionOf(mode))
}

export const helpDialog = (page: Page) =>
  page.getByRole('dialog').filter({
    has: page.getByRole('heading', { name: 'Хайдах оонньоонор' }),
  })

export const statsDialog = (page: Page, mode: Mode) =>
  page.getByRole('dialog').filter({
    has: page.getByRole('heading', {
      name: `${GAME_TITLE} №${dayOf(mode).solutionIndex}`,
    }),
  })

// The number above a label of the stats bar.
export const statValue = (dialog: Locator, label: string) =>
  dialog
    .getByText(label, { exact: true })
    .locator('xpath=preceding-sibling::div')

export const lostAlert = (page: Page, mode: Mode) =>
  page.getByText(CORRECT_WORD_MESSAGE(solutionOf(mode)), { exact: true })

const storageKey = (key: string, mode: Mode) =>
  mode === 5 ? key : `${key}${mode}`

export const storedStats = (page: Page, mode: Mode) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null'),
    storageKey('gameStats', mode)
  )

// Saves a game for the next page load, as the game itself saves it.
export const seedGame = async (page: Page, mode: Mode, guesses: string[]) => {
  await page.addInitScript(
    ([key, state]) => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', 'yes')
        localStorage.setItem(key, state)
      }
    },
    [
      storageKey('gameState', mode),
      JSON.stringify({ guesses, solution: solutionOf(mode) }),
    ]
  )
}

export const winMessage = (page: Page) =>
  page.getByText(new RegExp(`^(${WIN_MESSAGES.join('|')})$`))

// The win message is for the winning guess: a won game that opens again
// doesn't show it, even after the time a row takes to turn over.
export const expectNoWinMessage = async (page: Page, mode: Mode) => {
  await page.waitForTimeout(REVEAL_TIME_MS * mode + 500)
  await expect(winMessage(page)).toHaveCount(0)
}
