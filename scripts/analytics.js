// Reads Google Analytics through its official API. The token in GOOGLE_TOKEN comes from
// GitHub's sign-in to Google in the workflows that run this.
//
//   node scripts/analytics.js words       last week's rejected words, to words/words.md
//   node scripts/analytics.js load-time   how long the game took to open, by week
//
// The repository's logs are public, so `words` prints only counts.
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const PROPERTY = '302943126'
const root = path.resolve(__dirname, '..')

// Fewer players than this is mostly typos.
const MIN_PLAYERS = 3
// Of each kind: in the dictionary, and not in it.
const MAX_WORDS = 40
const SKIPPED_FILE = '.claude/skills/weekly-words/skipped.txt'

const report = async (event, dimensions, metric, startDate) => {
  const response = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY}:runReport`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GOOGLE_TOKEN}` },
      body: JSON.stringify({
        dateRanges: [{ startDate, endDate: 'yesterday' }],
        dimensions: dimensions.map((name) => ({ name })),
        metrics: [{ name: metric }],
        dimensionFilter: {
          filter: { fieldName: 'eventName', stringFilter: { value: event } },
        },
        limit: 100000,
      }),
    }
  )
  const body = await response.json()
  if (!response.ok) {
    throw new Error(body.error.message)
  }
  return (body.rows || []).map((row) => [
    ...row.dimensionValues.map(({ value }) => value),
    Number(row.metricValues[0].value),
  ])
}

const knownWords = () => {
  const lists = ['wordlist5', 'wordlist6', 'validGuesses5', 'validGuesses6']
  const words = lists.flatMap((name) => {
    const code = fs.readFileSync(
      path.join(root, `src/constants/${name}.ts`),
      'utf8'
    )
    return [...code.matchAll(/^\s*'(.+?)',/gm)].map((match) => match[1])
  })
  const skipped = fs.readFileSync(path.join(root, SKIPPED_FILE), 'utf8')
  return new Set([...words, ...skipped.split('\n')])
}

// Every 5- and 6-letter headword of the Sakha explanatory dictionary, with its part of
// speech and definition. The files were removed from the repository in 9cd27f4.
const readDictionary = () =>
  Object.assign(
    {},
    ...['5LetterWords', '6LetterWords'].map((name) => {
      const code = execFileSync('git', ['show', `9cd27f4^:data/${name}.ts`], {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 10 * 1024 * 1024,
      })
      return new Function(`return ${code.slice(code.indexOf('= {') + 2)}`)()
    })
  )

const words = async () => {
  const known = knownWords()
  const rows = await report(
    'guess_rejected',
    ['customEvent:word'],
    'totalUsers',
    '7daysAgo'
  )
  const tried = rows
    .filter(([word, players]) => players >= MIN_PLAYERS && !known.has(word))
    .filter(([word]) => /^[а-яёҕҥөһү]{5,6}$/.test(word))
    .sort((a, b) => b[1] - a[1])
  const found = []
  const missing = []
  const dictionary = readDictionary()
  for (const [word, players] of tried) {
    const heading = `## ${word} (${players} players)`
    const entry = dictionary[word]
    if (entry) {
      found.push(`${heading}\n${entry.attribution} ${entry.definition}`)
    } else {
      missing.push(heading)
    }
  }
  console.log(`Different rejected words: ${rows.length}`)
  console.log(
    `New ones tried by ${MIN_PLAYERS} or more players: ${tried.length}`
  )
  console.log(`In the dictionary: ${found.length}`)
  fs.mkdirSync(path.join(root, 'words'), { recursive: true })
  fs.writeFileSync(
    path.join(root, 'words/words.md'),
    [
      '# In the dictionary',
      ...found.slice(0, MAX_WORDS),
      '# Not in the dictionary',
      ...missing.slice(0, MAX_WORDS),
    ].join('\n\n')
  )
}

// The number of seconds that `share` of the opens took at most.
const percentile = (counts, share) => {
  const sorted = [...counts].sort((a, b) => a[0] - b[0])
  const total = sorted.reduce((sum, [, count]) => sum + count, 0)
  let seen = 0
  return sorted.find(([, count]) => (seen += count) >= total * share)[0]
}

const loadTime = async () => {
  const rows = await report(
    'app_start',
    ['isoYearIsoWeek', 'customEvent:main_js', 'customEvent:seconds'],
    'eventCount',
    '28daysAgo'
  )
  const groups = {}
  for (const [week, source, seconds, count] of rows) {
    for (const key of [`${week} all`, `${week} ${source}`]) {
      groups[key] = [...(groups[key] || []), [Number(seconds), count]]
    }
  }
  console.log('Week, how main.js was fetched: opens, median, 75th percentile')
  for (const key of Object.keys(groups).sort()) {
    const opens = groups[key].reduce((sum, [, count]) => sum + count, 0)
    const [median, p75] = [0.5, 0.75].map((share) =>
      percentile(groups[key], share)
    )
    console.log(`${key}: ${opens}, ${median} s, ${p75} s`)
  }
}

const commands = { words, 'load-time': loadTime }
commands[process.argv[2]]().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
