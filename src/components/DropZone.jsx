import { useCallback, useRef, useState } from 'react'
import { UploadCloud } from 'lucide-react'

export default function DropZone({ onFileDrop, disabled }) {
  const [isDragOver, setIsDragOver] = useState(false)
  const dragCounter = useRef(0)

  const handleDragEnter = useCallback((e) => {
    e.preventDefault()
    dragCounter.current++
    if (!disabled) setIsDragOver(true)
  }, [disabled])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    dragCounter.current--
    if (dragCounter.current === 0) setIsDragOver(false)
  }, [])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    dragCounter.current = 0
    setIsDragOver(false)
    if (disabled) return
    const file = e.dataTransfer.files[0]
    if (file) onFileDrop(file)
  }, [disabled, onFileDrop])

  const handleFileInput = useCallback((e) => {
    const file = e.target.files[0]
    if (file) onFileDrop(file)
    e.target.value = ''
  }, [onFileDrop])

  return (
    <label
      htmlFor="file-input"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={[
        'flex flex-col items-center justify-center gap-4 p-12 rounded-2xl',
        'border-2 border-dashed transition-all duration-200 cursor-pointer select-none',
        disabled
          ? 'opacity-50 cursor-not-allowed border-slate-200 bg-slate-50'
          : isDragOver
            ? 'border-brand-500 bg-brand-50 scale-[1.01]'
            : 'border-slate-300 bg-slate-50 hover:border-brand-400 hover:bg-brand-50',
      ].join(' ')}
    >
      <input
        id="file-input"
        type="file"
        className="sr-only"
        onChange={handleFileInput}
        disabled={disabled}
      />
      <div className={[
        'w-16 h-16 rounded-2xl flex items-center justify-center transition-colors',
        isDragOver ? 'bg-brand-100' : 'bg-white border border-slate-200',
      ].join(' ')}>
        <UploadCloud className={[
          'w-8 h-8 transition-colors',
          isDragOver ? 'text-brand-500' : 'text-slate-400',
        ].join(' ')} />
      </div>
      <div className="text-center">
        <p className="font-semibold text-slate-700">
          {isDragOver ? 'Drop it here!' : 'Drag & drop a file here'}
        </p>
        <p className="text-sm text-slate-400 mt-1">
          or <span className="text-brand-600 font-medium">click to browse</span> — max 50 MB per file
        </p>
      </div>
    </label>
  )
}
