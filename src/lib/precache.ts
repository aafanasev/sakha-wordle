// A Workbox precache plugin that refuses files a new version mustn't cache.
// Refusing one fails the new worker's installation, so the previous version
// keeps serving and the browser tries again on a later visit.
//
// - Empty files: GitHub Pages once served empty files with HTTP 200 after a
//   deployment, index.html among them. Cached, such a file would keep the game
//   blank on every later visit, even once the site was fixed, as the worker's
//   file list and revisions would be unchanged.
// - An index.html from another release: while the CDN catches up after a
//   deployment, it can serve the previous release's page next to the new
//   bundles. That page loads the previous bundles, which the new version
//   doesn't cache, so it would be blank offline.
// - Error statuses, which Workbox's default check refuses: this plugin
//   replaces that check.
type CachedResponse = Pick<Response, 'status' | 'clone'>
type ManifestEntry = string | { url: string }

// The bundles index.html loads on opening: main.js and main.css.
const ENTRY_BUNDLE = /\/static\/(js|css)\/main\.[0-9a-f]+\.(js|css)$/

export const createPrecacheCheck = (manifest: ManifestEntry[]) => {
  const entryBundles = manifest
    .map((entry) => (typeof entry === 'string' ? entry : entry.url))
    .filter((url) => ENTRY_BUNDLE.test(url))

  return {
    cacheWillUpdate: async <T extends CachedResponse>({
      request,
      response,
    }: {
      request: Pick<Request, 'url'>
      response: T
    }): Promise<T | null> => {
      if (!response || response.status >= 400) {
        return null
      }
      const body = await response.clone().text()
      if (body.length === 0) {
        return null
      }
      const isPage = new URL(request.url).pathname.endsWith('/index.html')
      return isPage && !entryBundles.every((url) => body.includes(url))
        ? null
        : response
    },
  }
}
