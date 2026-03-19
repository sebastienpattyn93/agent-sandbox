import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Format elapsed seconds as HH:MM:SS
 */
export function formatDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':')
}

/**
 * Calculate elapsed seconds from a start timestamp
 */
export function elapsedSeconds(startedAt) {
  return Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
}

/**
 * Calculate progress percentage for a fast
 */
export function fastProgress(startedAt, targetHours) {
  const elapsed = elapsedSeconds(startedAt)
  const target = targetHours * 3600
  return Math.min((elapsed / target) * 100, 100)
}

/**
 * Format a date as relative time (e.g. "2 hours ago")
 */
export function relativeTime(date) {
  const now = Date.now()
  const then = new Date(date).getTime()
  const diff = Math.floor((now - then) / 1000)

  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export const PRESETS = [
  { label: '16:8', hours: 16, description: '16h fast / 8h eating window' },
  { label: '18:6', hours: 18, description: '18h fast / 6h eating window' },
  { label: '20:4', hours: 20, description: '20h fast / 4h eating window' },
  { label: 'OMAD', hours: 24, description: 'One meal a day (24h)' },
  { label: '36h', hours: 36, description: '36-hour extended fast' },
  { label: '72h', hours: 72, description: '72-hour extended fast' },
]

export const REACTIONS = ['🔥', '💪', '🙌']
