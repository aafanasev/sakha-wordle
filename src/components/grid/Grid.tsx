import { MAX_CHALLENGES } from '../../constants/settings'
import { CompletedRow } from './CompletedRow'
import { CurrentRow } from './CurrentRow'
import { EmptyRow } from './EmptyRow'

type Props = {
  guesses: string[]
  currentGuess: string
  solution: string
  isRevealing?: boolean
  isWinning?: boolean
}

export const Grid = ({
  guesses,
  currentGuess,
  solution,
  isRevealing,
  isWinning,
}: Props) => {
  const wordLength = solution.length
  const isCompact = wordLength > 5

  const empties =
    guesses.length < MAX_CHALLENGES - 1
      ? Array.from(Array(MAX_CHALLENGES - 1 - guesses.length))
      : []

  return (
    <div className="flex flex-col flex-1 justify-center md:flex-none md:pb-6">
      {guesses.map((guess, i) => (
        <CompletedRow
          key={i}
          guess={guess}
          solution={solution}
          isCompact={isCompact}
          isRevealing={isRevealing && guesses.length - 1 === i}
          isWinning={isWinning && guess === solution}
        />
      ))}
      {guesses.length < MAX_CHALLENGES && (
        <CurrentRow
          guess={currentGuess}
          wordLength={wordLength}
          isCompact={isCompact}
        />
      )}
      {empties.map((_, i) => (
        <EmptyRow key={i} wordLength={wordLength} isCompact={isCompact} />
      ))}
    </div>
  )
}
