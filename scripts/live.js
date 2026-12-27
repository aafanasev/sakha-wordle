// Checks that the live site serves every file of docs/ as committed.
// Once, a Pages deployment reported success but served some files empty,
// index.html among them, and the site loaded as a blank page.
//
// The CDN keeps files for up to 10 minutes, so right after a deployment
// the old ones may still be served: files that differ are fetched again,
// for up to `--wait` minutes (default 0).
//
//   node scripts/live.js [--wait 15]
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..', 'docs')
const host = fs.readFileSync(path.join(root, 'CNAME'), 'utf8').trim()
const base = `https://${host}`

const waitArg = process.argv.indexOf('--wait')
const waitMinutes = waitArg === -1 ? 0 : Number(process.argv[waitArg + 1])
const deadline = Date.now() + waitMinutes * 60 * 1000
const RETRY_SECONDS = 30

// CNAME tells Pages the domain; it isn't part of the site.
const SKIPPED = new Set(['CNAME'])

const listFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    return entry.isDirectory() ? listFiles(file) : [file]
  })

const sha256 = (bytes) => crypto.createHash('sha256').update(bytes).digest()

const files = listFiles(root)
  .map((file) => path.relative(root, file).split(path.sep).join('/'))
  .filter((file) => !SKIPPED.has(file))
  .sort()

const check = async (file) => {
  const expected = fs.readFileSync(path.join(root, file))
  try {
    const response = await fetch(`${base}/${file}`, { cache: 'no-store' })
    const actual = Buffer.from(await response.arrayBuffer())
    if (response.status !== 200) {
      return `HTTP ${response.status}`
    }
    if (actual.length === 0) {
      return `empty (expected ${expected.length} bytes)`
    }
    if (!sha256(actual).equals(sha256(expected))) {
      return `${actual.length} bytes differ from the ${expected.length} committed`
    }
    return null
  } catch (error) {
    return `request failed: ${error.cause?.message ?? error.message}`
  }
}

const main = async () => {
  console.log(`Checking ${files.length} files on ${base}`)
  let pending = files
  let problems = new Map()
  for (;;) {
    const results = await Promise.all(pending.map(check))
    problems = new Map(
      pending
        .map((file, i) => [file, results[i]])
        .filter(([, problem]) => problem)
    )
    pending = [...problems.keys()]
    if (pending.length === 0 || Date.now() + RETRY_SECONDS * 1000 > deadline) {
      break
    }
    console.log(
      `${pending.length} not served as committed yet; retrying in ${RETRY_SECONDS} s`
    )
    await new Promise((resolve) => setTimeout(resolve, RETRY_SECONDS * 1000))
  }
  if (problems.size === 0) {
    console.log(`All ${files.length} files are served as committed.`)
    return
  }
  for (const [file, problem] of problems) {
    console.error(`/${file}: ${problem}`)
  }
  console.error(
    `${problems.size} of ${files.length} files aren't served as committed. ` +
      'Re-run the pages-build-deployment workflow to publish them again.'
  )
  process.exit(1)
}

main()
