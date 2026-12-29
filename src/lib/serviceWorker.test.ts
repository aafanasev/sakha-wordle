import {
  createUpdater,
  hasStartedToday,
  isPlaying,
  noteBoard,
  watch,
} from './serviceWorker'
import { getWordOfDay } from './words'

const TODAY = 1804

describe('hasStartedToday', () => {
  test('a new player has not started', () => {
    expect(hasStartedToday(null, false, TODAY, TODAY)).toBe(false)
  })

  test("yesterday's guesses don't count", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: TODAY - 1 }
    expect(hasStartedToday(stored, false, TODAY, TODAY)).toBe(false)
  })

  test('a page opened today has not started until a guess or a letter', () => {
    const stored = { guesses: [], solution: 'ТӨРҮТ', day: TODAY }
    expect(hasStartedToday(stored, false, TODAY, TODAY)).toBe(false)
  })

  test("a guess for today's puzzle has started", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ТӨРҮТ', day: TODAY }
    expect(hasStartedToday(stored, false, TODAY, TODAY)).toBe(true)
  })

  test('a letter typed has started', () => {
    expect(hasStartedToday(null, true, TODAY, TODAY)).toBe(true)
  })

  test("a page left open overnight hasn't started today's puzzle", () => {
    const stored = { guesses: ['САХАЛ'], solution: 'ЭРЧИМ', day: TODAY - 1 }
    expect(hasStartedToday(stored, true, TODAY - 1, TODAY)).toBe(false)
  })
})

describe('createUpdater', () => {
  let playing: boolean
  let reload: jest.Mock
  let retry: jest.Mock
  let timeouts: (() => void)[]
  let updater: ReturnType<typeof createUpdater>
  const worker = () => ({ postMessage: jest.fn() })
  const timeOut = () => timeouts.splice(0).forEach((callback) => callback())

  beforeEach(() => {
    playing = false
    reload = jest.fn()
    retry = jest.fn()
    timeouts = []
    updater = createUpdater(
      () => playing,
      reload,
      retry,
      (callback) => timeouts.push(callback)
    )
  })

  test('a new version takes over and reloads before the player starts', () => {
    const next = worker()
    updater.onWaiting(next)
    expect(next.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    updater.onControllerChange()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  test('a new version waits while the player is playing', () => {
    playing = true
    const next = worker()
    updater.onWaiting(next)
    expect(next.postMessage).not.toHaveBeenCalled()
  })

  test('a reload deferred by typing during activation happens on a later resume', () => {
    updater.onWaiting(worker())
    playing = true // a letter typed while the new version activates
    updater.onControllerChange()
    updater.onResume()
    expect(reload).not.toHaveBeenCalled()

    playing = false // the next day
    updater.onResume()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  test('a deferred reload does not block a later release', () => {
    updater.onWaiting(worker())
    playing = true
    updater.onControllerChange()

    playing = false
    const later = worker()
    updater.onWaiting(later)
    expect(later.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    // Not until the later version has taken over, so that it reloads once.
    updater.onResume()
    expect(reload).not.toHaveBeenCalled()
    updater.onControllerChange()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  test('a later version replaces one that was asked and never took over', () => {
    const stuck = worker()
    updater.onWaiting(stuck)
    const next = worker()
    updater.onWaiting(next)
    expect(next.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
  })

  test('a request with no effect is retried once the time runs out', () => {
    const stuck = worker()
    updater.onWaiting(stuck)
    updater.onWaiting(stuck)
    expect(stuck.postMessage).toHaveBeenCalledTimes(1)
    expect(retry).not.toHaveBeenCalled()

    timeOut()
    expect(retry).toHaveBeenCalledTimes(1)
    updater.onWaiting(stuck)
    expect(stuck.postMessage).toHaveBeenCalledTimes(2)
  })

  test('a version that took over in time is not retried', () => {
    updater.onWaiting(worker())
    updater.onControllerChange()
    timeOut()
    expect(retry).not.toHaveBeenCalled()
  })

  test('a version that another tab activated reloads this tab when safe', () => {
    playing = true
    updater.onControllerChange()
    expect(reload).not.toHaveBeenCalled()
    playing = false
    updater.onResume()
    expect(reload).toHaveBeenCalledTimes(1)
  })
})

describe('watch', () => {
  beforeEach(() => {
    localStorage.clear()
    // A page served by the previous version.
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { controller: {} },
    })
  })

  afterEach(() => {
    localStorage.clear()
    delete (navigator as { serviceWorker?: unknown }).serviceWorker
  })

  test('a version held back by a started game takes over on a switch to an untouched board', () => {
    const day5 = getWordOfDay(5)
    localStorage.setItem(
      'gameState',
      JSON.stringify({
        guesses: ['САХАЛ'],
        solution: day5.solution,
        day: day5.solutionIndex,
      })
    )
    noteBoard(5, day5.solutionIndex)

    // Installed while the 5-letter game is started: it waits.
    const waiting = { postMessage: jest.fn() }
    const registration = {
      waiting,
      installing: null,
      addEventListener: jest.fn(),
      update: jest.fn(() => Promise.resolve()),
    }
    watch(
      registration as unknown as ServiceWorkerRegistration,
      createUpdater(isPlaying, jest.fn(), jest.fn(), jest.fn())
    )
    expect(waiting.postMessage).not.toHaveBeenCalled()

    // The tab stays visible, and the player switches to the 6-letter board.
    noteBoard(6, getWordOfDay(6).solutionIndex)
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
  })
})
