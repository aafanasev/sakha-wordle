import React from 'react'
import { fireEvent, render } from '@testing-library/react'
import { PullToRefresh, PULL_THRESHOLD } from './PullToRefresh'

const mockDisplayMode = (standalone: boolean) =>
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: standalone && query === '(display-mode: standalone)',
      media: query,
    }),
  })

const pull = (target: Element, distance: number) => {
  fireEvent.touchStart(target, { touches: [{ clientY: 100 }] })
  fireEvent.touchMove(target, { touches: [{ clientY: 100 + distance }] })
  fireEvent.touchEnd(target, { touches: [] })
}

const setup = (standalone: boolean) => {
  mockDisplayMode(standalone)
  const onRefresh = jest.fn()
  const { container } = render(
    <div>
      <PullToRefresh onRefresh={onRefresh} />
      <div data-testid="board" />
      <div className="keyboard">
        <button>А</button>
      </div>
      <div role="dialog">
        <p>modal</p>
      </div>
    </div>
  )
  const get = (selector: string) => container.querySelector(selector)!
  return { onRefresh, get }
}

test('a long pull reloads the home-screen app', () => {
  const { onRefresh, get } = setup(true)
  pull(get('[data-testid="board"]'), PULL_THRESHOLD + 10)
  expect(onRefresh).toHaveBeenCalledTimes(1)
})

test('a short pull does not reload', () => {
  const { onRefresh, get } = setup(true)
  pull(get('[data-testid="board"]'), PULL_THRESHOLD - 10)
  expect(onRefresh).not.toHaveBeenCalled()
})

test('a pull on the keyboard or in a dialog does not reload', () => {
  const { onRefresh, get } = setup(true)
  pull(get('.keyboard button'), PULL_THRESHOLD + 10)
  pull(get('[role="dialog"] p'), PULL_THRESHOLD + 10)
  expect(onRefresh).not.toHaveBeenCalled()
})

test('a browser tab leaves pulling to the browser', () => {
  const { onRefresh, get } = setup(false)
  pull(get('[data-testid="board"]'), PULL_THRESHOLD + 10)
  expect(onRefresh).not.toHaveBeenCalled()
})
