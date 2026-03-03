import { Loader2 } from 'lucide-react'
import FileRow from './FileRow.jsx'
import EmptyState from './EmptyState.jsx'

const HEADERS = ['File name', 'Size', 'Type', 'Uploaded', 'Downloads', 'Actions']

export default function FileTable({ files, loading, error, onDelete }) {
  if (loading) {
    return (
      <div className="flex justify-center items-center py-24 text-slate-300">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-12 text-center text-sm text-red-500">
        Failed to load files: {error}
      </div>
    )
  }

  if (files.length === 0) return <EmptyState />

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm bg-white">
      <table className="w-full text-left min-w-[640px]">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            {HEADERS.map(h => (
              <th
                key={h}
                className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {files.map(file => (
            <FileRow
              key={file.id}
              file={file}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
