import { log } from './analytics'

// The daily reminder: a push notification that a Firebase campaign sends to
// every player who turned it on in Settings, and src/service-worker.ts shows.

const storageKey = 'reminders'

// On iPhone and iPad, notifications exist only in a game opened from the Home
// Screen. An iPad calls itself a Mac, but has a touch screen.
const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

const isOnHomeScreen = () =>
  window.matchMedia('(display-mode: standalone)').matches

export type ReminderSupport =
  | 'available'
  | 'blocked'
  | 'needs_home_screen'
  | 'unsupported'

export const getReminderSupport = (): ReminderSupport => {
  if (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  ) {
    return Notification.permission === 'denied' ? 'blocked' : 'available'
  }
  return isIos() && !isOnHomeScreen() ? 'needs_home_screen' : 'unsupported'
}

export const areRemindersOn = () =>
  localStorage.getItem(storageKey) === 'on' &&
  getReminderSupport() === 'available' &&
  Notification.permission === 'granted'

const loadMessaging = async () => {
  const [messaging, { firebaseApp, vapidKey }] = await Promise.all([
    import('firebase/messaging'),
    import('./firebase'),
  ])
  return {
    ...messaging,
    vapidKey,
    instance: messaging.getMessaging(firebaseApp),
  }
}

const register = async () => {
  const { instance, vapidKey, onRegistered, register } = await loadMessaging()
  // The SDK refuses to register without a listener.
  onRegistered(instance, () => {})
  await register(instance, {
    vapidKey,
    serviceWorkerRegistration: await navigator.serviceWorker.ready,
  })
}

// Both return whether reminders are on afterwards.
export const turnOnReminders = async () => {
  // Asked before anything loads: Safari shows the question only right after
  // the tap.
  if ((await Notification.requestPermission()) !== 'granted') {
    return false
  }
  try {
    await register()
  } catch {
    return false
  }
  localStorage.setItem(storageKey, 'on')
  log('reminders_on')
  return true
}

export const turnOffReminders = async () => {
  try {
    const { instance, unregister } = await loadMessaging()
    await unregister(instance)
  } catch {
    return true
  }
  localStorage.setItem(storageKey, 'off')
  log('reminders_off')
  return false
}

// Firebase drops players it hasn't heard from in months, so each visit renews
// the registration; the SDK sends a request at most once a week.
export const renewReminders = () => {
  if (!areRemindersOn()) {
    return
  }
  const renew = () => register().catch(() => {})
  if (document.readyState === 'complete') {
    renew()
  } else {
    window.addEventListener('load', renew, { once: true })
  }
}
