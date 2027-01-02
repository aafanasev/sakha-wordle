/// <reference lib="webworker" />
/* eslint-disable no-restricted-globals */

// The service worker: serves the app from its own cache, so that a return visit
// needs no network. CRA builds it with Workbox, for production only, and fills
// self.__WB_MANIFEST with every file of the build and its revision.
//
// A new version takes over when the page asks for it (see lib/serviceWorker.ts),
// which decides whether a reload is safe, or once the last tab of the old
// version closes; lib/words.ts then keeps a started puzzle's word.

import {
  addPlugins,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { createPrecacheCheck } from './lib/precache'

declare const self: ServiceWorkerGlobalScope

const manifest = self.__WB_MANIFEST

// An empty file, or an index.html from another release, fails the
// installation instead of being cached.
addPlugins([createPrecacheCheck(manifest)])
precacheAndRoute(manifest)

// Opening the site gets the cached page. Addresses of files, such as the Yandex
// verification page, go to the network.
registerRoute(
  new NavigationRoute(
    createHandlerBoundToURL(process.env.PUBLIC_URL + '/index.html'),
    { denylist: [/\/[^/?]+\.[^/]+$/] }
  )
)

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

// The daily reminder (see lib/reminders.ts). A new one replaces one that was
// never opened. Always shown, even over an open game: Safari takes the
// permission away from a site that receives pushes without showing them.
self.addEventListener('push', (event) => {
  const { title, body } = event.data?.json().notification ?? {}
  if (title) {
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: `${process.env.PUBLIC_URL}/logo192.png`,
        tag: 'reminder',
      })
    )
  }
})

// Loads the page afresh, as a game left open since yesterday still shows
// yesterday's puzzle. Analytics reads the source of the visit from the address.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = `${process.env.PUBLIC_URL}/?utm_source=reminder&utm_medium=push`
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then(([client]) =>
        client
          ? client.focus().then(() => client.navigate(url))
          : self.clients.openWindow(url)
      )
  )
})

export {}
