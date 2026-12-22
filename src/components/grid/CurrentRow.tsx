import { Cell } from './Cell'

type Props = {
  guess: string
  wordLength: number
  isCompact?: boolean
}

export const CurrentRow = ({ guess, wordLength, isCompact }: Props) => {
  const splitGuess = guess.split('')
  const emptyCells = Array.from(Array(wordLength - splitGuess.length))

  return (
    <div className="flex justify-center mb-1" data-testid="row">
      {splitGuess.map((letter, i) => (
        <Cell key={i} value={letter} isCompact={isCompact} />
      ))}
      {emptyCells.map((_, i) => (
        <Cell key={i} isCompact={isCompact} />
      ))}
    </div>
  )
}
