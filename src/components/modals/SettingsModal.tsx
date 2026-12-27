import { useState } from 'react'
import classnames from 'classnames'
import {
  SETTINGS_TITLE,
  DARK_MODE_TEXT,
  LOW_BACKSPACE_TEXT,
  LOW_BACKSPACE_DESC,
  VIBRATION_TEXT,
  REMINDERS_TEXT,
  REMINDERS_DESC,
  REMINDERS_HOME_SCREEN_DESC,
  REMINDERS_BLOCKED_DESC,
} from '../../constants/strings'
import {
  areRemindersOn,
  getReminderSupport,
  turnOffReminders,
  turnOnReminders,
} from '../../lib/reminders'
import { CommunityLinks } from '../links/CommunityLinks'
import { BaseModal } from './BaseModal'

type Props = {
  isOpen: boolean
  isDark: boolean
  keyboardLayout: string
  isVibrationOn: boolean
  handleDarkMode: (isDark: boolean) => void
  handleKeyboardLayout: (keyboardLayout: string) => void
  handleVibration: (isOn: boolean) => void
  handleClose: () => void
}

type ToggleProps = {
  id: string
  label: string
  description?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

// A setting: its name on the left, a switch on the right, and an optional
// note below. The note sits outside the label, so the label stays the name.
const Toggle = ({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}: ToggleProps) => (
  <div className="mt-4">
    <label
      htmlFor={id}
      className={classnames(
        'flex items-center justify-between gap-3',
        disabled ? 'opacity-50' : 'cursor-pointer'
      )}
    >
      <span className="text-sm text-gray-900 dark:text-gray-100">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        id={id}
        className="sr-only peer"
        aria-describedby={description ? `${id}-desc` : undefined}
        onChange={(e) => onChange(e.target.checked)}
      />
      <div className="relative shrink-0 w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
    </label>
    {description && (
      <p
        id={`${id}-desc`}
        className="mt-1 pr-14 text-xs text-gray-500 dark:text-gray-400"
      >
        {description}
      </p>
    )}
  </div>
)

const REMINDER_DESCS = {
  available: REMINDERS_DESC,
  blocked: REMINDERS_BLOCKED_DESC,
  needs_home_screen: REMINDERS_HOME_SCREEN_DESC,
}

const ReminderToggle = () => {
  const [isOn, setIsOn] = useState(areRemindersOn)
  const [isChanging, setIsChanging] = useState(false)
  const support = getReminderSupport()

  if (support === 'unsupported') {
    return null
  }

  const handleChange = async (checked: boolean) => {
    setIsOn(checked)
    setIsChanging(true)
    setIsOn(await (checked ? turnOnReminders() : turnOffReminders()))
    setIsChanging(false)
  }

  return (
    <Toggle
      id="reminders-toggle"
      label={REMINDERS_TEXT}
      description={REMINDER_DESCS[support]}
      checked={isOn}
      disabled={isChanging || support !== 'available'}
      onChange={handleChange}
    />
  )
}

export const SettingsModal = ({
  isOpen,
  isDark,
  keyboardLayout,
  isVibrationOn,
  handleDarkMode,
  handleKeyboardLayout,
  handleVibration,
  handleClose,
}: Props) => {
  return (
    <BaseModal title={SETTINGS_TITLE} isOpen={isOpen} handleClose={handleClose}>
      <div className="text-left">
        <Toggle
          id="dark-theme-toggle"
          label={DARK_MODE_TEXT}
          checked={isDark}
          onChange={handleDarkMode}
        />
        <Toggle
          id="keyboard-layout-toggle"
          label={LOW_BACKSPACE_TEXT}
          description={LOW_BACKSPACE_DESC}
          checked={keyboardLayout === 'low_backspace'}
          onChange={(checked) =>
            handleKeyboardLayout(checked ? 'low_backspace' : 'default')
          }
        />
        <Toggle
          id="vibration-toggle"
          label={VIBRATION_TEXT}
          checked={isVibrationOn}
          onChange={handleVibration}
        />
        <ReminderToggle />
      </div>
      <CommunityLinks />
      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        v{process.env.REACT_APP_VERSION}
      </p>
    </BaseModal>
  )
}
