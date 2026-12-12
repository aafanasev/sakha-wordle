import { log } from './analytics'
import { getGuessStatuses } from './statuses'
import { Game } from './words'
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

export const vkStatus = (game: Game, guesses: string[], lost: boolean) => {
  log('vk')
  window.open(
    'https://vk.com/share.php' +
      '?url=' +
      encodeURIComponent(window.location.origin) +
      '&title=' +
      encodeURIComponent(
        `${GAME_TITLE} #${game.solutionIndex} ${getStats(
          guesses,
          lost
        )} #буордулу`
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

const getStats = (guesses: string[], lost: boolean) => {
  return `${lost ? 'X' : guesses.length}/6`
}

const getText = (game: Game, guesses: string[], lost: boolean) => {
  return (
    `${GAME_TITLE} #${game.solutionIndex} ${getStats(guesses, lost)}\n\n` +
    generateEmojiGrid(guesses, game.solution) +
    `\n\n#буордулу\n\n${window.location.origin}`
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
