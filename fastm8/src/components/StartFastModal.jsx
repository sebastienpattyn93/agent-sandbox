import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'
import { PRESETS } from '../lib/utils'
import { cn } from '../lib/utils'
import { X } from 'lucide-react'

export function StartFastModal({ open, onOpenChange, onStart }) {
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleStart = async () => {
    if (!selected) return
    setLoading(true)
    await onStart(selected.label, selected.hours)
    setLoading(false)
    setSelected(null)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm animate-fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl animate-fade-in">
          <div className="flex items-center justify-between mb-5">
            <Dialog.Title className="text-lg font-semibold">Start a New Fast</Dialog.Title>
            <Dialog.Close className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => setSelected(preset)}
                className={cn(
                  'rounded-xl border-2 p-4 text-left transition-all',
                  selected?.label === preset.label
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-primary-200 hover:bg-gray-50'
                )}
              >
                <div className="font-bold text-gray-900">{preset.label}</div>
                <div className="text-xs text-gray-500 mt-0.5">{preset.description}</div>
              </button>
            ))}
          </div>

          <button
            onClick={handleStart}
            disabled={!selected || loading}
            className="w-full py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Starting…' : `Start ${selected?.label ?? 'Fast'}`}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
