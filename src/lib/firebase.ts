import { initializeApp } from 'firebase/app'

export const firebaseApp = initializeApp({
  apiKey: 'AIzaSyD1w0ATPH0CgN_PfNsrGC0xJozjByIFmYs',
  authDomain: 'wordle-9c4d8.firebaseapp.com',
  projectId: 'wordle-9c4d8',
  storageBucket: 'wordle-9c4d8.appspot.com',
  messagingSenderId: '285159166515',
  appId: '1:285159166515:web:aeb87fea02f2ca23bb0946',
  measurementId: 'G-M4KZDXWP95',
})

// The public half of the project's Web Push key pair (Firebase console →
// Project settings → Cloud Messaging → Web Push certificates).
export const vapidKey =
  'BGFzh9Eje9HlQTnGzW3UsJ4OHhVjNhWAB-JvPq83hdSSMX6wxjMQY2PXafcWmrlIoa34O4O_e9bunxhzdkyQKg0'
