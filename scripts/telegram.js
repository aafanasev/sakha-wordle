// Posts the day's date and a link to the game to its Telegram channel. Run
// by .github/workflows/telegram.yml at 08:00 Yakutsk time.
//
//   TELEGRAM_BOT_TOKEN=... TELEGRAM_CHANNEL=@name node scripts/telegram.js
//   node scripts/telegram.js --dry-run   # prints the post instead
const fs = require('fs')
const path = require('path')

const host = fs
  .readFileSync(path.resolve(__dirname, '..', 'docs', 'CNAME'), 'utf8')
  .trim()

// Today's date in Yakutsk, where most players are, as DD.MM.YYYY.
const yakutskDate = (now) =>
  new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Yakutsk',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(now)

const getPost = (now = new Date()) =>
  `Буордулу ${yakutskDate(now)}\nhttps://${host}/?utm_source=telegram`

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
