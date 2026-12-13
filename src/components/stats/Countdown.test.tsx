import { act, render } from '@testing-library/react'
import { Countdown } from './Countdown'

const HOUR = 60 * 60 * 1000

beforeEach(() => jest.useFakeTimers('modern'))
afterEach(() => jest.useRealTimers())

const renderIn = (ms: number) =>
  render(<Countdown date={Date.now() + ms} />).container

test('shows the time left as HH:MM:SS, with any days in the hours', () => {
  expect(renderIn(3 * HOUR + 4 * 60 * 1000 + 5000).textContent).toBe('03:04:05')
  expect(renderIn(4 * 24 * HOUR + 5 * HOUR).textContent).toBe('101:00:00')
})

test('ticks every second and stops at zero', () => {
  const container = renderIn(2000)
  act(() => {
    jest.advanceTimersByTime(1000)
  })
  expect(container.textContent).toBe('00:00:01')
  act(() => {
    jest.advanceTimersByTime(5000)
  })
  expect(container.textContent).toBe('00:00:00')
})
