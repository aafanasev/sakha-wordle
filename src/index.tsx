import React from 'react'
import ReactDOM from 'react-dom'
import './index.css'
import App from './App'
import { hasSavedGame } from './lib/localStorage'
import { reportLoadTimings } from './lib/performance'

// Read before the first render, which saves the game state.
const returning = hasSavedGame()

ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
)

reportLoadTimings(returning)
