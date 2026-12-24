// Posts the day's date and a link to the game to its Telegram channel at
// 08:00 Yakutsk time.
//
//   TELEGRAM_BOT_TOKEN=... TELEGRAM_CHANNEL=@name node scripts/telegram.js
//
// With TELEGRAM_PAGE=/path/index.html it also writes a page that sends players
// to the day's post, and posts nothing if that page already has today's post.
//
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

const getPost = (now) =>
  `Буордулу ${yakutskDate(now)}\nhttps://${host}/?utm_source=telegram`

// Opens the post on its own day in Yakutsk, and the channel on any other.
const getPage = (channelUrl, messageId, date) => `<!doctype html>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>Буордулу</title>
<script>
  const today = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Yakutsk',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date())
  location.replace('${channelUrl}' + (today === '${date}' ? '/${messageId}' : ''))
</script>
`

const main = async () => {
  const now = new Date()
  const text = getPost(now)
  if (process.argv.includes('--dry-run')) {
    console.log(text)
    return
  }
  const {
    TELEGRAM_BOT_TOKEN: token,
    TELEGRAM_CHANNEL: channel,
    TELEGRAM_PAGE: page,
  } = process.env
  if (!token || !channel) {
    throw new Error('TELEGRAM_BOT_TOKEN and TELEGRAM_CHANNEL must be set')
  }
  const date = yakutskDate(now)
  if (page) {
    // Appending fails here, before posting, if the page can't be written.
    fs.appendFileSync(page, '')
    if (fs.readFileSync(page, 'utf8').includes(`'${date}'`)) {
      console.log(`Already posted on ${date}`)
      return
    }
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
  if (page) {
    const { message_id: messageId, chat } = result.result
    fs.writeFileSync(
      page,
      getPage(`https://t.me/${chat.username}`, messageId, date)
    )
  }
  console.log(text)
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
