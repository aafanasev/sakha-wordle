import { getScriptSource, reportLoadTimings } from './performance'

const mockRecord = jest.fn()
jest.mock('firebase/performance', () => ({
  getPerformance: () => ({}),
  trace: () => ({ record: mockRecord }),
}))
const mockLog = jest.fn()
jest.mock('./analytics', () => ({
  log: (...args: unknown[]) => mockLog(...args),
}))
jest.mock('./firebase', () => ({ firebaseApp: {} }))

const entry = (transferSize: number | undefined, encodedBodySize: number) =>
  ({ transferSize, encodedBodySize } as PerformanceResourceTiming)

describe('getScriptSource', () => {
  test('nothing transferred is the browser cache', () => {
    expect(getScriptSource(entry(0, 101354))).toBe('cache')
  })

  test('only headers transferred is a 304 revalidation', () => {
    expect(getScriptSource(entry(300, 101354))).toBe('revalidated')
  })

  test('headers and body transferred is a download', () => {
    expect(getScriptSource(entry(101654, 101354))).toBe('network')
  })

  test('missing or hidden sizes are unknown', () => {
    expect(getScriptSource(undefined)).toBe('unknown')
    expect(getScriptSource(entry(undefined, 101354))).toBe('unknown')
    expect(getScriptSource(entry(0, 0))).toBe('unknown')
  })
})

describe('reportLoadTimings', () => {
  const realLocation = window.location
  let online: jest.SpyInstance

  beforeEach(() => {
    mockRecord.mockClear()
    mockLog.mockClear()
    online = jest.spyOn(navigator, 'onLine', 'get')
    performance.getEntriesByType = () => []
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { hostname: 'wordle.afanasev.net' },
    })
  })

  afterEach(() => {
    online.mockRestore()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: realLocation,
    })
  })

  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

  test('records the app_start trace and event when online', async () => {
    online.mockReturnValue(true)
    const now = jest.spyOn(performance, 'now').mockReturnValue(1234)
    reportLoadTimings(false)
    await settle()
    now.mockRestore()
    expect(mockRecord).toHaveBeenCalledTimes(1)
    expect(mockLog).toHaveBeenCalledWith('app_start', {
      seconds: '1.2',
      main_js: 'unknown',
    })
  })

  test('skips Firebase when the game opens offline', async () => {
    online.mockReturnValue(false)
    reportLoadTimings(false)
    await settle()
    expect(mockRecord).not.toHaveBeenCalled()
    expect(mockLog).not.toHaveBeenCalled()
  })
})
