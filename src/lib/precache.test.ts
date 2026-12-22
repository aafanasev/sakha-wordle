import { rejectEmptyResponses } from './precache'

const response = (status: number, body: string) => {
  const bytes = new Uint8Array(Buffer.from(body))
  const make = () => ({
    status,
    clone: () => make(),
    arrayBuffer: () => Promise.resolve(bytes.buffer),
  })
  return make() as unknown as Response
}

const check = (r: Response) =>
  rejectEmptyResponses.cacheWillUpdate({ response: r })

test('caches a file with content', async () => {
  const r = response(200, '<!doctype html>')
  expect(await check(r)).toBe(r)
})

test('refuses an empty file served with 200', async () => {
  expect(await check(response(200, ''))).toBeNull()
})

test('refuses an error status', async () => {
  expect(await check(response(404, 'Not found'))).toBeNull()
  expect(await check(response(500, 'Error'))).toBeNull()
})
