import { render, screen } from '@testing-library/react'
import { useState } from 'react'
import { Keyboard } from './Keyboard'

// Builds the guess from the value it rendered with, as Game does.
const Board = () => {
  const [guess, setGuess] = useState('')
  return (
    <>
      <output data-testid="guess">{guess}</output>
      <Keyboard
        onChar={(value) => setGuess(`${guess}${value}`)}
        onDelete={() => setGuess(guess.slice(0, -1))}
        onEnter={() => {}}
        guesses={[]}
        solution="АББАТ"
        keyboardLayout="default"
        isVibrationOn={false}
      />
    </>
  )
}

// A real key press, outside act(): React 17 renders a native event's update at
// once, but re-adds effects only later, so keys can come in between.
const press = (type: 'keydown' | 'keyup', key: string, init = {}) =>
  window.dispatchEvent(
    new KeyboardEvent(type, { key, code: key, bubbles: true, ...init })
  )

const guess = () => screen.getByTestId('guess').textContent

beforeEach(() => {
  // React warns about updates outside act(), which these tests make on purpose.
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  jest.restoreAllMocks()
})

test('keeps every letter typed before React catches up', () => {
  render(<Board />)
  press('keydown', 'а')
  press('keydown', 'б')
  press('keydown', 'б')
  expect(guess()).toBe('АББ')
  press('keydown', 'Backspace')
  press('keydown', 'Backspace')
  expect(guess()).toBe('А')
})

test('types letters in the order they are pressed, not released', () => {
  render(<Board />)
  press('keydown', 'а')
  press('keydown', 'б')
  press('keyup', 'б')
  press('keyup', 'а')
  expect(guess()).toBe('АБ')
})

test('types one letter while a key is held down', () => {
  render(<Board />)
  press('keydown', 'а')
  press('keydown', 'а', { repeat: true })
  press('keydown', 'а', { repeat: true })
  press('keyup', 'а')
  expect(guess()).toBe('А')
})

test('ignores keyboard shortcuts', () => {
  render(<Board />)
  press('keydown', 'к', { metaKey: true })
  press('keydown', 'с', { ctrlKey: true })
  expect(guess()).toBe('')
  // AltGr is Ctrl+Alt on Windows, and types letters
  press('keydown', 'ҕ', { ctrlKey: true, altKey: true })
  expect(guess()).toBe('Ҕ')
})
