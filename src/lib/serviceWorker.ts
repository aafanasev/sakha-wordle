import { loadGameStateFromLocalStorage, StoredGameState } from './localStorage'
import { getWordOfDay, solutionIndex } from './words'

// Registers the service worker (src/service-worker.ts) and decides when a new
// version of the app takes over. The answer list has wrapped around, so adding
// a word changes today's word: a player must not play today's game on an
// outdated copy. A new version therefore takes over, with a reload, only while
// the player hasn't started today's game; otherwise it waits until that is
// safe, on a later visit or when the app comes back to the foreground.
// If it takes over anyway, as it does once the last tab of the old version
// closes, words.ts keeps a started puzzle's word for the rest of the day.

let hasTyped = false

// Called on every letter typed, so that a reload can't lose them.
export const noteInput = () => {
  hasTyped = true
}

// Whether a reload could cost the player today's game: a letter typed, or a
// guess saved for today's puzzle. A page left open overnight still shows an
// earlier day's puzzle (pageDay), whose input doesn't count.
export const hasStartedToday = (
  stored: StoredGameState | null,
  typed: boolean,
  pageDay: number,
  today: number
) =>
  pageDay === today &&
  (typed || (stored?.day === today && stored.guesses.length > 0))

const isPlaying = () =>
  hasStartedToday(
    loadGameStateFromLocalStorage(),
    hasTyped,
    solutionIndex,
    getWordOfDay().solutionIndex
  )

type Worker = Pick<ServiceWorker, 'postMessage'>

// The update rules, apart from the browser's events so that they can be tested.
export const createUpdater = (isPlaying: () => boolean, reload: () => void) => {
  // A new version was asked to take over and hasn't yet.
  let isActivating = false
  // A new version took over, but the page still runs the old version's code.
  let isReloadPending = false

  const reloadIfSafe = () => {
    if (isReloadPending && !isActivating && !isPlaying()) {
      reload()
    }
  }

  return {
    // A new version is installed and waits for the old version's pages to
    // close; it takes over now if the player hasn't started today's game.
    onWaiting: (worker: Worker) => {
      if (isActivating || isPlaying()) {
        return
      }
      isActivating = true
      worker.postMessage({ type: 'SKIP_WAITING' })
    },
    // A new version took over, asked by this page or by another tab. The
    // player may have typed meanwhile: then the reload waits until it is safe.
    onControllerChange: () => {
      isActivating = false
      isReloadPending = true
      reloadIfSafe()
    },
    // The page is back in the foreground, possibly on a later day.
    onResume: reloadIfSafe,
  }
}

const watch = (
  registration: ServiceWorkerRegistration,
  updater: ReturnType<typeof createUpdater>
) => {
  // Without a controller the page was loaded from the network, and a waiting
  // or newly installed worker has no older version to replace.
  const takeOverIfWaiting = () => {
    if (registration.waiting && navigator.serviceWorker.controller) {
      updater.onWaiting(registration.waiting)
    }
  }
  const whenInstalled = (worker: ServiceWorker | null) =>
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        takeOverIfWaiting()
      }
    })

  // Installed on an earlier visit, but the player had started that day's game.
  takeOverIfWaiting()
  // The browser may have started installing a new version before this ran.
  whenInstalled(registration.installing)
  registration.addEventListener('updatefound', () =>
    whenInstalled(registration.installing)
  )

  // An app opened from the home screen can stay open for days.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      takeOverIfWaiting()
      updater.onResume()
      registration.update().catch(() => {})
    }
  })
}

export const registerServiceWorker = () => {
  if (
    process.env.NODE_ENV !== 'production' ||
    !('serviceWorker' in navigator)
  ) {
    return
  }
  const updater = createUpdater(isPlaying, () => window.location.reload())
  navigator.serviceWorker.addEventListener(
    'controllerchange',
    updater.onControllerChange
  )
  // After the page has loaded, so that installing doesn't compete with it.
  const register = () =>
    navigator.serviceWorker
      .register(`${process.env.PUBLIC_URL}/service-worker.js`)
      .then((registration) => watch(registration, updater))
      .catch(() => {})
  if (document.readyState === 'complete') {
    register()
  } else {
    window.addEventListener('load', register, { once: true })
  }
}
