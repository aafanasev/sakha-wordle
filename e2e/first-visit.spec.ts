import {
  expect,
  guess,
  helpDialog,
  modeRadio,
  MODES,
  test,
  wrongGuesses,
} from './game'

test.use({ isFirstVisit: true })

for (const mode of MODES) {
  test(`shows How to play once, opening in the ${mode}-letter mode`, async ({
    page,
  }) => {
    await page.goto(mode === 5 ? '/' : `/#${mode}`)
    await expect(helpDialog(page)).toBeVisible()
    await expect(
      helpDialog(page).getByRole('heading', { name: 'Хайдах оонньоонор' })
    ).toBeInViewport({ ratio: 1 })
    // Not on the link to X, which Enter would open.
    await expect(helpDialog(page).locator('p').first()).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(helpDialog(page)).toBeHidden()
    await guess(page, mode, wrongGuesses(mode, 1)[0])

    const other = mode === 5 ? 6 : 5
    await modeRadio(page, other).click()
    await expect(modeRadio(page, other)).toBeChecked()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await page.reload()
    await expect(modeRadio(page, other)).toBeChecked()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
}
