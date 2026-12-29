import React from 'react'
import ReactDOM from 'react-dom'
import './index.css'
import App from './App'
import { hasSavedData } from './lib/localStorage'
import { reportLoadTimings } from './lib/performance'
import { registerServiceWorker } from './lib/serviceWorker'
import { renewReminders } from './lib/reminders'

// Read before the first render, which saves the game state.
const returning = hasSavedData()

ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
)

reportLoadTimings(returning)
registerServiceWorker()
renewReminders()
