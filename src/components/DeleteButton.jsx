import { useState } from 'react'
import { Trash2, Loader2 } from 'lucide-react'

export default function DeleteButton({ onDelete }) {
  const [state, setState] = useState('idle') // idle | confirm | deleting

  const handleFirstClick = (e) => {
    e.stopPropagation()
    setState('confirm')
    setTimeout(() => setState(prev => prev === 'confirm' ? 'idle' : prev), 3000)
  }

  const handleConfirm = async (e) => {
    e.stopPropagation()
    setState('deleting')
    await onDelete()
    // Component will unmount after deletion; no need to reset state
  }

  const handleCancel = (e) => {
    e.stopPropagation()
    setState('idle')
  }

  if (state === 'deleting') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-400">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Deleting…
      </span>
    )
  }

  if (state === 'confirm') {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          onClick={handleConfirm}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium
                     bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Confirm
        </button>
        <button
          onClick={handleCancel}
          className="px-2 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-600 transition-colors"
        >
          Cancel
        </button>
      </span>
    )
  }

  return (
    <button
      onClick={handleFirstClick}
      title="Delete file"
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
    >
      <Trash2 className="w-3.5 h-3.5" />
      Delete
    </button>
  )
}
