import { log } from './analytics'

// Load timings from real players, sent to Firebase Performance Monitoring
// (Performance in the Firebase console). Its page load trace records LCP, INP,
// CLS and FCP on its own, but can't be split by anything of ours. The app_start
// trace adds the time until the board is rendered, split by how main.js was
// fetched (by the service worker, or by the browser itself) and by whether the
// player has opened the game before.
//
// Firebase has no way to export these, so Analytics gets the time and how main.js
// was fetched too, in an app_start event that scripts/analytics.js reads.

// Only the live site reports, so that development doesn't mix into the numbers.
const PRODUCTION_HOSTNAME = 'wordle.afanasev.net'

export type ScriptSource =
  | 'worker'
  | 'cache'
  | 'revalidated'
  | 'network'
  | 'unknown'

// How the browser got a script: from its cache without asking the server,
// from its cache after the server answered 304 Not Modified, or downloaded.
export const getScriptSource = (
  entry: PerformanceResourceTiming | undefined
): ScriptSource => {
  // Older Safari has no transferSize; a body size of 0 means the sizes are
  // hidden from us, as they are for scripts from other origins.
  if (
    !entry ||
    typeof entry.transferSize !== 'number' ||
    !entry.encodedBodySize
  ) {
    return 'unknown'
  }
  if (entry.transferSize === 0) {
    return 'cache'
  }
  // A 304 transfers only headers, while the body comes from the cache.
  return entry.transferSize < entry.encodedBodySize ? 'revalidated' : 'network'
}

const findMainScript = () =>
  performance
    .getEntriesByType('resource')
    .find((entry) => /\/static\/js\/main\.[0-9a-f]+\.js$/.test(entry.name)) as
    | PerformanceResourceTiming
    | undefined

// Call right after the first render. returning must be worked out before it,
// as the first render already saves the game state.
export const reportLoadTimings = (returning: boolean) => {
  const renderedAt = performance.now()
  if (window.location.hostname !== PRODUCTION_HOSTNAME) {
    return
  }
  // A page the service worker controls got all of its files from it.
  const servedByWorker =
    'serviceWorker' in navigator && navigator.serviceWorker.controller !== null

  // The SDK loads after the page has, so that it doesn't slow down the load it
  // measures. It still gets the earlier timings, which the browser keeps.
  const start = () => {
    // Opened offline from the service worker's cache, Firebase's own requests
    // would fail with uncaught errors, as in analytics.ts.
    if (!navigator.onLine) {
      return
    }
    const mainJs = servedByWorker ? 'worker' : getScriptSource(findMainScript())
    log('app_start', {
      seconds: (renderedAt / 1000).toFixed(1),
      main_js: mainJs,
    })
    Promise.all([import('firebase/performance'), import('./firebase')])
      .then(([{ getPerformance, trace }, { firebaseApp }]) => {
        const perf = getPerformance(firebaseApp)
        const navigationStart =
          performance.timeOrigin || Date.now() - performance.now()
        trace(perf, 'app_start').record(navigationStart, renderedAt, {
          attributes: {
            main_js: mainJs,
            returning: returning ? 'yes' : 'no',
          },
        })
      })
      // A failed download of the SDK only costs this visit's numbers.
      .catch(() => {})
  }
  if (document.readyState === 'complete') {
    start()
  } else {
    window.addEventListener('load', start, { once: true })
  }
}
