import { createPrecacheCheck } from './precache'

const response = (status: number, body: string) => {
  const make = () => ({
    status,
    clone: () => make(),
    text: () => Promise.resolve(body),
  })
  return make() as unknown as Response
}

// Release B's file list, as Workbox gets it.
const check = createPrecacheCheck([
  { url: '/index.html' },
  '/static/js/main.bbbb2222.js',
  '/static/css/main.bbbb3333.css',
  '/static/js/definitions5.bbbb4444.chunk.js',
])

const page = (script: string, style: string) =>
  `<!doctype html><script defer src="${script}"></script><link href="${style}" rel="stylesheet">`

const cache = (path: string, r: Response) =>
  check.cacheWillUpdate({
    request: { url: `https://wordle.afanasev.net${path}?__WB_REVISION__=1` },
    response: r,
  })

test('caches a file with content', async () => {
  const r = response(200, 'export default {}')
  expect(await cache('/static/js/main.bbbb2222.js', r)).toBe(r)
})

test('refuses an empty file served with 200', async () => {
  expect(await cache('/index.html', response(200, ''))).toBeNull()
  expect(
    await cache('/static/js/main.bbbb2222.js', response(200, ''))
  ).toBeNull()
})

test('refuses an error status', async () => {
  expect(await cache('/logo192.png', response(404, 'Not found'))).toBeNull()
  expect(await cache('/logo192.png', response(500, 'Error'))).toBeNull()
})

test("caches the page that loads the release's own bundles", async () => {
  const r = response(
    200,
    page('/static/js/main.bbbb2222.js', '/static/css/main.bbbb3333.css')
  )
  expect(await cache('/index.html', r)).toBe(r)
})

test("refuses the previous release's page while the CDN catches up", async () => {
  const r = response(
    200,
    page('/static/js/main.aaaa1111.js', '/static/css/main.aaaa0000.css')
  )
  expect(await cache('/index.html', r)).toBeNull()
})

test('checks only index.html for the bundles', async () => {
  const r = response(200, '<html>yandex-verification</html>')
  expect(await cache('/yandex_72bf5f134a12a3d1.html', r)).toBe(r)
})
