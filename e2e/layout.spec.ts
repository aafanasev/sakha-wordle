import {
  cells,
  expect,
  key,
  MODES,
  openGame,
  rows,
  solutionOf,
  test,
} from './game'
import { DELETE_TEXT, ENTER_TEXT } from '../src/constants/strings'

const KEYS = [...'ЙУКНГХҺӨҔҮЫАПРОЛДЭЧСМИТЬБҤ', DELETE_TEXT, ENTER_TEXT]

for (const mode of MODES) {
  test(`the ${mode}-letter board and the keyboard fit the screen`, async ({
    page,
  }) => {
    await openGame(page, mode)
    // The face of each key, which a player sees: the root around it is
    // padded to take taps in the gaps, and on a full row that padding may
    // reach a fraction of a pixel past the edge of the screen.
    for (const name of KEYS) {
      await expect(key(page, name).locator('span')).toBeInViewport({
        ratio: 1,
      })
    }
    await expect(rows(page).first()).toBeInViewport({ ratio: 1 })
    await expect(rows(page).last()).toBeInViewport({ ratio: 1 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(0)
  })
}

test('plays with a physical keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones type on the screen keyboard')
  await openGame(page, 5)
  // Playwright can't press Cyrillic keys, so they send the keyup a Russian or
  // Yakut layout sends. Ҕ is typed as 5 on layouts without it.
  const press = async (letter: string) => {
    if (letter === 'Ҕ') {
      await page.keyboard.press('5')
    } else {
      await page.evaluate((key) => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key }))
        window.dispatchEvent(new KeyboardEvent('keyup', { key }))
      }, letter.toLowerCase())
    }
  }
  const solution = solutionOf(5)
  for (const letter of solution) {
    await press(letter)
  }
  await page.keyboard.press('Backspace')
  await expect(cells(rows(page).first()).nth(4)).toHaveText('')
  await press(solution.slice(-1))
  await page.keyboard.press('Enter')
  await expect(
    rows(page).first().locator('[data-status="correct"]')
  ).toHaveCount(5)
})
