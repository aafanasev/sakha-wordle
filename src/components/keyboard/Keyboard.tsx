import { log } from '../../lib/analytics'
import { getStatuses } from '../../lib/statuses'
import { Key } from './Key'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { BackspaceIcon, SearchIcon } from '@heroicons/react/outline'

type Props = {
  onChar: (value: string) => void
  onDelete: () => void
  onEnter: () => void
  guesses: string[]
  solution: string
  isRevealing?: boolean
  keyboardLayout: string
  isVibrationOn: boolean
}

export const Keyboard = ({
  onChar,
  onDelete,
  onEnter,
  guesses,
  solution,
  isRevealing,
  keyboardLayout,
  isVibrationOn,
}: Props) => {
  const charStatuses = getStatuses(guesses, solution)

  const onClick = (value: string) => {
    if (value === 'ENTER') {
      log('tap_enter')
      onEnter()
    } else if (value === 'DELETE') {
      log('tap_delete')
      onDelete()
    } else {
      onChar(value)
    }
  }

  const createKey = (key: string) => (
    <Key
      value={key}
      key={key}
      onClick={onClick}
      status={charStatuses[key]}
      isRevealing={isRevealing}
      wordLength={solution.length}
      isVibrationOn={isVibrationOn}
    />
  )

  // The physical keyboard listener is added once and calls the latest
  // handlers: re-added after every render, it missed the letters typed before
  // React got round to it, and dropped them.
  const handlers = useRef({ onChar, onDelete, onEnter })
  useLayoutEffect(() => {
    handlers.current = { onChar, onDelete, onEnter }
  })

  useEffect(() => {
    // On key down, so letters come in the order they are pressed: fast typists
    // often press the next key before letting go of the last one. A held key
    // types once, and shortcuts don't type (AltGr is Ctrl+Alt, and types).
    const listener = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || (e.ctrlKey && !e.altKey)) {
        return
      }
      const { onChar, onDelete, onEnter } = handlers.current
      if (e.code === 'Enter') {
        log('tap_enter_physical')
        onEnter()
      } else if (e.code === 'Backspace') {
        log('tap_delete_physical')
        onDelete()
      } else {
        const key = e.key.toUpperCase()
        if (
          key.length === 1 &&
          ((key >= 'А' && key <= 'Я') ||
            key === 'Һ' ||
            key === 'Ө' ||
            key === 'Ҕ' ||
            key === '5' ||
            key === 'Ү' ||
            key === 'Ҥ')
        ) {
          log('tap_char_physical')
          onChar(key === '5' ? 'Ҕ' : key)
        }
      }
    }
    window.addEventListener('keydown', listener)
    return () => {
      window.removeEventListener('keydown', listener)
    }
  }, [])

  const backspace = (
    <Key
      width={84}
      value="DELETE"
      onClick={onClick}
      isVibrationOn={isVibrationOn}
    >
      <BackspaceIcon className="h-6 w-6" />
    </Key>
  )
  const enter = (
    <Key
      width={84}
      value="ENTER"
      onClick={onClick}
      isVibrationOn={isVibrationOn}
    >
      <SearchIcon className="h-6 w-6" />
    </Key>
  )

  const rowCls = 'keyboard-row flex justify-center'
  const rows = [
    <div className={rowCls} key="row-1">
      {['Й', 'У', 'К', 'Н', 'Г', 'Х', 'Һ', 'Ө', 'Ҕ', 'Ү'].map(createKey)}
    </div>,
  ]

  if (keyboardLayout === 'low_backspace') {
    rows.push(
      <div className={rowCls} key="row-2">
        {['Ы', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Э', 'Б', 'Ҥ'].map(createKey)}
      </div>
    )
    rows.push(
      <div className={rowCls} key="row-3">
        {backspace}
        {['Ч', 'С', 'М', 'И', 'Т', 'Ь'].map(createKey)}
        {enter}
      </div>
    )
  } else {
    rows.push(
      <div className={rowCls} key="row-2">
        {['Ы', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Э'].map(createKey)}
        {backspace}
      </div>
    )
    rows.push(
      <div className={rowCls} key="row-3">
        {['Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ҥ'].map(createKey)}
        {enter}
      </div>
    )
  }

  return (
    <div className="keyboard" data-testid="keyboard">
      {rows.map((row, _) => row)}
    </div>
  )
}
