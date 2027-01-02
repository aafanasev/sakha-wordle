type EventParams = {
  [key: string]: any
}

// Firebase isn't needed to draw the board, so it loads after the page has,
// which keeps it out of main.js.
const pageLoaded = new Promise<void>((resolve) => {
  if (document.readyState === 'complete') {
    resolve()
  } else {
    window.addEventListener('load', () => resolve(), { once: true })
  }
})

// How the game was opened: from an icon on the Home Screen (standalone) or in a
// browser tab. iOS has navigator.standalone; other browsers match the media query.
export const getDisplayMode = () =>
  (navigator as { standalone?: boolean }).standalone ||
  window.matchMedia('(display-mode: standalone)').matches
    ? 'standalone'
    : 'browser'

const sendEvent = pageLoaded
  .then(() => {
    // Opened offline from the service worker's cache, Firebase can't start,
    // and its own requests fail with uncaught errors: skip it for this visit.
    if (!navigator.onLine) {
      throw new Error('offline')
    }
    return Promise.all([import('firebase/analytics'), import('./firebase')])
  })
  .then(([{ initializeAnalytics, isSupported, logEvent }, { firebaseApp }]) =>
    isSupported().then((yes) => {
      if (!yes) {
        return null
      }
      // Set in the config, so that the first page_view has it too.
      const analytics = initializeAnalytics(firebaseApp, {
        config: { user_properties: { display_mode: getDisplayMode() } },
      })
      return (eventName: string, eventParams?: EventParams) =>
        logEvent(analytics, eventName, eventParams)
    })
  )
  // Offline or behind an ad blocker, the game goes on without analytics.
  .catch(() => null)

// Events logged before Firebase has loaded wait for it, and are sent in the
// order they were logged, as they all wait on the same promise.
export const log = (eventName: string, eventParams?: EventParams) => {
  sendEvent.then((send) => {
    if (send != null) {
      send(eventName, eventParams)
    }
  })
}
