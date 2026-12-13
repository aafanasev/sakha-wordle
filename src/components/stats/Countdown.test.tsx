import { act, render } from '@testing-library/react'
import { Countdown } from './Countdown'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE

const renderCountdown = (msLeft: number) =>
  render(<Countdown date={Date.now() + msLeft} className="tabular-nums" />)

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms)
  })

// Spied on rather than counted with jest.getTimerCount(), which also counts
// a timeout React's scheduler leaves pending under fake timers.
let setIntervalSpy: jest.SpyInstance
let clearIntervalSpy: jest.SpyInstance
const intervalId = () => setIntervalSpy.mock.results[0].value

beforeEach(() => {
  jest.useFakeTimers('modern')
  jest.setSystemTime(new Date(2027, 0, 10, 12, 0, 0))
  setIntervalSpy = jest.spyOn(window, 'setInterval')
  clearIntervalSpy = jest.spyOn(window, 'clearInterval')
})

afterEach(() => {
  jest.restoreAllMocks()
  jest.useRealTimers()
})

test('shows the time left as zero-padded HH:MM:SS in a span', () => {
  const { container } = renderCountdown(3 * HOUR + 4 * MINUTE + 5 * SECOND)
  expect(container.innerHTML).toBe('<span class="tabular-nums">03:04:05</span>')
})

test('counts any days in the hours', () => {
  // a day with a change from daylight saving time is 25 hours long
  expect(renderCountdown(25 * HOUR).container).toHaveTextContent(/^25:00:00$/)
  expect(
    renderCountdown(4 * 24 * HOUR + 5 * HOUR + 6 * SECOND).container
  ).toHaveTextContent(/^101:00:06$/)
})

test('rounds to the nearest second', () => {
  expect(renderCountdown(59 * SECOND + 499).container).toHaveTextContent(
    /^00:00:59$/
  )
  expect(renderCountdown(59 * SECOND + 500).container).toHaveTextContent(
    /^00:01:00$/
  )
})

test('ticks every second', () => {
  const { container } = renderCountdown(HOUR)
  expect(setIntervalSpy).toHaveBeenCalledTimes(1)
  expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), SECOND)
  expect(container).toHaveTextContent(/^01:00:00$/)

  advance(SECOND - 1)
  expect(container).toHaveTextContent(/^01:00:00$/)
  advance(1)
  expect(container).toHaveTextContent(/^00:59:59$/)
  advance(SECOND)
  expect(container).toHaveTextContent(/^00:59:58$/)
  advance(58 * SECOND)
  expect(container).toHaveTextContent(/^00:59:00$/)
})

test('stops at 00:00:00', () => {
  const { container } = renderCountdown(2 * SECOND)
  advance(SECOND)
  expect(container).toHaveTextContent(/^00:00:01$/)
  expect(clearIntervalSpy).not.toHaveBeenCalled()
  advance(SECOND)
  expect(container).toHaveTextContent(/^00:00:00$/)
  expect(clearIntervalSpy).toHaveBeenCalledWith(intervalId())

  advance(HOUR)
  expect(container).toHaveTextContent(/^00:00:00$/)
})

test('shows 00:00:00 without ticking once the date has passed', () => {
  const { container } = renderCountdown(-5 * SECOND)
  expect(container).toHaveTextContent(/^00:00:00$/)
  expect(setIntervalSpy).not.toHaveBeenCalled()
})

test('stops ticking when unmounted', () => {
  const { unmount } = renderCountdown(HOUR)
  expect(clearIntervalSpy).not.toHaveBeenCalled()
  unmount()
  expect(clearIntervalSpy).toHaveBeenCalledWith(intervalId())
})
