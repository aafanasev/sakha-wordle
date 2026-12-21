import React from 'react'
import { render, screen } from '@testing-library/react'
import { WORDS_5 } from '../constants/wordlist5'
import { WORDS_6 } from '../constants/wordlist6'
import { DEFINITIONS_5 } from '../constants/definitions5'
import { DEFINITIONS_6 } from '../constants/definitions6'

test.each([
  [5, WORDS_5, DEFINITIONS_5],
  [6, WORDS_6, DEFINITIONS_6],
] as const)(
  'the %i-letter definitions list every answer word, in order',
  (_mode, words, definitions) => {
    expect(Object.keys(definitions)).toEqual(words)
  }
)

const Definition = ({
  useDefinition,
  word,
}: {
  useDefinition: typeof import('./definitions').useDefinition
  word: string
}) => <p data-testid="definition">{useDefinition(6, word) ?? 'none'}</p>

test('a definition shows once its file has loaded', async () => {
  const { useDefinition } = await import('./definitions')
  const word = WORDS_6[0]
  render(<Definition useDefinition={useDefinition} word={word} />)

  expect(screen.getByTestId('definition')).toHaveTextContent('none')
  expect(await screen.findByText(DEFINITIONS_6[word])).toBeInTheDocument()
})

test('a definition that fails to load shows nothing, and is tried again', async () => {
  let fails = true
  jest.resetModules()
  jest.doMock('../constants/definitions6', () => {
    if (fails) throw new Error('offline')
    return { DEFINITIONS_6: { [WORDS_6[0]]: 'loaded' } }
  })
  const { loadDefinitions } = await import('./definitions')

  await expect(loadDefinitions(6)).resolves.toBeUndefined()
  fails = false
  await expect(loadDefinitions(6)).resolves.toEqual({ [WORDS_6[0]]: 'loaded' })

  jest.dontMock('../constants/definitions6')
})
