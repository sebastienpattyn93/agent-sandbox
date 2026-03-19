import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useFast } from '../hooks/useFast'
import { FastTimer } from '../components/FastTimer'
import { StartFastModal } from '../components/StartFastModal'
import { FastCard } from '../components/FastCard'
import { useToast } from '../components/ui/Toast'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Plus, History } from 'lucide-react'

export function DashboardPage() {
  const { profile } = useAuth()
  const { activeFast, fasts, loading, startFast, endFast } = useFast()
  const { toast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)

  const handleStart = async (preset, hours) => {
    const { error } = await startFast(preset, hours)
    if (error) {
      toast({ title: 'Could not start fast', description: error.message, variant: 'destructive' })
    } else {
      toast({ title: 'Fast started!', description: `${preset} fast is underway 🔥` })
    }
  }

  const handleEnd = async (fastId) => {
    const { error } = await endFast(fastId)
    if (error) {
      toast({ title: 'Could not end fast', description: error.message, variant: 'destructive' })
    } else {
      toast({ title: 'Fast complete!', description: 'Great work 💪' })
    }
  }

  const completedFasts = fasts.filter((f) => f.ended_at !== null)

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Hey, @{profile?.username} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {activeFast ? 'You have an active fast.' : 'Ready to start a fast?'}
        </p>
      </div>

      {/* Active fast card */}
      <Card>
        <CardHeader>
          <CardTitle>{activeFast ? 'Active Fast' : 'No Active Fast'}</CardTitle>
        </CardHeader>
        <CardContent>
          {activeFast ? (
            <FastTimer fast={activeFast} onEnd={handleEnd} />
          ) : (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <div className="text-5xl">⏱️</div>
              <p className="text-gray-500 text-sm max-w-xs">
                Choose a fasting preset and start tracking your fast with your friends.
              </p>
              <Button onClick={() => setModalOpen(true)} size="lg" className="gap-2">
                <Plus className="h-4 w-4" />
                Start a Fast
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* History */}
      {completedFasts.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <History className="h-4 w-4 text-gray-400" />
            <h2 className="font-semibold text-gray-700 text-sm">Recent Fasts</h2>
          </div>
          <div className="space-y-3">
            {loading ? (
              <div className="text-center text-gray-400 py-4 text-sm">Loading…</div>
            ) : (
              completedFasts.slice(0, 10).map((fast) => (
                <FastCard key={fast.id} fast={fast} />
              ))
            )}
          </div>
        </div>
      )}

      <StartFastModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onStart={handleStart}
      />
    </div>
  )
}
