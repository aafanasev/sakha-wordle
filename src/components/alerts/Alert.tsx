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
  // A pill as wide as its message: red for a warning, and in the theme's
  // opposite colours for a success.
  const classes = classNames(
    'fixed top-28 left-1/2 transform -translate-x-1/2 w-max max-w-[calc(100vw-2rem)] shadow-xl rounded-full pointer-events-auto overflow-hidden',
    {
      'bg-rose-500 text-white': variant === 'warning',
      'bg-slate-900 text-white dark:bg-white dark:text-slate-900':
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
        <div className="toast-pop px-6 py-3">
          <p className="text-lg text-center font-bold">{message}</p>
        </div>
      </div>
    </Transition>
  )
}
