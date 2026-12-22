import {
  ANSWER_TEXT,
  CURRENT_STREAK_TEXT,
  NOT_ENOUGH_LETTERS_MESSAGE,
  SUCCESS_RATE_TEXT,
  TOTAL_TRIES_TEXT,
  WORD_NOT_FOUND_MESSAGE,
} from '../src/constants/strings'
import {
  cells,
  definitionOf,
  definitionsFile,
  expect,
  guess,
  lostAlert,
  MAX_CHALLENGES,
  MODES,
  openGame,
  rows,
  solutionOf,
  statsDialog,
  statValue,
  storedStats,
  tapDelete,
  tapEnter,
  test,
  typeWord,
  winMessage,
  wrongGuesses,
} from './game'

for (const mode of MODES) {
  test.describe(`${mode} letters`, () => {
    test('the board has a row of empty tiles for each guess', async ({
      page,
    }) => {
      await openGame(page, mode)
      await expect(rows(page)).toHaveCount(MAX_CHALLENGES)
      for (let i = 0; i < MAX_CHALLENGES; i++) {
        await expect(cells(rows(page).nth(i))).toHaveCount(mode)
      }
      await expect(page.getByRole('dialog')).toBeHidden()
    })

    test('wins on the first guess', async ({ page }) => {
      await openGame(page, mode)
      await guess(page, mode, solutionOf(mode))

      await expect(winMessage(page)).toBeVisible()
      const dialog = statsDialog(page, mode)
      await expect(dialog).toBeVisible()
      await expect(dialog.getByText(solutionOf(mode))).toBeAttached()
      await expect(dialog.getByText(definitionOf(mode))).toBeVisible()
      await expect(statValue(dialog, TOTAL_TRIES_TEXT)).toHaveText('1')
      await expect(statValue(dialog, SUCCESS_RATE_TEXT)).toHaveText('100%')
      await expect(statValue(dialog, CURRENT_STREAK_TEXT)).toHaveText('1')

      expect(await storedStats(page, mode)).toEqual({
        winDistribution: [1, 0, 0, 0, 0, 0],
        gamesFailed: 0,
        currentStreak: 1,
        bestStreak: 1,
        totalGames: 1,
        successRate: 100,
      })
    })

    test('wins without the definition when its file fails to load', async ({
      page,
    }) => {
      let requested = false
      await page.route(definitionsFile(mode), (route) => {
        requested = true
        return route.abort()
      })
      await openGame(page, mode)
      await guess(page, mode, solutionOf(mode))

      const dialog = statsDialog(page, mode)
      await expect(dialog).toBeVisible()
      await expect(dialog.getByText(solutionOf(mode))).toBeAttached()
      await expect(dialog.getByText(definitionOf(mode))).toBeHidden()
      expect(requested).toBe(true)
    })

    test('wins on the last guess', async ({ page }) => {
      await openGame(page, mode)
      for (const word of wrongGuesses(mode, MAX_CHALLENGES - 1)) {
        await guess(page, mode, word)
      }
      await expect(page.getByRole('dialog')).toBeHidden()
      await guess(page, mode, solutionOf(mode))

      await expect(winMessage(page)).toBeVisible()
      await expect(statsDialog(page, mode)).toBeVisible()
      expect(await storedStats(page, mode)).toMatchObject({
        winDistribution: [0, 0, 0, 0, 0, 1],
        gamesFailed: 0,
        totalGames: 1,
        successRate: 100,
      })
    })

    test('loses after the last wrong guess', async ({ page }) => {
      await openGame(page, mode)
      for (const word of wrongGuesses(mode, MAX_CHALLENGES)) {
        await guess(page, mode, word)
      }

      await expect(lostAlert(page, mode)).toBeVisible()
      const dialog = statsDialog(page, mode)
      await expect(dialog).toBeVisible()
      await expect(dialog.getByText(ANSWER_TEXT, { exact: true })).toBeVisible()
      await expect(dialog.getByText(solutionOf(mode))).toBeAttached()
      await expect(statValue(dialog, SUCCESS_RATE_TEXT)).toHaveText('0%')
      await expect(statValue(dialog, CURRENT_STREAK_TEXT)).toHaveText('0')

      expect(await storedStats(page, mode)).toEqual({
        winDistribution: [0, 0, 0, 0, 0, 0],
        gamesFailed: 1,
        currentStreak: 0,
        bestStreak: 0,
        totalGames: 1,
        successRate: 0,
      })
    })

    test('refuses a short word and a word not in the list', async ({
      page,
    }) => {
      await openGame(page, mode)
      const [word] = wrongGuesses(mode, 1)
      const current = cells(rows(page).first())

      await typeWord(page, word.slice(0, -1))
      await tapEnter(page)
      await expect(
        page.getByText(NOT_ENOUGH_LETTERS_MESSAGE, { exact: true })
      ).toBeVisible()

      // Delete works, and a full row of one letter is not a word.
      await tapDelete(page)
      await expect(current.nth(mode - 2)).toHaveText('')
      await typeWord(page, 'Й'.repeat(2))
      await expect(current.nth(mode - 1)).toHaveText('Й')
      await tapEnter(page)
      await expect(
        page.getByText(WORD_NOT_FOUND_MESSAGE, { exact: true })
      ).toBeVisible()

      // Neither one used up a guess.
      await expect(page.locator('[data-status]')).toHaveCount(0)
    })
  })
}
