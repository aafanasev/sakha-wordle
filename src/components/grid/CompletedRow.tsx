import { getGuessStatuses } from '../../lib/statuses'
import { Cell } from './Cell'

type Props = {
  guess: string
  solution: string
  isRevealing?: boolean
  isCompact?: boolean
  isWinning?: boolean
}

export const CompletedRow = ({
  guess,
  solution,
  isRevealing,
  isCompact,
  isWinning,
}: Props) => {
  const statuses = getGuessStatuses(guess, solution)

  return (
    <div className="flex justify-center mb-1" data-testid="row">
      {guess.split('').map((letter, i) => (
        <Cell
          key={i}
          value={letter}
          status={statuses[i]}
          position={i}
          isRevealing={isRevealing}
          isCompleted
          isCompact={isCompact}
          isWinning={isWinning}
        />
      ))}
    </div>
  )
}
