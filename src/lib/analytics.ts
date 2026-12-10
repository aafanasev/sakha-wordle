import { getAnalytics, isSupported, logEvent } from 'firebase/analytics'
import { firebaseApp } from './firebase'

const firebaseAnalytics = isSupported().then((yes) =>
  yes ? getAnalytics(firebaseApp) : null
)

export const log = (
  eventName: string,
  eventParams?: {
    [key: string]: any
  }
) => {
  firebaseAnalytics.then((analytics) => {
    if (analytics != null) {
      logEvent(analytics, eventName, eventParams)
    }
  })
}
