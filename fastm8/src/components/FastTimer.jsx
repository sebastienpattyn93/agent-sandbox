import { useState, useEffect } from 'react'
import { formatDuration, elapsedSeconds, fastProgress } from '../lib/utils'

export function FastTimer({ fast, onEnd }) {
  const [elapsed, setElapsed] = useState(() => elapsedSeconds(fast.started_at))

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(elapsedSeconds(fast.started_at))
    }, 1000)
    return () => clearInterval(interval)
  }, [fast.started_at])

  const progress = fastProgress(fast.started_at, fast.target_duration_hours)
  const targetSeconds = fast.target_duration_hours * 3600
  const remaining = Math.max(0, targetSeconds - elapsed)
  const isComplete = elapsed >= targetSeconds

  const circumference = 2 * Math.PI * 54 // radius=54
  const strokeDashoffset = circumference - (progress / 100) * circumference

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Circular progress */}
      <div className="relative flex items-center justify-center">
        <svg className="w-48 h-48 -rotate-90" viewBox="0 0 120 120">
          {/* Background circle */}
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-gray-100"
          />
          {/* Progress circle */}
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={isComplete ? 'text-green-500' : 'text-primary-500'}
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            {isComplete ? 'Complete!' : 'Elapsed'}
          </span>
          <span className="text-3xl font-bold tabular-nums text-gray-900">
            {formatDuration(elapsed)}
          </span>
          <span className="text-sm font-medium text-primary-600 mt-0.5">
            {fast.preset}
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 w-full text-center">
        <div>
          <div className="text-xl font-bold text-gray-900">{Math.round(progress)}%</div>
          <div className="text-xs text-gray-500">Progress</div>
        </div>
        <div>
          <div className="text-xl font-bold text-gray-900">
            {formatDuration(remaining)}
          </div>
          <div className="text-xs text-gray-500">Remaining</div>
        </div>
        <div>
          <div className="text-xl font-bold text-gray-900">
            {fast.target_duration_hours}h
          </div>
          <div className="text-xs text-gray-500">Target</div>
        </div>
      </div>

      {/* End fast button */}
      <button
        onClick={() => onEnd(fast.id)}
        className="w-full py-3 rounded-xl border-2 border-red-200 text-red-600 font-semibold hover:bg-red-50 transition-colors"
      >
        End Fast
      </button>
    </div>
  )
}
