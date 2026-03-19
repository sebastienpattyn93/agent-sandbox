import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/ui/Toast'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Zap } from 'lucide-react'

export function LoginPage() {
  const { session, signInWithMagicLink } = useAuth()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  if (session) return <Navigate to="/" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    const { error } = await signInWithMagicLink(email.trim())
    setLoading(false)

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } else {
      setSent(true)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-purple-50 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-600 text-white mb-5 shadow-lg">
            <Zap className="h-7 w-7 fill-current" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">FastM8</h1>
          <p className="text-gray-500 mt-2">Track your fasting journey with friends</p>
        </div>

        {sent ? (
          <div className="text-center rounded-2xl border border-primary-200 bg-primary-50 p-6">
            <div className="text-4xl mb-3">📬</div>
            <h2 className="font-semibold text-gray-900 mb-1">Check your inbox</h2>
            <p className="text-sm text-gray-500">
              We sent a magic link to <span className="font-medium text-gray-700">{email}</span>.
              Click it to sign in.
            </p>
            <button
              onClick={() => { setSent(false); setEmail('') }}
              className="mt-4 text-sm text-primary-600 hover:underline"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="email">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? 'Sending…' : 'Send Magic Link'}
            </Button>
            <p className="text-center text-xs text-gray-400">
              No password needed — we'll email you a sign-in link.
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
