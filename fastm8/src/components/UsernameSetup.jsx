import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from './ui/Toast'
import { Input } from './ui/Input'
import { Button } from './ui/Button'
import { Zap } from 'lucide-react'

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/

export function UsernameSetup() {
  const { createProfile } = useAuth()
  const { toast } = useToast()
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const validate = (val) => {
    if (!USERNAME_RE.test(val)) {
      return '3–20 characters, letters, numbers, and underscores only'
    }
    return ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const err = validate(username)
    if (err) { setError(err); return }

    setLoading(true)
    const { error: dbError } = await createProfile(username.toLowerCase())
    setLoading(false)

    if (dbError) {
      if (dbError.code === '23505') {
        setError('That username is already taken')
      } else {
        toast({ title: 'Error', description: dbError.message, variant: 'destructive' })
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-white px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-600 text-white mb-4">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Choose a username</h1>
          <p className="text-gray-500 mt-2 text-sm">
            Pick a unique username to complete your FastM8 profile.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Input
              placeholder="your_username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                setError('')
              }}
              autoFocus
              autoComplete="off"
            />
            {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
            <p className="mt-1.5 text-xs text-gray-400">3–20 chars, letters, numbers, underscores</p>
          </div>

          <Button type="submit" className="w-full" disabled={loading || !username}>
            {loading ? 'Saving…' : 'Continue'}
          </Button>
        </form>
      </div>
    </div>
  )
}
