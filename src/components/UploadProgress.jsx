import { AlertCircle, CheckCircle2 } from 'lucide-react'

export default function UploadProgress({ filename, progress, error, compressing }) {
  if (!filename && !error) return null

  if (error) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-red-700 font-medium">{error}</p>
      </div>
    )
  }

  const isDone = progress >= 100

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2 min-w-0">
          {isDone
            ? <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
            : <div className="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin flex-shrink-0" />
          }
          <p className="text-sm text-slate-700 font-medium truncate">{filename}</p>
        </div>
        {!compressing && (
          <span className={[
            'text-sm font-semibold ml-3 flex-shrink-0',
            isDone ? 'text-green-600' : 'text-brand-600',
          ].join(' ')}>
            {progress}%
          </span>
        )}
      </div>
      {!compressing && (
        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className={[
              'h-1.5 rounded-full transition-all duration-300',
              isDone ? 'bg-green-500' : 'bg-brand-500',
            ].join(' ')}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <p className="text-xs text-slate-400 mt-1.5">
        {compressing
          ? 'Compressing file…'
          : progress < 100
            ? 'Uploading to storage…'
            : 'Saving metadata…'
        }
      </p>
    </div>
  )
}
