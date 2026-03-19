import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { relativeTime, formatDuration, REACTIONS } from '../lib/utils'
import { useToast } from './ui/Toast'
import { Link } from 'react-router-dom'
import { CheckCircle, Clock } from 'lucide-react'

export function FastCard({ fast, showUser = false }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [reactions, setReactions] = useState([])
  const [myReactions, setMyReactions] = useState(new Set())

  useEffect(() => {
    fetchReactions()
  }, [fast.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchReactions = async () => {
    const { data } = await supabase
      .from('reactions')
      .select('emoji, user_id')
      .eq('fast_id', fast.id)

    if (data) {
      setReactions(data)
      setMyReactions(new Set(data.filter((r) => r.user_id === user?.id).map((r) => r.emoji)))
    }
  }

  const toggleReaction = async (emoji) => {
    if (!user) return
    const hasReaction = myReactions.has(emoji)

    if (hasReaction) {
      const { error } = await supabase
        .from('reactions')
        .delete()
        .eq('fast_id', fast.id)
        .eq('user_id', user.id)
        .eq('emoji', emoji)

      if (!error) {
        setMyReactions((prev) => {
          const next = new Set(prev)
          next.delete(emoji)
          return next
        })
        setReactions((prev) => prev.filter((r) => !(r.user_id === user.id && r.emoji === emoji)))
      }
    } else {
      const { error } = await supabase
        .from('reactions')
        .insert({ fast_id: fast.id, user_id: user.id, emoji })

      if (error) {
        toast({ title: 'Could not add reaction', variant: 'destructive' })
      } else {
        setMyReactions((prev) => new Set([...prev, emoji]))
        setReactions((prev) => [...prev, { emoji, user_id: user.id }])
      }
    }
  }

  const reactionCounts = REACTIONS.reduce((acc, emoji) => {
    acc[emoji] = reactions.filter((r) => r.emoji === emoji).length
    return acc
  }, {})

  const durationSeconds = fast.ended_at
    ? Math.floor((new Date(fast.ended_at) - new Date(fast.started_at)) / 1000)
    : null

  const isComplete = fast.ended_at !== null
  const isOwnFast = fast.user_id === user?.id

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          {showUser && fast.users && (
            <Link
              to={`/profile/${fast.users.username}`}
              className="text-sm font-semibold text-gray-900 hover:text-primary-600"
            >
              @{fast.users.username}
            </Link>
          )}
          <div className="flex items-center gap-2 mt-0.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
              {fast.preset}
            </span>
            {isComplete ? (
              <span className="inline-flex items-center gap-1 text-xs text-green-600">
                <CheckCircle className="h-3 w-3" />
                Complete
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-orange-500">
                <Clock className="h-3 w-3" />
                Active
              </span>
            )}
          </div>
        </div>
        <span className="text-xs text-gray-400">{relativeTime(fast.started_at)}</span>
      </div>

      {/* Duration */}
      {durationSeconds !== null && (
        <div className="text-sm text-gray-600 mb-3">
          Fasted for{' '}
          <span className="font-semibold text-gray-900">{formatDuration(durationSeconds)}</span>
          {' '}of{' '}
          <span className="font-semibold">{fast.target_duration_hours}h</span> target
        </div>
      )}

      {/* Reactions */}
      {!isOwnFast && (
        <div className="flex items-center gap-2">
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => toggleReaction(emoji)}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-sm transition-colors ${
                myReactions.has(emoji)
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <span>{emoji}</span>
              {reactionCounts[emoji] > 0 && (
                <span className="text-xs font-medium">{reactionCounts[emoji]}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Own fast — show reaction totals only */}
      {isOwnFast && Object.values(reactionCounts).some((c) => c > 0) && (
        <div className="flex items-center gap-2">
          {REACTIONS.filter((e) => reactionCounts[e] > 0).map((emoji) => (
            <span key={emoji} className="flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-sm text-gray-600">
              {emoji}
              <span className="text-xs font-medium">{reactionCounts[emoji]}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
