import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'

export function useFast() {
  const { user } = useAuth()
  const [activeFast, setActiveFast] = useState(null)
  const [fasts, setFasts] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchActiveFast = useCallback(async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('fasts')
      .select('*')
      .eq('user_id', user.id)
      .is('ended_at', null)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!error) setActiveFast(data)
  }, [user])

  const fetchFasts = useCallback(async () => {
    if (!user) return
    const { data, error } = await supabase
      .from('fasts')
      .select('*')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(20)

    if (!error) setFasts(data || [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    if (user) {
      fetchActiveFast()
      fetchFasts()
    }
  }, [user, fetchActiveFast, fetchFasts])

  const startFast = async (preset, targetDurationHours) => {
    if (!user) return { error: new Error('Not authenticated') }
    if (activeFast) return { error: new Error('You already have an active fast') }

    const { data, error } = await supabase
      .from('fasts')
      .insert({
        user_id: user.id,
        preset,
        target_duration_hours: targetDurationHours,
        started_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (!error) {
      setActiveFast(data)
      setFasts((prev) => [data, ...prev])
    }
    return { data, error }
  }

  const endFast = async (fastId) => {
    const { data, error } = await supabase
      .from('fasts')
      .update({ ended_at: new Date().toISOString() })
      .eq('id', fastId)
      .select()
      .single()

    if (!error) {
      setActiveFast(null)
      setFasts((prev) => prev.map((f) => (f.id === fastId ? data : f)))
    }
    return { data, error }
  }

  return { activeFast, fasts, loading, startFast, endFast, refetch: fetchFasts }
}
