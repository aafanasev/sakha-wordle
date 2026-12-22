import {
  InformationCircleIcon,
  ChartBarIcon,
  CogIcon,
} from '@heroicons/react/outline'
import { useState, useEffect, useRef } from 'react'
import { ModeSwitch } from './components/mode/ModeSwitch'
import { Alert } from './components/alerts/Alert'
import { Grid } from './components/grid/Grid'
import { Keyboard } from './components/keyboard/Keyboard'
import { InfoModal } from './components/modals/InfoModal'
import { StatsModal } from './components/modals/StatsModal'
import { SettingsModal } from './components/modals/SettingsModal'
import {
  GAME_TITLE,
  GAME_DESC,
  WIN_MESSAGES,
  GAME_COPIED_MESSAGE,
  NOT_ENOUGH_LETTERS_MESSAGE,
  WORD_NOT_FOUND_MESSAGE,
  CORRECT_WORD_MESSAGE,
} from './constants/strings'
import {
  MAX_CHALLENGES,
  ALERT_TIME_MS,
  REVEAL_TIME_MS,
} from './constants/settings'
import { log } from './lib/analytics'
import { getGame, Mode } from './lib/words'
import { noteBoard, noteInput } from './lib/serviceWorker'
import { loadDefinitions } from './lib/definitions'
import { addStatsForCompletedGame, loadStats } from './lib/stats'
import {
  loadGameStateFromLocalStorage,
  saveGameStateToLocalStorage,
} from './lib/localStorage'
import { useWakeLock } from './hooks/useWakeLock'

type Props = {
  mode: Mode
  onModeChange: (mode: Mode) => void
  isDarkMode: boolean
  handleDarkMode: (isDark: boolean) => void
  keyboardLayout: string
  handleKeyboardLayout: (keyboardLayout: string) => void
  isVibrationOn: boolean
  handleVibration: (isOn: boolean) => void
}

