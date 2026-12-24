// A Workbox precache plugin that refuses empty files. GitHub Pages once served
// empty files with HTTP 200 after a deployment, index.html among them. Cached,
// such a file would keep the game blank on every later visit, even once the
// site was fixed, as the worker's file list and revisions would be unchanged.
// Refusing it fails the new worker's installation, so the previous version
// keeps serving and the browser tries again on a later visit.
//
// It replaces Workbox's default check, which refuses error statuses, so it
// refuses those too.
type CachedResponse = Pick<Response, 'status' | 'clone'>

export const rejectEmptyResponses = {
  cacheWillUpdate: async <T extends CachedResponse>({
    response,
  }: {
    response: T
  }): Promise<T | null> => {
    if (!response || response.status >= 400) {
      return null
    }
    const body = await response.clone().arrayBuffer()
    return body.byteLength > 0 ? response : null
  },
}
