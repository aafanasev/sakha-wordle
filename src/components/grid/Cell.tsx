import { CharStatus } from '../../lib/statuses'
import classnames from 'classnames'
import { REVEAL_TIME_MS, WIN_JUMP_STEP_MS } from '../../constants/settings'

type Props = {
  value?: string
  status?: CharStatus
  isRevealing?: boolean
  isCompleted?: boolean
  position?: number
  // Smaller cells, so that a 6-letter row fits a narrow phone.
  isCompact?: boolean
  // In the winning row: the tile jumps, after the one on its left.
  isWinning?: boolean
}

export const Cell = ({
  value,
  status,
  isRevealing,
  isCompleted,
  position = 0,
  isCompact,
  isWinning,
}: Props) => {
  const isFilled = value && !isCompleted
  const shouldReveal = isRevealing && isCompleted
  const animationDelay = isWinning
    ? `${position * WIN_JUMP_STEP_MS}ms`
    : `${position * REVEAL_TIME_MS}ms`

  const classes = classnames(
    'border-solid border-2 flex items-center justify-center mx-0.5 font-bold rounded dark:text-white',
    {
      'w-14 h-14 text-4xl': !isCompact,
      'w-12 h-12 text-3xl': isCompact,
      'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-600':
        !status,
      'border-black dark:border-slate-100': value && !status,
      'absent shadowed bg-slate-400 dark:bg-slate-700 text-white border-slate-400 dark:border-slate-700':
        status === 'absent',
      'correct shadowed bg-green-500 text-white border-green-500':
        status === 'correct',
      'present shadowed bg-yellow-500 text-white border-yellow-500':
        status === 'present',
      'cell-fill-animation': isFilled,
      'cell-reveal': shouldReveal && !isWinning,
      'cell-win': isWinning,
    }
  )

  return (
    <div
      className={classes}
      style={{ animationDelay }}
      data-testid="cell"
      data-status={status}
    >
      <div className="letter-container" style={{ animationDelay }}>
        {value}
      </div>
    </div>
  )
}
