import { Page } from '@playwright/test'
import {
  definitionOf,
  expect,
  guess,
  openGame,
  solutionOf,
  statsDialog,
  test,
} from './game'

// Playwright only reports service workers in Chromium.
test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'service workers are only observable in Chromium'
)

// Opens the game, waits until the service worker has installed and cached the
// build, then reloads, as a player's next visit, which the worker serves.
const openWithWorker = async (page: Page, offline = false) => {
  await openGame(page, 5)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.context().setOffline(offline)
  await page.reload()
  expect(
    await page.evaluate(() => navigator.serviceWorker.controller !== null)
  ).toBe(true)
}

const cachedFiles = (page: Page) =>
  page.evaluate(async () => {
    const files: string[] = []
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      for (const request of await cache.keys()) {
        files.push(new URL(request.url).pathname)
      }
    }
    return files
  })

test('caches the whole build on the first visit', async ({ page }) => {
  await openWithWorker(page)

  const files = await cachedFiles(page)
  expect(files).toContain('/index.html')
  expect(files.some((file) => /^\/static\/js\/main\.\w+\.js$/.test(file))).toBe(
    true
  )
  expect(files.some((file) => /definitions5\.\w+\.chunk\.js$/.test(file))).toBe(
    true
  )
  expect(files.some((file) => /definitions6\.\w+\.chunk\.js$/.test(file))).toBe(
    true
  )
})

test('plays offline once the build is cached', async ({ page, context }) => {
  await openWithWorker(page, true)

  for (const mode of [5, 6] as const) {
    await openGame(page, mode)
    await guess(page, mode, solutionOf(mode))
    const dialog = statsDialog(page, mode)
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText(definitionOf(mode))).toBeVisible()
  }
  await context.setOffline(false)
})
