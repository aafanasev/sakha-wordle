// Each test imports analytics afresh, once it has set how far the page has
// loaded, so there is no import up here to make this file a module.
export {}

const mockLogEvent = jest.fn()
const mockIsSupported = jest.fn()
let mockBlocked = false

jest.mock('firebase/analytics', () => {
  if (mockBlocked) {
    throw new Error('Loading chunk failed')
  }
  return {
    getAnalytics: (app: string) => ({ app }),
    isSupported: () => mockIsSupported(),
    logEvent: (...args: unknown[]) => mockLogEvent(...args),
  }
})
jest.mock('./firebase', () => ({ firebaseApp: 'app' }))

// Lets the imports and Firebase's promises settle.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

let readyState: DocumentReadyState
const loadPage = () => {
  readyState = 'complete'
  window.dispatchEvent(new Event('load'))
}

const unhandled = jest.fn()
beforeAll(() => {
  Object.defineProperty(document, 'readyState', {
    configurable: true,
    get: () => readyState,
  })
  process.on('unhandledRejection', unhandled)
})
afterAll(() => {
  delete (document as any).readyState
  process.off('unhandledRejection', unhandled)
})

beforeEach(() => {
  jest.resetModules()
  mockLogEvent.mockReset()
  mockIsSupported.mockReset().mockResolvedValue(true)
  mockBlocked = false
  readyState = 'loading'
})

test('events logged before the page has loaded are sent after it, in order', async () => {
  const { log } = await import('./analytics')
  log('first')
  log('second', { mode: 6 })
  await settle()
  expect(mockLogEvent).not.toHaveBeenCalled()

  loadPage()
  await settle()
  log('third')
  await settle()
  expect(mockLogEvent.mock.calls).toEqual([
    [{ app: 'app' }, 'first', undefined],
    [{ app: 'app' }, 'second', { mode: 6 }],
    [{ app: 'app' }, 'third', undefined],
  ])
})

test('a page that has already loaded loads Firebase straight away', async () => {
  readyState = 'complete'
  const { log } = await import('./analytics')
  log('first')
  await settle()
  expect(mockLogEvent.mock.calls).toEqual([
    [{ app: 'app' }, 'first', undefined],
  ])
})

test('without analytics support, events are dropped', async () => {
  mockIsSupported.mockResolvedValue(false)
  const { log } = await import('./analytics')
  log('first')
  loadPage()
  await settle()
  expect(mockLogEvent).not.toHaveBeenCalled()
})

test('a failed download of Firebase drops events silently', async () => {
  mockBlocked = true
  const error = jest.spyOn(console, 'error')
  const { log } = await import('./analytics')
  log('first')
  loadPage()
  await settle()
  expect(mockLogEvent).not.toHaveBeenCalled()
  expect(unhandled).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
})
