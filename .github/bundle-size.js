#!/usr/bin/env node
// Measures a production build and compares two measurements, for the
// bundle size report on pull requests (.github/workflows/bundle-size.yml).
//
//   node .github/bundle-size.js measure build > size.json
//   node .github/bundle-size.js compare base.json pr.json > report.md
//
// Files are matched across builds by their name without the content hash
// (static/js/main.f0a32192.js → static/js/main.js). Source maps and license
// files are left out: browsers don't download them.

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const MARKER = '<!-- bundle-size -->'

function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory()
      ? walk(full, base)
      : [path.relative(base, full).split(path.sep).join('/')]
  })
}

function unhash(file) {
  return file.replace(/\.[0-9a-f]{8}(?=\.(chunk\.)?(js|css)$)/, '')
}

function measure(dir) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(dir, 'asset-manifest.json'), 'utf8')
  )
  // What index.html loads before the game can start.
  const initial = new Set(['index.html', ...manifest.entrypoints])
  const files = {}
  for (const file of walk(dir).sort()) {
    if (/\.map$|\.LICENSE\.txt$|^asset-manifest\.json$/.test(file)) continue
    const data = fs.readFileSync(path.join(dir, file))
    const group = initial.has(file)
      ? 'initial'
      : /\.(js|css)$/.test(file)
      ? 'lazy'
      : 'other'
    files[unhash(file)] = {
      file,
      group,
      raw: data.length,
      // Servers don't compress images: they download as they are.
      gzip: /\.(png|ico|jpe?g|gif|webp|woff2?)$/.test(file)
        ? data.length
        : zlib.gzipSync(data, { level: 9 }).length,
    }
  }
  return files
}

const GROUPS = [
  ['initial', 'Loaded on opening', 'index.html with the main JS and CSS'],
  ['lazy', 'Loaded later', 'JS chunks fetched after the game starts'],
  ['other', 'Other files', 'icons, images, manifest and the like'],
]

function kb(bytes) {
  return `${(bytes / 1000).toFixed(2)} kB`
}

function delta(base, pr) {
  const d = pr - base
  if (d === 0) return '0'
  const sign = d > 0 ? '+' : '−'
  const abs = Math.abs(d)
  const size = abs < 1000 ? `${abs} B` : kb(abs)
  const ratio = (abs / base) * 100
  const pct = base ? ` (${sign}${ratio.toFixed(ratio < 1 ? 2 : 1)}%)` : ''
  return `${d > 0 ? '🔺 ' : '🔻 '}${sign}${size}${pct}`
}

function sum(files, group, key) {
  return Object.values(files)
    .filter((f) => !group || f.group === group)
    .reduce((total, f) => total + f[key], 0)
}

function compare(base, pr) {
  const names = [...new Set([...Object.keys(base), ...Object.keys(pr)])].sort()
  const lines = [MARKER, '## Bundle size', '']

  const initialChange =
    sum(pr, 'initial', 'gzip') - sum(base, 'initial', 'gzip')
  const totalChange = sum(pr, null, 'gzip') - sum(base, null, 'gzip')
  lines.push(
    totalChange === 0 && initialChange === 0
      ? 'No change in download size.'
      : `Download on opening: **${delta(
          sum(base, 'initial', 'gzip'),
          sum(pr, 'initial', 'gzip')
        )}**, all files: **${delta(
          sum(base, null, 'gzip'),
          sum(pr, null, 'gzip')
        )}**.`,
    ''
  )

  lines.push(
    '| | Base | PR | Change | PR (uncompressed) |',
    '|---|---:|---:|---:|---:|'
  )
  for (const [group, title, hint] of GROUPS) {
    const b = sum(base, group, 'gzip')
    const p = sum(pr, group, 'gzip')
    lines.push(
      `| ${title}<br><sub>${hint}</sub> | ${kb(b)} | ${kb(p)} | ${delta(
        b,
        p
      )} | ${kb(sum(pr, group, 'raw'))} |`
    )
  }
  lines.push(
    `| **Total** | **${kb(sum(base, null, 'gzip'))}** | **${kb(
      sum(pr, null, 'gzip')
    )}** | **${delta(sum(base, null, 'gzip'), sum(pr, null, 'gzip'))}** | ${kb(
      sum(pr, null, 'raw')
    )} |`,
    ''
  )

  const row = (name) => {
    const b = base[name]
    const p = pr[name]
    const status = !b ? ' (added)' : !p ? ' (removed)' : ''
    return `| \`${name}\`${status} | ${b ? kb(b.gzip) : '–'} | ${
      p ? kb(p.gzip) : '–'
    } | ${delta(b ? b.gzip : 0, p ? p.gzip : 0)} | ${p ? kb(p.raw) : '–'} |`
  }
  const header = [
    '| File | Base | PR | Change | PR (uncompressed) |',
    '|---|---:|---:|---:|---:|',
  ]
  const changed = names.filter(
    (n) =>
      !base[n] ||
      !pr[n] ||
      base[n].gzip !== pr[n].gzip ||
      base[n].raw !== pr[n].raw
  )
  if (changed.length) {
    lines.push('### Changed files', '', ...header, ...changed.map(row), '')
  }
  lines.push(
    '<details><summary>All files</summary>',
    '',
    ...header,
    ...names.map(row),
    '',
    '</details>',
    '',
    '<sub>Production builds of the base branch and of this PR merged into it. ' +
      'Sizes are gzipped, as the site serves them; images count as they are. ' +
      'Chunks are matched by name without the content hash; a chunk whose ' +
      'number changes shows as removed and added.</sub>'
  )
  return lines.join('\n') + '\n'
}

const [command, ...args] = process.argv.slice(2)
if (command === 'measure' && args.length === 1) {
  process.stdout.write(JSON.stringify(measure(args[0]), null, 2) + '\n')
} else if (command === 'compare' && args.length === 2) {
  const [base, pr] = args.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')))
  process.stdout.write(compare(base, pr))
} else {
  console.error(
    'Usage: bundle-size.js measure <build dir>\n' +
      '       bundle-size.js compare <base.json> <pr.json>'
  )
  process.exit(1)
}
