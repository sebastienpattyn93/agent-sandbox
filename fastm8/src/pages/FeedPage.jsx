import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { FastCard } from '../components/FastCard'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'
import { Search, UserPlus, UserCheck, Loader2 } from 'lucide-react'

export function FeedPage() {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const [feedFasts, setFeedFasts] = useState([])
  const [following, setFollowing] = useState([]) // array of user_id strings
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [loadingFeed, setLoadingFeed] = useState(true)
  const [loadingSearch, setLoadingSearch] = useState(false)

  const fetchFollowing = useCallback(async () => {
    const { data } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', user.id)
    setFollowing((data || []).map((f) => f.following_id))
  }, [user])

  const fetchFeed = useCallback(async () => {
    setLoadingFeed(true)
    // Get following IDs first
    const { data: followData } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', user.id)

    const followingIds = (followData || []).map((f) => f.following_id)

    if (followingIds.length === 0) {
      setFeedFasts([])
      setLoadingFeed(false)
      return
    }

    const { data, error } = await supabase
      .from('fasts')
      .select('*, users(username)')
      .in('user_id', followingIds)
      .order('started_at', { ascending: false })
      .limit(40)

    if (!error) setFeedFasts(data || [])
    setLoadingFeed(false)
  }, [user])

  useEffect(() => {
    if (user) {
      fetchFollowing()
      fetchFeed()
    }
  }, [user, fetchFollowing, fetchFeed])

  const searchUsers = useCallback(async (query) => {
    if (!query.trim()) { setSearchResults([]); return }
    setLoadingSearch(true)
    const { data } = await supabase
      .from('users')
      .select('id, username')
      .ilike('username', `%${query.trim()}%`)
      .neq('id', user.id)
      .limit(10)

    setSearchResults(data || [])
    setLoadingSearch(false)
  }, [user])

  useEffect(() => {
    const timeout = setTimeout(() => searchUsers(searchQuery), 300)
    return () => clearTimeout(timeout)
  }, [searchQuery, searchUsers])

  const follow = async (targetId) => {
    const { error } = await supabase
      .from('follows')
      .insert({ follower_id: user.id, following_id: targetId })

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } else {
      setFollowing((prev) => [...prev, targetId])
      fetchFeed()
    }
  }

  const unfollow = async (targetId) => {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', user.id)
      .eq('following_id', targetId)

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } else {
      setFollowing((prev) => prev.filter((id) => id !== targetId))
      fetchFeed()
    }
  }

  const isFollowing = (id) => following.includes(id)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Feed</h1>

      {/* Search / follow users */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Find people to follow…"
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {(searchResults.length > 0 || loadingSearch) && (
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
            {loadingSearch && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
              </div>
            )}
            {searchResults.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0"
              >
                <Link to={`/profile/${u.username}`} className="font-medium text-gray-900 hover:text-primary-600 text-sm">
                  @{u.username}
                </Link>
                <button
                  onClick={() => isFollowing(u.id) ? unfollow(u.id) : follow(u.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isFollowing(u.id)
                      ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      : 'bg-primary-600 text-white hover:bg-primary-700'
                  }`}
                >
                  {isFollowing(u.id) ? (
                    <><UserCheck className="h-3 w-3" /> Following</>
                  ) : (
                    <><UserPlus className="h-3 w-3" /> Follow</>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feed */}
      <div>
        {loadingFeed ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : feedFasts.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">👥</div>
            <p className="font-medium">Nothing here yet</p>
            <p className="text-sm mt-1">Follow people to see their fasts here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {feedFasts.map((fast) => (
              <FastCard key={fast.id} fast={fast} showUser />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
