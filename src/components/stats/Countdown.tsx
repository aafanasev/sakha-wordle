import { useEffect, useState } from 'react'

type Props = {
  // A timestamp in ms.
  date: number
  className?: string
}

// Rounded to the nearest second rather than down, so the clock reads as it
// always has. Never below zero: it stops at 00:00:00.
const secondsUntil = (date: number) =>
  Math.max(0, Math.round((date - Date.now()) / 1000))

const pad = (value: number) => String(value).padStart(2, '0')

/**
 * The time left until `date` as HH:MM:SS, updated every second. Any days
 * are counted in the hours.
 */
export const Countdown = ({ date, className }: Props) => {
  const [seconds, setSeconds] = useState(() => secondsUntil(date))

  useEffect(() => {
    const tick = () => {
      const left = secondsUntil(date)
      setSeconds(left)
      return left
    }

    // Nothing will change once it reaches zero.
    if (tick() === 0) {
      return
    }
    const interval = window.setInterval(() => {
      if (tick() === 0) {
        window.clearInterval(interval)
      }
    }, 1000)
    return () => window.clearInterval(interval)
  }, [date])

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  return (
    <span className={className}>
      {`${pad(hours)}:${pad(minutes)}:${pad(seconds % 60)}`}
    </span>
  )
}
