import classnames from 'classnames'
import { Mode, MODES } from '../../lib/words'
import { MODE_TEXT, MODE_OPTION_TEXT } from '../../constants/strings'

type Props = {
  mode: Mode
  onChange: (mode: Mode) => void
  disabled?: boolean
}

export const ModeSwitch = ({ mode, onChange, disabled }: Props) => (
  <div
    role="radiogroup"
    aria-label={MODE_TEXT}
    className="flex mr-2 p-0.5 rounded-md bg-slate-200 dark:bg-slate-700"
  >
    {MODES.map((option) => (
      <button
        key={option}
        type="button"
        role="radio"
        aria-checked={option === mode}
        title={MODE_OPTION_TEXT(option)}
        disabled={disabled}
        className={classnames(
          'w-7 h-6 rounded text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500',
          option === mode
            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
            : 'text-slate-500 dark:text-slate-300'
        )}
        onClick={(event) => {
          // Keep Enter on a physical keyboard for guesses.
          event.currentTarget.blur()
          if (option !== mode) {
            onChange(option)
          }
        }}
      >
        {option}
      </button>
    ))}
  </div>
)
