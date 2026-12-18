import { useEffect, useRef, useState } from 'react'
import classnames from 'classnames'
import { RefreshIcon } from '@heroicons/react/outline'
import { isStandalone } from '../lib/standalone'

// How far the finger must pull down, in px, before letting go reloads.
export const PULL_THRESHOLD = 120
// The indicator moves at this fraction of the finger, like a rubber band.
const DAMPING = 0.5

const reload = () => window.location.reload()

type Props = {
  onRefresh?: () => void
}

/**
 * Pull down to reload, in the home-screen app only: it has no browser bar to
 * reload from, and a browser tab keeps the browser's own gesture. A pull
 * starting on the keyboard or in a dialog doesn't count, so typing and
 * scrolling a modal never reload.
 */
export const PullToRefresh = ({ onRefresh = reload }: Props) => {
  const [pull, setPull] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  // A ref, so that a new callback doesn't re-attach the listeners mid-pull.
  const onRefreshRef = useRef(onRefresh)
  onRefreshRef.current = onRefresh

  useEffect(() => {
    if (!isStandalone()) {
      return
    }

    let startY: number | null = null
    let distance = 0

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as Element | null
      const isIgnored =
        e.touches.length !== 1 ||
        window.scrollY > 0 ||
        target?.closest?.('.keyboard, [role="dialog"]')
      startY = isIgnored ? null : e.touches[0].clientY
      distance = 0
    }

    const onTouchMove = (e: TouchEvent) => {
      if (startY === null) {
        return
      }
      distance = Math.max(e.touches[0].clientY - startY, 0)
      setPull(distance)
    }

    const onTouchEnd = () => {
      if (startY !== null && distance >= PULL_THRESHOLD) {
        setIsRefreshing(true)
        onRefreshRef.current()
      }
      startY = null
      distance = 0
      setPull(0)
    }

    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchmove', onTouchMove, { passive: true })
    document.addEventListener('touchend', onTouchEnd)
    document.addEventListener('touchcancel', onTouchEnd)
    return () => {
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchmove', onTouchMove)
      document.removeEventListener('touchend', onTouchEnd)
      document.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [])

  if (pull === 0 && !isRefreshing) {
    return null
  }

  const progress = isRefreshing ? 1 : Math.min(pull / PULL_THRESHOLD, 1)
  const offset = isRefreshing ? PULL_THRESHOLD * DAMPING : pull * DAMPING

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 z-50 flex justify-center pointer-events-none"
      style={{
        top: 'env(safe-area-inset-top, 0px)',
        transform: `translateY(${Math.min(offset, 80) - 40}px)`,
      }}
    >
      <div className="w-10 h-10 rounded-full shadow-md flex items-center justify-center bg-white dark:bg-gray-700">
        <RefreshIcon
          className={classnames(
            'h-6 w-6',
            progress >= 1 ? 'text-green-500' : 'text-gray-400',
            isRefreshing && 'animate-spin'
          )}
          style={{
            opacity: 0.3 + 0.7 * progress,
            transform: isRefreshing
              ? undefined
              : `rotate(${progress * 270}deg)`,
          }}
        />
      </div>
    </div>
  )
}
