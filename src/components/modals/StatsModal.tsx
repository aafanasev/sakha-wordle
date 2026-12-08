import Countdown from 'react-countdown'
import classnames from 'classnames'
import { StatBar } from '../stats/StatBar'
import { Histogram } from '../stats/Histogram'
import { GameStats } from '../../lib/localStorage'
import {
  postStatusToX,
  shareStatus,
  copyStatus,
  canShareNatively,
} from '../../lib/share'
import { getDefinition } from '../../lib/definitions'
import { solution, solutionIndex, tomorrow } from '../../lib/words'
import { BaseModal } from './BaseModal'
import { XIcon } from '../icons/XIcon'
import { ShareIcon, DuplicateIcon } from '@heroicons/react/outline'
import {
  GAME_TITLE,
  STATISTICS_TITLE,
  GUESS_DISTRIBUTION_TEXT,
  NEW_WORD_TEXT,
  ANSWER_TEXT,
  X_TEXT,
  SHARE_TEXT,
  COPY_TEXT,
} from '../../constants/strings'

type Props = {
  isOpen: boolean
  handleClose: () => void
  guesses: string[]
  gameStats: GameStats
  isGameLost: boolean
  isGameWon: boolean
  handleCopy: () => void
}

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">
    {children}
  </h4>
)

const WordCard = ({ isGameLost }: { isGameLost: boolean }) => {
  const definition = getDefinition(solution)
  return (
    <div className="mt-3 mb-4">
      {isGameLost && <SectionTitle>{ANSWER_TEXT}</SectionTitle>}
      <div className="flex justify-center mt-1">
        <span className="sr-only">{solution}</span>
        {solution.split('').map((letter, i) => (
          <div
            key={i}
            aria-hidden="true"
            className={classnames(
              'w-11 h-11 mx-0.5 flex items-center justify-center rounded text-2xl font-bold text-white',
              isGameLost ? 'bg-slate-500' : 'bg-green-500'
            )}
          >
            {letter}
          </div>
        ))}
      </div>
      {definition && (
        <p className="mt-3 text-sm text-gray-700 dark:text-gray-200">
          {definition.pos && (
            <span className="italic text-gray-500 dark:text-gray-400">
              {definition.pos}{' '}
            </span>
          )}
          {definition.def}
        </p>
      )}
    </div>
  )
}

export const StatsModal = ({
  isOpen,
  handleClose,
  guesses,
  gameStats,
  isGameLost,
  isGameWon,
  handleCopy,
}: Props) => {
  const isGameOver = isGameLost || isGameWon

  const personalStats = gameStats.totalGames > 0 && (
    <div
      className={classnames(
        isGameOver && 'mt-4 pt-4 border-t border-gray-200 dark:border-gray-700'
      )}
    >
      <StatBar gameStats={gameStats} />
      <div className="mt-3">
        <SectionTitle>{GUESS_DISTRIBUTION_TEXT}</SectionTitle>
      </div>
      <Histogram
        gameStats={gameStats}
        currentDayGuesses={isGameWon ? guesses.length : undefined}
      />
    </div>
  )

  if (!isGameOver) {
    return (
      <BaseModal
        title={STATISTICS_TITLE}
        isOpen={isOpen}
        handleClose={handleClose}
      >
        {personalStats || <StatBar gameStats={gameStats} />}
      </BaseModal>
    )
  }

  const nativeShare = canShareNatively()

  return (
    <BaseModal
      title={`${GAME_TITLE} №${solutionIndex}`}
      isOpen={isOpen}
      handleClose={handleClose}
      isSheet={true}
    >
      <WordCard isGameLost={isGameLost} />

      <div className="flex space-x-2">
        <button
          type="button"
          className="flex-1 rounded-md shadow-sm py-2.5 inline-flex items-center justify-center gap-2 font-medium text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-green-600 hover:bg-green-700 focus-visible:ring-green-500"
          onClick={() => {
            if (nativeShare) {
              shareStatus(guesses, isGameLost)
            } else {
              copyStatus(guesses, isGameLost)
              handleCopy()
            }
          }}
        >
          {nativeShare ? (
            <ShareIcon className="h-5 w-5" aria-hidden="true" />
          ) : (
            <DuplicateIcon className="h-5 w-5" aria-hidden="true" />
          )}
          {nativeShare ? SHARE_TEXT : COPY_TEXT}
        </button>
        <button
          type="button"
          aria-label={X_TEXT}
          title={X_TEXT}
          className="w-12 rounded-md shadow-sm inline-flex items-center justify-center text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-gray-900 hover:bg-black focus-visible:ring-gray-500 dark:bg-gray-700 dark:hover:bg-gray-600"
          onClick={() => {
            postStatusToX(guesses, isGameLost)
          }}
        >
          <XIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
        {NEW_WORD_TEXT}{' '}
        <Countdown
          className="font-medium tabular-nums text-gray-900 dark:text-gray-100"
          date={tomorrow}
          daysInHours={true}
        />
      </p>

      {personalStats}
    </BaseModal>
  )
}
