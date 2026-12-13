import { useState, useEffect } from 'react'
import { Game } from './Game'
import { PullToRefresh } from './components/PullToRefresh'
import { log } from './lib/analytics'
import { DEFAULT_MODE, Mode, parseMode } from './lib/words'
import {
  loadModeFromLocalStorage,
  saveModeToLocalStorage,
} from './lib/localStorage'

import './App.css'

// A link can open a mode with #5 or #6; otherwise the last mode played.
const initialMode = (): Mode =>
  parseMode(window.location.hash.slice(1)) ??
  parseMode(loadModeFromLocalStorage()) ??
  DEFAULT_MODE

const showModeInUrl = (mode: Mode) => {
  const { pathname, search } = window.location
  const hash = mode === DEFAULT_MODE ? '' : `#${mode}`
  window.history.replaceState(null, '', `${pathname}${search}${hash}`)
}

function App() {
  const prefersDarkMode = window.matchMedia(
    '(prefers-color-scheme: dark)'
  ).matches

  const [mode, setMode] = useState(initialMode)
  const savedTheme = localStorage.getItem('theme')
  const [isDarkMode, setIsDarkMode] = useState(
    savedTheme ? savedTheme === 'dark' : prefersDarkMode
  )
  const [keyboardLayout, setKeyboardLayout] = useState(
    localStorage.getItem('keyboard') ?? 'default'
  )
  const [isVibrationOn, setIsVibrationOn] = useState(
    localStorage.getItem('vibration') !== 'off'
  )

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDarkMode])

  useEffect(() => {
    saveModeToLocalStorage(mode)
    showModeInUrl(mode)
  }, [mode])

  useEffect(() => {
    const listener = () => {
      const linked = parseMode(window.location.hash.slice(1))
      if (linked) {
        setMode(linked)
      }
    }
    window.addEventListener('hashchange', listener)
    return () => window.removeEventListener('hashchange', listener)
  }, [])

  const handleMode = (mode: Mode) => {
    log('switch_mode', { mode })
    setMode(mode)
  }

  const handleDarkMode = (isDark: boolean) => {
    setIsDarkMode(isDark)
    localStorage.setItem('theme', isDark ? 'dark' : 'light')
  }

  const handleKeyboardLayout = (keyboardLayout: string) => {
    setKeyboardLayout(keyboardLayout)
    localStorage.setItem('keyboard', keyboardLayout)
  }

  const handleVibration = (isOn: boolean) => {
    setIsVibrationOn(isOn)
    localStorage.setItem('vibration', isOn ? 'on' : 'off')
  }

  return (
    <>
      <PullToRefresh />
      <Game
        key={mode}
        mode={mode}
        onModeChange={handleMode}
        isDarkMode={isDarkMode}
        handleDarkMode={handleDarkMode}
        keyboardLayout={keyboardLayout}
        handleKeyboardLayout={handleKeyboardLayout}
        isVibrationOn={isVibrationOn}
        handleVibration={handleVibration}
      />
    </>
  )
}

export default App
