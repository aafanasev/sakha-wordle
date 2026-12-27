import { devices } from '@playwright/test'
import { expect, openGame, test } from './game'
import {
  REMINDERS_HOME_SCREEN_DESC,
  REMINDERS_TEXT,
} from '../src/constants/strings'

test('shows a pushed reminder, and a tap on it opens the game', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium can fake a push')
  await context.grantPermissions(['notifications'])
  const client = await context.newCDPSession(page)
  const registered = new Promise<string>((resolve) =>
    client.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) =>
      registrations.forEach((r) => resolve(r.registrationId))
    )
  )
  await client.send('ServiceWorker.enable')
  await openGame(page, 5)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()

  await client.send('ServiceWorker.deliverPushMessage', {
    origin: new URL(page.url()).origin,
    registrationId: await registered,
    data: JSON.stringify({ notification: { title: 'Title', body: 'Body' } }),
  })
  const shown = () =>
    page.evaluate(async () => {
      const { getNotifications } = ServiceWorkerRegistration.prototype
      const registration = await navigator.serviceWorker.ready
      const list = await getNotifications.call(registration)
      return list.map(({ title, body }) => ({ title, body }))
    })
  await expect.poll(shown).toEqual([{ title: 'Title', body: 'Body' }])

  await context.serviceWorkers()[0].evaluate(async () => {
    const worker = self as unknown as ServiceWorkerGlobalScope
    // Browsers let a worker focus a page only after a real tap.
    WindowClient.prototype.focus = async function () {
      return this
    }
    const [notification] = await worker.registration.getNotifications()
    worker.dispatchEvent(
      new NotificationEvent('notificationclick', { notification })
    )
  })
  await expect(page).toHaveURL(/utm_source=reminder/)
  await expect.poll(shown).toEqual([])
})

test.describe('in Safari on an iPhone', () => {
  test.use({ userAgent: devices['iPhone 14'].userAgent })

  test('asks for the Home Screen first', async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'PushManager')
    })
    await openGame(page, 5)
    await page.locator('svg.cursor-pointer').nth(2).click()
    await expect(page.getByLabel(REMINDERS_TEXT)).toBeDisabled()
    await expect(page.getByText(REMINDERS_HOME_SCREEN_DESC)).toBeVisible()
  })
})
