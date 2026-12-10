import { getScriptSource } from './performance'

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
