import {
  cells,
  expect,
  expectRow,
  guess,
  modeRadio,
  openGame,
  rows,
  solutionOf,
  statsDialog,
  storedStats,
  tapEnter,
  test,
  typeWord,
  wrongGuesses,
} from './game'
import { Page } from '@playwright/test'
import { Mode } from '../src/lib/words'
import { OTHER_MODE_TEXT } from '../src/constants/strings'

const expectEmptyBoard = async (page: Page, mode: Mode) => {
  await expect(cells(rows(page).first())).toHaveCount(mode)
  await expect(page.locator('[data-status]')).toHaveCount(0)
}

test('opens the 5-letter mode by default', async ({ page }) => {
  await openGame(page, 5)
  await expect(page).toHaveURL(/\/$/)
  await expectEmptyBoard(page, 5)
})

test('opens the 6-letter mode from #6', async ({ page }) => {
  await page.goto('/#6')
  await expect(modeRadio(page, 6)).toBeChecked()
  await expectEmptyBoard(page, 6)
})

test('keeps each mode’s game when switching', async ({ page }) => {
  await openGame(page, 5)
  const five = wrongGuesses(5, 2)
  for (const word of five) {
    await guess(page, 5, word)
  }

  await modeRadio(page, 6).click()
  await expect(modeRadio(page, 6)).toBeChecked()
  await expect(page).toHaveURL(/#6$/)
  await expectEmptyBoard(page, 6)
  const [six] = wrongGuesses(6, 1)
  await guess(page, 6, six)

  await modeRadio(page, 5).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(cells(rows(page).first())).toHaveCount(5)
  for (let i = 0; i < five.length; i++) {
    await expectRow(page, i, five[i], solutionOf(5))
  }

  await modeRadio(page, 6).click()
  await expectRow(page, 0, six, solutionOf(6))
  await expect(page.locator('[data-status]')).toHaveCount(6)
})

test('remembers the last mode played', async ({ page }) => {
  await openGame(page, 5)
  await modeRadio(page, 6).click()
  await expect(modeRadio(page, 6)).toBeChecked()

  await page.goto('/')
  await expect(modeRadio(page, 6)).toBeChecked()
  await expect(page).toHaveURL(/#6$/)
})

test('saves the mode as soon as it is switched', async ({ page }) => {
  await openGame(page, 5)
  // Read in the same task as the click: leaving the page right after a switch
  // must not lose it.
  const saved = await modeRadio(page, 6).evaluate((radio: HTMLElement) => {
    radio.click()
    return { mode: localStorage.getItem('mode'), hash: window.location.hash }
  })
  expect(saved).toEqual({ mode: '6', hash: '#6' })
})

test('a link to a mode switches an open game', async ({ page }) => {
  await openGame(page, 5)
  await page.evaluate(() => (window.location.hash = '#6'))
  await expect(modeRadio(page, 6)).toBeChecked()
  await expectEmptyBoard(page, 6)
})

test('keeps each mode’s statistics apart', async ({ page }) => {
  await openGame(page, 5)
  await guess(page, 5, solutionOf(5))

  // Switching before the results open: they don't open over the other mode.
  await modeRadio(page, 6).click()
  await expectEmptyBoard(page, 6)
  await page.waitForTimeout(4000)
  await expect(page.getByRole('dialog')).toBeHidden()
  expect(await storedStats(page, 5)).toMatchObject({ totalGames: 1 })
  expect(await storedStats(page, 6)).toBeNull()

  await guess(page, 6, solutionOf(6))
  await expect(statsDialog(page, 6)).toBeVisible()
  expect(await storedStats(page, 6)).toMatchObject({ totalGames: 1 })
  await page.keyboard.press('Escape')

  // Back in the 5-letter mode, its won game shows its own results.
  await modeRadio(page, 5).click()
  await expect(statsDialog(page, 5)).toBeVisible()
  expect(await storedStats(page, 5)).toMatchObject({ totalGames: 1 })
})

test('goes on to the other mode from the result screen', async ({ page }) => {
  await openGame(page, 5)
  await guess(page, 5, solutionOf(5))
  const link = (mode: Mode) =>
    statsDialog(page, mode === 5 ? 6 : 5).getByRole('button', {
      name: OTHER_MODE_TEXT(mode),
    })
  await link(6).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(modeRadio(page, 6)).toBeChecked()

  await guess(page, 6, solutionOf(6))
  await expect(statsDialog(page, 6)).toBeVisible()
  await expect(link(5)).toHaveCount(0)
})

test('locks the switch while a row turns over', async ({ page }) => {
  await openGame(page, 5)
  await typeWord(page, wrongGuesses(5, 1)[0])
  await tapEnter(page)
  await expect(modeRadio(page, 6)).toBeDisabled()
  await expect(modeRadio(page, 6)).toBeEnabled()
})
