import { loadGameStateFromLocalStorage, StoredGameState } from './localStorage'
import { getWordOfDay, solutionIndex } from './words'

// Registers the service worker (src/service-worker.ts) and decides when a new
// version of the app takes over. The answer list has wrapped around, so adding
// a word changes today's word: a player must not play today's game on an
// outdated copy. A new version therefore takes over, with a reload, only while
// the player hasn't started today's game; otherwise it waits for a later visit.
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

let isTakingOver = false

const takeOver = (worker: ServiceWorker) => {
  if (isTakingOver || isPlaying()) {
    return
  }
  isTakingOver = true
  // Only the tab that asked reloads: another tab may have a game going.
  navigator.serviceWorker.addEventListener(
    'controllerchange',
    () => {
      // The player may have typed while the new version was activating. The
      // page then keeps running, and the next visit gets the new version.
      if (!isPlaying()) {
        window.location.reload()
      }
    },
    { once: true }
  )
  worker.postMessage({ type: 'SKIP_WAITING' })
}

// Without a controller the page was loaded from the network, and a waiting or
// newly installed worker has no older version to replace.
const takeOverIfWaiting = (registration: ServiceWorkerRegistration) => {
  if (registration.waiting && navigator.serviceWorker.controller) {
    takeOver(registration.waiting)
  }
}

const watch = (registration: ServiceWorkerRegistration) => {
  const whenInstalled = (worker: ServiceWorker | null) =>
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        takeOverIfWaiting(registration)
      }
    })

  // Installed on an earlier visit, but the player had started that day's game.
  takeOverIfWaiting(registration)
  // The browser may have started installing a new version before this ran.
  whenInstalled(registration.installing)
  registration.addEventListener('updatefound', () =>
    whenInstalled(registration.installing)
  )

  // An app opened from the home screen can stay open for days.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      takeOverIfWaiting(registration)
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
  // After the page has loaded, so that installing doesn't compete with it.
  const register = () =>
    navigator.serviceWorker
      .register(`${process.env.PUBLIC_URL}/service-worker.js`)
      .then(watch)
      .catch(() => {})
  if (document.readyState === 'complete') {
    register()
  } else {
    window.addEventListener('load', register, { once: true })
  }
}
