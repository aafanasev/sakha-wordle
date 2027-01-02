export const GAME_TITLE = 'Буордулу'
export const GAME_DESC = 'Игра Wordle на якутском языке'

export const WIN_MESSAGES = [
  'Эҕэрдэ!',
  'Маладьыас!',
  'Сүрдээх!',
  'Уһулуччу!',
  'Бэрт үчүгэй!',
  'Кыайдыҥ!',
  'Дьэ бэрт!',
  'Сөрү сөп!',
]
export const GAME_COPIED_MESSAGE = 'Оонньуу копияланна'
export const NOT_ENOUGH_LETTERS_MESSAGE = 'Буукуба тиийбэт'
export const WORD_NOT_FOUND_MESSAGE = 'Тыл суох испиэһэккэ'
export const CORRECT_WORD_MESSAGE = (solution: string) =>
  `Сөп эппиэт - ${solution}`
export const ENTER_TEXT = 'Киллэр'
export const DELETE_TEXT = 'Сот'
export const STATISTICS_TITLE = 'Ахсаан'
export const GUESS_DISTRIBUTION_TEXT = 'Таайыы'
export const NEW_WORD_TEXT = 'Аныгыс тылга диэри'
export const OTHER_MODE_TEXT = (letters: number) =>
  `${letters} буукубалааҕы оонньоо`
export const ANSWER_TEXT = 'Сөп эппиэт'
export const X_TEXT = 'X.com'
export const VK_TEXT = 'ВКонтакте'
export const SHARE_TEXT = 'Кэпсээ'
export const TOTAL_TRIES_TEXT = 'оонньуу'
export const SUCCESS_RATE_TEXT = 'кыайыы'
export const CURRENT_STREAK_TEXT = 'субуруччу'
export const BEST_STREAK_TEXT = 'рекорд'
export const SETTINGS_TITLE = 'Туруоруулар'
export const DARK_MODE_TEXT = 'Хараҥа көрүҥ'
export const LOW_BACKSPACE_TEXT = '«Сот» аллараа, хаҥас өттүгэр'
export const LOW_BACKSPACE_DESC = 'Сотор күлүүс аллараа устуруокаҕа көһөр'
export const VIBRATION_TEXT = 'Баттаатахха дьигиһийии'
export const REMINDERS_TEXT = 'Саҥа тыл туһунан санатыы'
export const REMINDERS_DESC = 'Күн аайы сарсыарда 8 чааска'
export const REMINDERS_HOME_SCREEN_DESC =
  'iPhone-ҥа санатыы оонньууну «Домой» экраҥҥа эптэххэ эрэ кэлэр'
export const REMINDERS_BLOCKED_DESC =
  'Биллэриилэр браузер туруорууларыгар бобуллубуттар'
export const MODE_TEXT = 'Тыл уһуна'
export const MODE_OPTION_TEXT = (letters: number) => `${letters} буукуба`
