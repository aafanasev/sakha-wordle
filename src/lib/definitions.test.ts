import { getDefinition } from './definitions'

jest.mock('../constants/definitions', () => ({
  DEFINITIONS: {
    сайын: 'Дьыл ордук итии кэмэ.',
    аньыы: '',
  },
}))

test('returns the definition of a word', () => {
  expect(getDefinition('сайын')).toBe('Дьыл ордук итии кэмэ.')
})

test('looks the word up in lower case', () => {
  expect(getDefinition('САЙЫН')).toBe('Дьыл ордук итии кэмэ.')
})

test('an empty definition counts as none', () => {
  expect(getDefinition('аньыы')).toBeUndefined()
})

test('a word without an entry has no definition', () => {
  expect(getDefinition('балык')).toBeUndefined()
})
