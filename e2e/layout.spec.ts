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
  const press = async (key: string) => {
    if (key === 'Ҕ') {
      await page.keyboard.press('5')
    } else if (key === 'Backspace' || key === 'Enter') {
      await page.keyboard.press(key)
    } else {
      await page.evaluate((key) => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key }))
        window.dispatchEvent(new KeyboardEvent('keyup', { key }))
      }, key.toLowerCase())
    }
    // At a person's pace: Keyboard.tsx listens for keys again only after the
    // board has been drawn, and a key released within a few milliseconds of
    // the last one can find the listener of the board before it.
    await page.waitForTimeout(50)
  }
  const solution = solutionOf(5)
  for (const letter of solution) {
    await press(letter)
  }
  await press('Backspace')
  await expect(cells(rows(page).first()).nth(4)).toHaveText('')
  await press(solution.slice(-1))
  await press('Enter')
  await expect(
    rows(page).first().locator('[data-status="correct"]')
  ).toHaveCount(5)
})
