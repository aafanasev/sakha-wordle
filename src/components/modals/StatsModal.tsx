import { useState } from 'react'
import classnames from 'classnames'
import { StatBar } from '../stats/StatBar'
import { Histogram } from '../stats/Histogram'
import { Countdown } from '../stats/Countdown'
import { GameStats } from '../../lib/localStorage'
import {
  postStatusToX,
  shareStatus,
  copyStatus,
  canShareNatively,
} from '../../lib/share'
import { Game, isFinishedToday, Mode, MODES } from '../../lib/words'
import { useDefinition } from '../../lib/definitions'
import {
  areRemindersOn,
  getReminderSupport,
  turnOnReminders,
} from '../../lib/reminders'
import { BaseModal } from './BaseModal'
import { XIcon } from '../icons/XIcon'
import {
  BellIcon,
  CheckIcon,
  ChevronRightIcon,
  ShareIcon,
} from '@heroicons/react/outline'
import { CommunityLinks } from '../links/CommunityLinks'
import {
  GAME_TITLE,
  STATISTICS_TITLE,
  GUESS_DISTRIBUTION_TEXT,
  NEW_WORD_TEXT,
  ANSWER_TEXT,
  OTHER_MODE_TEXT,
  X_TEXT,
  SHARE_TEXT,
  REMINDERS_TEXT,
  REMINDERS_DESC,
} from '../../constants/strings'

type Props = {
  game: Game
  isOpen: boolean
  handleClose: () => void
  guesses: string[]
  gameStats: GameStats
  isGameLost: boolean
  isGameWon: boolean
  onModeChange: (mode: Mode) => void
  handleCopy: () => void
}

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">
    {children}
  </h4>
)

const WordCard = ({
  game,
  isGameLost,
}: {
  game: Game
  isGameLost: boolean
}) => {
  const { mode, solution } = game
  const definition = useDefinition(mode, solution)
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
              solution.length > 5 ? 'w-10 h-10' : 'w-11 h-11',
              'mx-0.5 flex items-center justify-center rounded text-2xl font-bold text-white',
              isGameLost ? 'bg-slate-500' : 'bg-green-500'
            )}
          >
            {letter}
          </div>
        ))}
      </div>
      {definition && (
        <p className="mt-3 text-sm text-gray-700 dark:text-gray-200">
          {definition}
        </p>
      )}
    </div>
  )
}

// Opens the other mode while its word of the day isn't finished.
const OtherModeLink = ({
  mode,
  onModeChange,
}: {
  mode: Mode
  onModeChange: (mode: Mode) => void
}) => {
  // Read each time the popup opens.
  const [otherMode] = useState(() =>
    MODES.find((other) => other !== mode && !isFinishedToday(other))
  )
  if (!otherMode) {
    return null
  }
  return (
    <button
      type="button"
      className="-mb-3 px-3 py-3 inline-flex items-center rounded-md text-sm font-medium text-blue-600 dark:text-blue-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      onClick={() => onModeChange(otherMode)}
    >
      {OTHER_MODE_TEXT(otherMode)}
      <ChevronRightIcon className="ml-1 h-4 w-4" aria-hidden="true" />
    </button>
  )
}

// Offers the daily reminder to winners who don't have it yet.
const ReminderButton = () => {
  // Read each time the popup opens.
  const [wasOn] = useState(areRemindersOn)
  const [isOn, setIsOn] = useState(false)
  const [isChanging, setIsChanging] = useState(false)

  if (wasOn || getReminderSupport() !== 'available') {
    return null
  }
  if (isOn) {
    return (
      <p
        role="status"
        className="mt-3 py-2.5 flex items-center justify-center gap-2 text-sm font-medium text-green-600 dark:text-green-400"
      >
        <CheckIcon className="h-5 w-5" aria-hidden="true" />
        {REMINDERS_DESC}
      </p>
    )
  }

  const handleClick = async () => {
    setIsChanging(true)
    setIsOn(await turnOnReminders())
    setIsChanging(false)
  }

  return (
    <button
      type="button"
      disabled={isChanging}
      className="mt-3 w-full rounded-md border border-gray-300 dark:border-gray-600 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      onClick={handleClick}
    >
      <BellIcon className="h-5 w-5" aria-hidden="true" />
      {REMINDERS_TEXT}
    </button>
  )
}

export const StatsModal = ({
  game,
  isOpen,
  handleClose,
  guesses,
  gameStats,
  isGameLost,
  isGameWon,
  onModeChange,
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
        <CommunityLinks />
      </BaseModal>
    )
  }

  const nativeShare = canShareNatively()

  return (
    <BaseModal
      title={`${GAME_TITLE} №${game.solutionIndex}`}
      isOpen={isOpen}
      handleClose={handleClose}
    >
      <WordCard game={game} isGameLost={isGameLost} />

      <div className="flex space-x-2">
        <button
          type="button"
          className="flex-1 rounded-md shadow-sm py-2.5 inline-flex items-center justify-center gap-2 font-medium text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-green-600 hover:bg-green-700 focus-visible:ring-green-500"
          onClick={() => {
            if (nativeShare) {
              shareStatus(game, guesses, isGameLost)
            } else {
              copyStatus(game, guesses, isGameLost)
              handleCopy()
            }
          }}
        >
          <ShareIcon className="h-5 w-5" aria-hidden="true" />
          {SHARE_TEXT}
        </button>
        <button
          type="button"
          aria-label={X_TEXT}
          title={X_TEXT}
          className="w-12 rounded-md shadow-sm inline-flex items-center justify-center text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-gray-900 hover:bg-black focus-visible:ring-gray-500 dark:bg-gray-700 dark:hover:bg-gray-600"
          onClick={() => {
            postStatusToX(game, guesses, isGameLost)
          }}
        >
          <XIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
        {NEW_WORD_TEXT}{' '}
        <Countdown
          className="font-medium tabular-nums text-gray-900 dark:text-gray-100"
          date={game.tomorrow}
        />
      </p>
      {isGameWon && <ReminderButton />}
      <OtherModeLink mode={game.mode} onModeChange={onModeChange} />

      {personalStats}
      <CommunityLinks />
    </BaseModal>
  )
}
