/// <reference lib="webworker" />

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

  // Records what the worker shows. registration.getNotifications() can't tell:
  // asked while a notification is being shown, Chromium forgets it.
  const [worker] = context.serviceWorkers()
  await worker.evaluate(() => {
    const { registration } = self as unknown as ServiceWorkerGlobalScope
    const show = registration.showNotification.bind(registration)
    registration.showNotification = async (title, options) => {
      await show(title, options)
      Object.assign(self, { shown: { title, body: options?.body } })
    }
  })
  await client.send('ServiceWorker.deliverPushMessage', {
    origin: new URL(page.url()).origin,
    registrationId: await registered,
    data: JSON.stringify({ notification: { title: 'Title', body: 'Body' } }),
  })
  await expect
    .poll(() => worker.evaluate(() => Reflect.get(self, 'shown')))
    .toEqual({ title: 'Title', body: 'Body' })

  const isClosed = await worker.evaluate(() => {
    // Browsers let a worker focus a page only after a real tap.
    WindowClient.prototype.focus = async function () {
      return this
    }
    let isClosed = false
    const notification = { close: () => (isClosed = true) }
    self.dispatchEvent(
      Object.assign(new ExtendableEvent('notificationclick'), { notification })
    )
    return isClosed
  })
  expect(isClosed).toBe(true)
  await expect(page).toHaveURL(/utm_source=reminder/)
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
