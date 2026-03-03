import { FolderOpen } from 'lucide-react'

export default function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
        <FolderOpen className="w-10 h-10 text-slate-300" />
      </div>
      <p className="text-base font-semibold text-slate-500">No files uploaded yet</p>
      <p className="text-sm text-slate-400 mt-1">
        Drop a file above to get your first shareable link.
      </p>
    </div>
  )
}
