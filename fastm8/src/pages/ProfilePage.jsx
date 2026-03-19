import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { FastCard } from '../components/FastCard'
import { useToast } from '../components/ui/Toast'
import { Button } from '../components/ui/Button'
import { UserPlus, UserCheck, Loader2, User } from 'lucide-react'

export function ProfilePage() {
  const { username } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()

  const [profileUser, setProfileUser] = useState(null)
  const [fasts, setFasts] = useState([])
  const [isFollowing, setIsFollowing] = useState(false)
  const [followerCount, setFollowerCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [followLoading, setFollowLoading] = useState(false)

  const isOwnProfile = profileUser?.id === user?.id

  const fetchProfile = useCallback(async () => {
    setLoading(true)
    const { data: profileData, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .maybeSingle()

    if (error || !profileData) {
      setLoading(false)
      return
    }

    setProfileUser(profileData)

    // Fetch fasts
    const { data: fastsData } = await supabase
      .from('fasts')
      .select('*')
      .eq('user_id', profileData.id)
      .order('started_at', { ascending: false })
      .limit(20)

    setFasts(fastsData || [])

    // Follower/following counts
    const [{ count: followers }, { count: followingCnt }] = await Promise.all([
      supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', profileData.id),
      supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', profileData.id),
    ])
    setFollowerCount(followers ?? 0)
    setFollowingCount(followingCnt ?? 0)

    // Check if current user follows this profile
    if (user && profileData.id !== user.id) {
      const { data: followData } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', user.id)
        .eq('following_id', profileData.id)
        .maybeSingle()
      setIsFollowing(!!followData)
    }

    setLoading(false)
  }, [username, user])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  const handleFollowToggle = async () => {
    if (!profileUser || !user) return
    setFollowLoading(true)

    if (isFollowing) {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', profileUser.id)

      if (error) {
        toast({ title: 'Error', description: error.message, variant: 'destructive' })
      } else {
        setIsFollowing(false)
        setFollowerCount((c) => c - 1)
      }
    } else {
      const { error } = await supabase
        .from('follows')
        .insert({ follower_id: user.id, following_id: profileUser.id })

      if (error) {
        toast({ title: 'Error', description: error.message, variant: 'destructive' })
      } else {
        setIsFollowing(true)
        setFollowerCount((c) => c + 1)
      }
    }

    setFollowLoading(false)
  }

  const completedFasts = fasts.filter((f) => f.ended_at !== null)
  const totalFastingHours = completedFasts.reduce((acc, f) => {
    const h = (new Date(f.ended_at) - new Date(f.started_at)) / 3600000
    return acc + h
  }, 0)

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    )
  }

  if (!profileUser) {
    return (
      <div className="text-center py-20 text-gray-400">
        <User className="h-12 w-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium">User not found</p>
        <p className="text-sm mt-1">@{username} doesn't exist.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Profile header */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary-100 text-primary-700 font-bold text-xl">
              {profileUser.username[0].toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">@{profileUser.username}</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Member since {new Date(profileUser.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>

          {!isOwnProfile && (
            <Button
              variant={isFollowing ? 'outline' : 'default'}
              size="sm"
              onClick={handleFollowToggle}
              disabled={followLoading}
              className="gap-1.5"
            >
              {followLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : isFollowing ? (
                <><UserCheck className="h-3 w-3" /> Following</>
              ) : (
                <><UserPlus className="h-3 w-3" /> Follow</>
              )}
            </Button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mt-5 pt-5 border-t border-gray-100">
          <div className="text-center">
            <div className="text-xl font-bold text-gray-900">{fasts.length}</div>
            <div className="text-xs text-gray-500">Fasts</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-gray-900">{Math.round(totalFastingHours)}h</div>
            <div className="text-xs text-gray-500">Total hours</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-gray-900">{followerCount}</div>
            <div className="text-xs text-gray-500">Followers</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-gray-900">{followingCount}</div>
            <div className="text-xs text-gray-500">Following</div>
          </div>
        </div>
      </div>

      {/* Fasts list */}
      <div>
        <h2 className="font-semibold text-gray-700 text-sm mb-3">
          {isOwnProfile ? 'Your Fasts' : `${profileUser.username}'s Fasts`}
        </h2>

        {fasts.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <div className="text-3xl mb-2">⏱️</div>
            <p className="text-sm">No fasts yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {fasts.map((fast) => (
              <FastCard key={fast.id} fast={fast} showUser={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
