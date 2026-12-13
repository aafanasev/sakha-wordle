import { useEffect, useState } from 'react'

const pad = (value: number) => String(value).padStart(2, '0')

// The time left until `date` (ms) as HH:MM:SS, with any days in the hours.
export const Countdown = (props: { date: number; className?: string }) => {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  // Rounded, as the clock has always been; it stops at zero.
  const left = Math.max(0, Math.round((props.date - now) / 1000))
  const hours = Math.floor(left / 3600)
  const minutes = Math.floor(left / 60) % 60
  return (
    <span className={props.className}>
      {`${pad(hours)}:${pad(minutes)}:${pad(left % 60)}`}
    </span>
  )
}
