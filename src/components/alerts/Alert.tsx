import { Fragment } from 'react'
import { Transition } from '@headlessui/react'
import classNames from 'classnames'

type Props = {
  isOpen: boolean
  message: string
  variant?: 'success' | 'warning'
  topMost?: boolean
}

export const Alert = ({
  isOpen,
  message,
  variant = 'warning',
  topMost = false,
}: Props) => {
  const classes = classNames(
    'fixed top-28 left-1/2 transform -translate-x-1/2 pointer-events-auto overflow-hidden',
    {
      'max-w-sm w-11/12 shadow-lg rounded-lg ring-1 ring-black ring-opacity-5 bg-rose-500 text-white':
        variant === 'warning',
      // A pill as wide as its message, in the theme's opposite colours.
      'shadow-xl rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900':
        variant === 'success',
    },
    topMost ? 'z-20' : ''
  )

  return (
    <Transition
      show={isOpen}
      as={Fragment}
      enter="ease-out duration-300 transition"
      enterFrom="opacity-0"
      enterTo="opacity-100"
      leave="transition ease-in duration-100"
      leaveFrom="opacity-100"
      leaveTo="opacity-0"
    >
      <div className={classes}>
        {variant === 'success' ? (
          <div className="toast-pop px-6 py-3">
            <p className="text-lg text-center font-bold whitespace-nowrap">
              {message}
            </p>
          </div>
        ) : (
          <div className="p-4">
            <p className="text-sm text-center font-medium">{message}</p>
          </div>
        )}
      </div>
    </Transition>
  )
}
