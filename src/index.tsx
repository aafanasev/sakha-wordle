import React from 'react'
import ReactDOM from 'react-dom'
import './index.css'
import App from './App'
import { loadGameStateFromLocalStorage } from './lib/localStorage'
import { reportLoadTimings } from './lib/performance'
import { MODES } from './lib/words'

// Read before the first render, which saves the game state.
const returning = MODES.some(
  (mode) => loadGameStateFromLocalStorage(mode) !== null
)

ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
)

reportLoadTimings(returning)
