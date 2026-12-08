import { GameStats } from '../../lib/localStorage'
import { Progress } from './Progress'

type Props = {
  gameStats: GameStats
  // 1-based number of guesses today's game was won in, to highlight that row.
  currentDayGuesses?: number
}

export const Histogram = ({ gameStats, currentDayGuesses }: Props) => {
  const winDistribution = gameStats.winDistribution
  const maxValue = Math.max(...winDistribution) || 1

  return (
    <div className="columns-1 justify-left m-2 text-sm dark:text-white">
      {winDistribution.map((value, i) => (
        <Progress
          key={i}
          index={i}
          size={90 * (value / maxValue)}
          label={String(value)}
          isCurrentDayRow={currentDayGuesses === i + 1}
        />
      ))}
    </div>
  )
}
