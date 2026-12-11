import { loadGameStateFromLocalStorage, StoredGameState } from './localStorage'
import { solution } from './words'

// Registers the service worker (src/service-worker.ts) and decides when a new
// version of the app takes over. The answer list has wrapped around, so adding
// a word changes today's word: a player must not play today's game on an
// outdated copy. A new version therefore takes over, with a reload, only while
// the player hasn't started today's game; otherwise it waits for a later visit.

let hasTyped = false

// Called on every letter typed, so that a reload can't lose them.
export const noteInput = () => {
  hasTyped = true
}

export const hasStartedToday = (
  stored: StoredGameState | null,
  todaysSolution: string,
  typed: boolean
) =>
  typed ||
  (stored !== null &&
    stored.solution === todaysSolution &&
    stored.guesses.length > 0)

let isReloading = false

const takeOver = (worker: ServiceWorker) => {
  if (
    isReloading ||
    hasStartedToday(loadGameStateFromLocalStorage(), solution, hasTyped)
  ) {
    return
  }
  isReloading = true
  // Only the tab that asked reloads: another tab may have a game going.
  navigator.serviceWorker.addEventListener('controllerchange', () =>
    window.location.reload()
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
  // Installed on an earlier visit, but the player had started that day's game.
  takeOverIfWaiting(registration)

  registration.addEventListener('updatefound', () => {
    const worker = registration.installing
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        takeOverIfWaiting(registration)
      }
    })
  })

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