// The board of one mode: its word of the day, saved game and statistics.
// App renders it keyed by mode, so switching modes starts it afresh.
export const Game = ({
  mode,
  onModeChange,
  isDarkMode,
  handleDarkMode,
  keyboardLayout,
  handleKeyboardLayout,
  isVibrationOn,
  handleVibration,
}: Props) => {
  // Resolved once, when the board opens.
  const [game] = useState(() => getGame(mode))
  const { solution, wordLength } = game

  // The saved game of today's word, read once when the board opens.
  const [savedGuesses] = useState<string[]>(() => {
    const loaded = loadGameStateFromLocalStorage(mode)
    // A state saved on another day can have the same word, now that the
    // list has wrapped around; states saved before `day` was added have none.
    const isToday =
      loaded?.day === undefined || loaded.day === game.solutionIndex
    return loaded?.solution === solution && isToday ? loaded.guesses : []
  })
  // A game won before the board opened (a reload, or a switch of mode)
  // opens its statistics at once: the win message is for the winning guess.
  const wasWonOnOpen = savedGuesses.includes(solution)

  const [currentGuess, setCurrentGuess] = useState('')
  // Words already reported as rejected in this game, so repeating one isn't counted twice.
  const rejectedWords = useRef(new Set<string>())
  const [isGameWon, setIsGameWon] = useState(wasWonOnOpen)
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false)
  const [isNotEnoughLetters, setIsNotEnoughLetters] = useState(false)
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(wasWonOnOpen)
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)
  const [isWordNotFoundAlertOpen, setIsWordNotFoundAlertOpen] = useState(false)
  const [isGameLost, setIsGameLost] = useState(
    savedGuesses.length === MAX_CHALLENGES && !wasWonOnOpen
  )
  const [successAlert, setSuccessAlert] = useState('')
  const [isRevealing, setIsRevealing] = useState(false)
  const [guesses, setGuesses] = useState(savedGuesses)

  const [stats, setStats] = useState(() => loadStats(mode))

  useWakeLock(!isGameWon && !isGameLost)

  // The definition is only shown on the result screen. Effects run after the
  // board is on screen, so loading starts then, well before that screen opens.
  useEffect(() => {
    loadDefinitions(mode)
  }, [mode])

  useEffect(() => {
    saveGameStateToLocalStorage(
      { guesses, solution, day: game.solutionIndex },
      mode
    )
  }, [guesses, solution, mode, game])

  // The service worker reloads into a new version only while this board's
  // puzzle hasn't started.
  useEffect(() => noteBoard(mode, game.solutionIndex), [mode, game])

  useEffect(() => {
    // Cleared on unmount, so a switch of mode does not open the other
    // mode's modal.
    const timers: ReturnType<typeof setTimeout>[] = []
    if (isGameWon && !wasWonOnOpen) {
      timers.push(
        setTimeout(() => {
          setSuccessAlert(
            WIN_MESSAGES[Math.floor(Math.random() * WIN_MESSAGES.length)]
          )

          timers.push(
            setTimeout(() => {
              setSuccessAlert('')
              setIsStatsModalOpen(true)
            }, ALERT_TIME_MS)
          )
        }, REVEAL_TIME_MS * wordLength)
      )
    }
    if (isGameLost) {
      timers.push(
        setTimeout(() => {
          setIsStatsModalOpen(true)
        }, ALERT_TIME_MS)
      )
    }
    return () => timers.forEach(clearTimeout)
  }, [isGameWon, isGameLost, wasWonOnOpen, wordLength])

  const onChar = (value: string) => {
    if (
      currentGuess.length < wordLength &&
      guesses.length < MAX_CHALLENGES &&
      !isGameWon
    ) {
      noteInput()
      setCurrentGuess(`${currentGuess}${value}`)
    }
  }

  const onDelete = () => {
    setCurrentGuess(currentGuess.slice(0, -1))
  }

  const onEnter = () => {
    if (isGameWon || isGameLost) {
      return
    }
    if (!(currentGuess.length === wordLength)) {
      setIsNotEnoughLetters(true)
      return setTimeout(() => {
        setIsNotEnoughLetters(false)
      }, ALERT_TIME_MS)
    }

    if (!game.isWordInWordList(currentGuess)) {
      const word = currentGuess.toLowerCase()
      if (!rejectedWords.current.has(word)) {
        rejectedWords.current.add(word)
        log('guess_rejected', { word, mode })
      }
      setIsWordNotFoundAlertOpen(true)
      return setTimeout(() => {
        setIsWordNotFoundAlertOpen(false)
      }, ALERT_TIME_MS)
    }

    setIsRevealing(true)
    // turn this back off after all
    // chars have been revealed
    setTimeout(() => {
      setIsRevealing(false)
    }, REVEAL_TIME_MS * wordLength)

    const winningWord = game.isWinningWord(currentGuess)

    if (
      currentGuess.length === wordLength &&
      guesses.length < MAX_CHALLENGES &&
      !isGameWon
    ) {
      setGuesses([...guesses, currentGuess])
      setCurrentGuess('')
      const gameParams = {
        mode,
        word: solution.toLowerCase(),
        puzzle: game.solutionIndex,
        first_guess: [...guesses, currentGuess][0].toLowerCase(),
      }

      if (winningWord) {
        log('game_won', { ...gameParams, guesses: guesses.length + 1 })
        setStats(addStatsForCompletedGame(stats, guesses.length, mode))
        return setIsGameWon(true)
      }

      if (guesses.length === MAX_CHALLENGES - 1) {
        log('game_lost', gameParams)
        setStats(addStatsForCompletedGame(stats, guesses.length + 1, mode))
        setIsGameLost(true)
      }
    }
  }

  return (
    <div className="flex flex-col min-h-full safe-area-inset max-w-7xl mx-auto sm:px-6 lg:px-8 md:flex-none">
      <div className="flex flex-row w-80 mx-auto items-center md:mb-8 mt-4">
        <h1
          className="text-xl ml-2.5 grow font-bold dark:text-white"
          title={GAME_DESC}
        >
          {GAME_TITLE}
        </h1>
        <ModeSwitch
          mode={mode}
          onChange={onModeChange}
          disabled={isRevealing}
        />
        <InformationCircleIcon
          className="h-6 w-6 mr-2 cursor-pointer dark:stroke-white"
          onClick={() => {
            log('open_info_modal')
            setIsInfoModalOpen(true)
          }}
        />
        <ChartBarIcon
          className="h-6 w-6 mr-2 cursor-pointer dark:stroke-white"
          onClick={() => {
            log('open_stats_modal')
            setIsStatsModalOpen(true)
          }}
        />
        <CogIcon
          className="h-6 w-6 mr-3 cursor-pointer dark:stroke-white"
          onClick={() => {
            log('open_settings_modal')
            setIsSettingsModalOpen(true)
          }}
        />
      </div>
      <Grid
        guesses={guesses}
        currentGuess={currentGuess}
        solution={solution}
        isRevealing={isRevealing}
        // The winning row jumps once its tiles have turned over.
        isWinning={isGameWon && !wasWonOnOpen && !isRevealing}
      />
      <Keyboard
        onChar={onChar}
        onDelete={onDelete}
        onEnter={onEnter}
        guesses={guesses}
        solution={solution}
        isRevealing={isRevealing}
        keyboardLayout={keyboardLayout}
        isVibrationOn={isVibrationOn}
      />
      <InfoModal
        isOpen={isInfoModalOpen}
        handleClose={() => setIsInfoModalOpen(false)}
      />
      <SettingsModal
        isOpen={isSettingsModalOpen}
        isDark={isDarkMode}
        keyboardLayout={keyboardLayout}
        isVibrationOn={isVibrationOn}
        handleDarkMode={handleDarkMode}
        handleKeyboardLayout={handleKeyboardLayout}
        handleVibration={handleVibration}
        handleClose={() => setIsSettingsModalOpen(false)}
      />
      <StatsModal
        game={game}
        isOpen={isStatsModalOpen}
        handleClose={() => setIsStatsModalOpen(false)}
        guesses={guesses}
        gameStats={stats}
        isGameLost={isGameLost}
        isGameWon={isGameWon}
        handleCopy={() => {
          setSuccessAlert(GAME_COPIED_MESSAGE)
          return setTimeout(() => setSuccessAlert(''), ALERT_TIME_MS)
        }}
      />

      <Alert message={NOT_ENOUGH_LETTERS_MESSAGE} isOpen={isNotEnoughLetters} />
      <Alert
        message={WORD_NOT_FOUND_MESSAGE}
        isOpen={isWordNotFoundAlertOpen}
      />
      <Alert message={CORRECT_WORD_MESSAGE(solution)} isOpen={isGameLost} />
      <Alert
        message={successAlert}
        isOpen={successAlert !== ''}
        variant="success"
        topMost={true}
      />
    </div>
  )
}
