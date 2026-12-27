import { log } from './analytics'
import { getGuessStatuses } from './statuses'
import { Game } from './words'
import { TELEGRAM_URL } from '../constants/settings'
import { GAME_TITLE } from '../constants/strings'

export const postStatusToX = (game: Game, guesses: string[], lost: boolean) => {
  // Event name kept as 'tweet' so existing Firebase reports stay one continuous series.
  log('tweet')
  window.open(
    'https://x.com/intent/post?text=' +
      encodeURIComponent(getText(game, guesses, lost)),
    '_blank'
  )
}

// Telegram links can't fill in a comment, so the result is copied for the
// player to paste under the day's post.
export const shareToTelegram = (
  game: Game,
  guesses: string[],
  lost: boolean
) => {
  log('telegram')
  navigator.clipboard.writeText(
    getText(game, guesses, lost, '/?utm_source=telegram')
  )
  window.open(TELEGRAM_URL, '_blank')
}

export const vkStatus = (game: Game, guesses: string[], lost: boolean) => {
  log('vk')
  window.open(
    'https://vk.com/share.php' +
      '?url=' +
      encodeURIComponent(window.location.origin) +
      '&title=' +
      encodeURIComponent(
        `${getHeading(game)} ${getStats(guesses, lost)} #буордулу`
      ),
    '_blank'
  )
}

export const canShareNatively = () =>
  typeof navigator !== 'undefined' && typeof navigator.share === 'function'

export const shareStatus = (game: Game, guesses: string[], lost: boolean) => {
  log('share')
  // Rejects when the person closes the share sheet: nothing to do then.
  navigator.share({ text: getText(game, guesses, lost) }).catch(() => {})
}

export const copyStatus = (game: Game, guesses: string[], lost: boolean) => {
  log('copy')
  navigator.clipboard.writeText(getText(game, guesses, lost))
}

// The modes number their puzzles separately, so a 6-letter result names
// its mode. The link stays the site itself, which opens the 5-letter mode.
const getHeading = (game: Game) =>
  `${GAME_TITLE}${game.mode === 6 ? ' (6)' : ''} #${game.solutionIndex}`

const getStats = (guesses: string[], lost: boolean) => {
  return `${lost ? 'X' : guesses.length}/6`
}

const getText = (game: Game, guesses: string[], lost: boolean, path = '') => {
  return (
    `${getHeading(game)} ${getStats(guesses, lost)}\n\n` +
    generateEmojiGrid(guesses, game.solution) +
    `\n\n#буордулу\n\n${window.location.origin}${path}`
  )
}

export const generateEmojiGrid = (guesses: string[], solution: string) => {
  return guesses
    .map((guess) => {
      const status = getGuessStatuses(guess, solution)
      return guess
        .split('')
        .map((_, i) => {
          switch (status[i]) {
            case 'correct':
              return '🟩'
            case 'present':
              return '🟨'
            default:
              return '⬜'
          }
        })
        .join('')
    })
    .join('\n')
}
