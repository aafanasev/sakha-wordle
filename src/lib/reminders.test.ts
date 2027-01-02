import {
  areRemindersOn,
  getReminderSupport,
  turnOffReminders,
  turnOnReminders,
} from './reminders'

const mockRegister = jest.fn()
const mockUnregister = jest.fn()
jest.mock('firebase/messaging', () => ({
  getMessaging: () => ({}),
  onRegistered: () => {},
  register: () => mockRegister(),
  unregister: () => mockUnregister(),
}))

const define = (target: object, name: string, value: unknown) =>
  Object.defineProperty(target, name, { configurable: true, value })

const allowPush = (permission: NotificationPermission, answer = permission) => {
  define(navigator, 'serviceWorker', { ready: Promise.resolve({}) })
  define(window, 'PushManager', {})
  const notification = {
    permission,
    requestPermission: async () => (notification.permission = answer),
  }
  define(window, 'Notification', notification)
}

beforeEach(() => {
  mockRegister.mockReset().mockResolvedValue(undefined)
  mockUnregister.mockReset().mockResolvedValue(undefined)
  define(window, 'matchMedia', () => ({ matches: false }))
})

afterEach(() => {
  localStorage.clear()
  Reflect.deleteProperty(navigator, 'serviceWorker')
  Reflect.deleteProperty(navigator, 'userAgent')
  Reflect.deleteProperty(window, 'PushManager')
  Reflect.deleteProperty(window, 'Notification')
})

test('tells where reminders can work', () => {
  expect(getReminderSupport()).toBe('unsupported')
  define(navigator, 'userAgent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)')
  expect(getReminderSupport()).toBe('needs_home_screen')
  allowPush('default')
  expect(getReminderSupport()).toBe('available')
  allowPush('denied')
  expect(getReminderSupport()).toBe('blocked')
})

test('turns on and off', async () => {
  allowPush('default', 'granted')
  expect(areRemindersOn()).toBe(false)
  expect(await turnOnReminders()).toBe(true)
  expect(areRemindersOn()).toBe(true)
  expect(await turnOffReminders()).toBe(false)
  expect(areRemindersOn()).toBe(false)
})

test('stays off when the player refuses or the registration fails', async () => {
  allowPush('default', 'denied')
  expect(await turnOnReminders()).toBe(false)
  expect(mockRegister).not.toHaveBeenCalled()

  allowPush('granted')
  mockRegister.mockRejectedValue(new Error('offline'))
  expect(await turnOnReminders()).toBe(false)
  expect(areRemindersOn()).toBe(false)
})

test('stays on when it could not be turned off', async () => {
  allowPush('granted')
  await turnOnReminders()
  mockUnregister.mockRejectedValue(new Error('offline'))
  expect(await turnOffReminders()).toBe(true)
  expect(areRemindersOn()).toBe(true)
})
