// Posts the day's puzzles to the game's Telegram channel, with a link to
// each mode. Run by .github/workflows/telegram.yml at 08:00 Yakutsk time.
//
//   TELEGRAM_BOT_TOKEN=... TELEGRAM_CHANNEL=@name node scripts/telegram.js
//   node scripts/telegram.js --dry-run   # prints the post instead
const fs = require('fs')
const path = require('path')

const host = fs
  .readFileSync(path.resolve(__dirname, '..', 'docs', 'CNAME'), 'utf8')
  .trim()

// Each mode's first day and the number it is shown with, as the first era of
// SCHEDULE_5 / SCHEDULE_6 and firstNumber in src/lib/words.ts. A first era
// never changes, so neither do these.
const MODES = [
  { mode: 5, from: '2022-01-01', firstNumber: 0, heading: 'Буордулу' },
  { mode: 6, from: '2026-12-12', firstNumber: 1, heading: 'Буордулу (6)' },
]

const MS_IN_DAY = 86400000

// Today's date in Yakutsk, where most players are, as a UTC day count.
const yakutskDay = (now) => {
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yakutsk',
  }).format(now)
  return Date.parse(`${date}T00:00:00Z`) / MS_IN_DAY
}

const getPost = (now = new Date()) =>
  MODES.map(({ mode, from, firstNumber, heading }) => {
    const number =
      yakutskDay(now) -
      Date.parse(`${from}T00:00:00Z`) / MS_IN_DAY +
      firstNumber
    return `${heading} №${number}\nhttps://${host}/?utm_source=telegram#${mode}`
  }).join('\n\n')

const main = async () => {
  const text = getPost()
  if (process.argv.includes('--dry-run')) {
    console.log(text)
    return
  }
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHANNEL: channel } = process.env
  if (!token || !channel) {
    throw new Error('TELEGRAM_BOT_TOKEN and TELEGRAM_CHANNEL must be set')
  }
  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: channel, text }),
    }
  )
  const result = await response.json()
  if (!result.ok) {
    throw new Error(`Telegram refused the post: ${result.description}`)
  }
  console.log(text)
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
