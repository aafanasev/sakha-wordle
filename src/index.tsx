import React from 'react'
import ReactDOM from 'react-dom'
import './index.css'
import App from './App'
import reportWebVitals from './reportWebVitals'
import { loadGameStateFromLocalStorage } from './lib/localStorage'
import { reportLoadTimings } from './lib/performance'
import { registerServiceWorker } from './lib/serviceWorker'
import { renewReminders } from './lib/reminders'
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
registerServiceWorker()
renewReminders()

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals()
