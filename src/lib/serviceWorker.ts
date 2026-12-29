import { loadGameStateFromLocalStorage, StoredGameState } from './localStorage'
import { getWordOfDay, Mode } from './words'

// Registers the service worker (src/service-worker.ts) and decides when a new
// version of the app takes over. Players should get new versions quickly, but
// a reload must never interrupt a puzzle in progress or lose typed letters. A
// new version therefore takes over, with a reload, only while the board on
// screen hasn't started today's puzzle; otherwise it waits
// until that is safe, on a later visit or when the app comes back to the
// foreground. If it takes over anyway, as it does once the last tab of the old
// version closes, words.ts keeps a started puzzle's word for the rest of the
// day, in case a release changed it (schedule eras should prevent that). A
// reload resumes any mode's started puzzle the same way.

// The board on screen: its mode, and the puzzle number it opened with.
let board: { mode: Mode; day: number } | null = null
let hasTyped = false
// Set once the worker is registered: retries a waiting version, and a reload
// owed to one that has taken over, now that it may be safe.
let retryUpdate = () => {}

// Called when a board opens. Letters typed on an earlier board are gone, so
// a switch to an untouched board lets a held-back version take over.
export const noteBoard = (mode: Mode, day: number) => {
  board = { mode, day }
  hasTyped = false
  retryUpdate()
}

// Called on every letter typed, so that a reload can't lose them.
export const noteInput = () => {
  hasTyped = true
}

// Whether a reload could cost the player the board's game: a letter typed, or
// a guess saved for today's puzzle. A board left open overnight still shows an
// earlier day's puzzle (boardDay), whose input doesn't count.
export const hasStartedToday = (
  stored: StoredGameState | null,
  typed: boolean,
  boardDay: number,
  today: number
) =>
  boardDay === today &&
  (typed || (stored?.day === today && stored.guesses.length > 0))

export const isPlaying = () =>
  board !== null &&
  hasStartedToday(
    loadGameStateFromLocalStorage(board.mode),
    hasTyped,
    board.day,
    getWordOfDay(board.mode).solutionIndex
  )

type Worker = Pick<ServiceWorker, 'postMessage'>

// How long a new version may take to take over once asked.
const ACTIVATION_TIMEOUT_MS = 10000

// The update rules, apart from the browser's events so that they can be tested.
// retry asks again for whichever version is waiting then.
export const createUpdater = (
  isPlaying: () => boolean,
  reload: () => void,
  retry: () => void,
  later: (callback: () => void) => void = (callback) => {
    setTimeout(callback, ACTIVATION_TIMEOUT_MS)
  }
) => {
  // The new version asked to take over, until it does or the time runs out.
  let asked: Worker | null = null
  // A new version took over, but the page still runs the old version's code.
  let isReloadPending = false

  const reloadIfSafe = () => {
    if (isReloadPending && !asked && !isPlaying()) {
      reload()
    }
  }

  return {
    // A new version is installed and waits for the old version's pages to
    // close; it takes over now if the player hasn't started today's game. A
    // later version replaces one that was asked and hasn't taken over.
    onWaiting: (worker: Worker) => {
      if (worker === asked || isPlaying()) {
        return
      }
      asked = worker
      worker.postMessage({ type: 'SKIP_WAITING' })
      // A request that has no effect mustn't hold back updates for as long as
      // the tab stays open.
      later(() => {
        if (asked === worker) {
          asked = null
          retry()
        }
      })
    },
    // A new version took over, asked by this page or by another tab. The
    // player may have typed meanwhile: then the reload waits until it is safe.
    onControllerChange: () => {
      asked = null
      isReloadPending = true
      reloadIfSafe()
    },
    // The page is back in the foreground, possibly on a later day.
    onResume: reloadIfSafe,
  }
}

export const watch = (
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

  retryUpdate = () => {
    takeOverIfWaiting()
    updater.onResume()
  }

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
  const updater = createUpdater(
    isPlaying,
    () => window.location.reload(),
    () => retryUpdate()
  )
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
