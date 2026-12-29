import {
  cells,
  definitionOf,
  expect,
  guess,
  lostAlert,
  modeRadio,
  MAX_CHALLENGES,
  MODES,
  openGame,
  expectNoWinMessage,
  expectRow,
  rows,
  seedGame,
  solutionOf,
  statsDialog,
  storedStats,
  tapKey,
  test,
  wrongGuesses,
} from './game'
import { Page } from '@playwright/test'
import { Mode } from '../src/lib/words'

// The finished board is shown again, and the keyboard types nothing.
const expectFinishedBoard = async (
  page: Page,
  mode: Mode,
  guesses: string[]
) => {
  for (let i = 0; i < guesses.length; i++) {
    await expectRow(page, i, guesses[i], solutionOf(mode))
  }
  await expect(statsDialog(page, mode)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await tapKey(page, guesses[0][0])
  if (guesses.length < MAX_CHALLENGES) {
    await expect(cells(rows(page).nth(guesses.length)).first()).toHaveText('')
  }
}

// Counts the fades that start in popups, from the page load on.
const countPopupFades = async (page: Page) => {
  await page.addInitScript(() => {
    const counter = window as unknown as { popupFades: number }
    counter.popupFades = 0
    document.addEventListener('transitionrun', (event) => {
      if (
        event.propertyName === 'opacity' &&
        (event.target as Element).closest('[role="dialog"]')
      ) {
        counter.popupFades++
      }
    })
  })
  return () =>
    page.evaluate(
      () => (window as unknown as { popupFades: number }).popupFades
    )
}

for (const mode of MODES) {
  test.describe(`${mode} letters`, () => {
    test('reopens a game won today', async ({ page }) => {
      await openGame(page, mode)
      const guesses = [...wrongGuesses(mode, 2), solutionOf(mode)]
      for (const word of guesses) {
        await guess(page, mode, word)
      }
      await expect(statsDialog(page, mode)).toBeVisible()
      const stats = await storedStats(page, mode)

      await page.reload()
      await expectFinishedBoard(page, mode, guesses)
      await expectNoWinMessage(page, mode)
      // The game counts once.
      expect(await storedStats(page, mode)).toEqual(stats)
    })

    test('reopens a game lost today', async ({ page }) => {
      await openGame(page, mode)
      const guesses = wrongGuesses(mode, MAX_CHALLENGES)
      for (const word of guesses) {
        await guess(page, mode, word)
      }
      await expect(statsDialog(page, mode)).toBeVisible()
      const stats = await storedStats(page, mode)

      await page.reload()
      await expectFinishedBoard(page, mode, guesses)
      await expect(lostAlert(page, mode)).toHaveCount(0)
      expect(await storedStats(page, mode)).toEqual(stats)
    })

    test('opens a won game saved earlier', async ({ page }) => {
      const guesses = [...wrongGuesses(mode, 3), solutionOf(mode)]
      await seedGame(page, mode, guesses)
      await openGame(page, mode)
      // The result screen opens at once, before the definitions have loaded.
      await expect(
        statsDialog(page, mode).getByText(definitionOf(mode))
      ).toBeVisible()
      await expectFinishedBoard(page, mode, guesses)
      await expectNoWinMessage(page, mode)
    })

    for (const result of ['won', 'lost']) {
      const guesses =
        result === 'won'
          ? [solutionOf(mode)]
          : wrongGuesses(mode, MAX_CHALLENGES)

      test(`fades in the popup of a ${result} game`, async ({ page }) => {
        const popupFades = await countPopupFades(page)
        await seedGame(page, mode, guesses)
        await openGame(page, mode)
        // The backdrop and the popup itself.
        await expect.poll(popupFades, { timeout: 1000 }).toBe(2)
        await expect(statsDialog(page, mode)).toBeVisible()
      })

      test(`fades in the popup when switching to a ${result} game`, async ({
        page,
      }) => {
        const popupFades = await countPopupFades(page)
        await seedGame(page, mode, guesses)
        await openGame(page, mode === 5 ? 6 : 5)
        expect(await popupFades()).toBe(0)
        await modeRadio(page, mode).click()
        await expect.poll(popupFades, { timeout: 1000 }).toBe(2)
        await expect(statsDialog(page, mode)).toBeVisible()
      })
    }

    test('opens a lost game saved earlier', async ({ page }) => {
      const guesses = wrongGuesses(mode, MAX_CHALLENGES)
      await seedGame(page, mode, guesses)
      await openGame(page, mode)
      // The result screen opens at once, with no message before it.
      await expect(statsDialog(page, mode)).toBeVisible({ timeout: 1000 })
      await expect(lostAlert(page, mode)).toHaveCount(0)
      await expectFinishedBoard(page, mode, guesses)
    })

    test('starts afresh when the saved game is of another day', async ({
      page,
    }) => {
      await page.addInitScript(
        ([key, state]) => localStorage.setItem(key, state),
        [
          mode === 5 ? 'gameState' : `gameState${mode}`,
          JSON.stringify({
            guesses: wrongGuesses(mode, 2),
            solution: wrongGuesses(mode, 3)[2],
          }),
        ]
      )
      await openGame(page, mode)
      await expect(page.locator('[data-status]')).toHaveCount(0)
      await expect(page.getByRole('dialog')).toBeHidden()
    })
  })
}
