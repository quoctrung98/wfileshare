import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Download, ArrowLeft, Loader2, AlertCircle,
  FileIcon, Image, Film, Music, Archive, Code,
} from 'lucide-react'
import { fetchFileById, incrementDownloadCount, getPublicUrl } from '../lib/supabase.js'
import { decompressBlob } from '../lib/compression.js'

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

function BigFileIcon({ mimeType }) {
  const cls = 'w-12 h-12'
  if (mimeType?.startsWith('image/')) return <Image  className={`${cls} text-violet-400`} />
  if (mimeType?.startsWith('video/')) return <Film   className={`${cls} text-pink-400`}   />
  if (mimeType?.startsWith('audio/')) return <Music  className={`${cls} text-amber-400`}  />
  if (mimeType?.includes('zip') || mimeType?.includes('tar'))
    return <Archive className={`${cls} text-orange-400`} />
  if (mimeType?.includes('javascript') || mimeType?.includes('json'))
    return <Code    className={`${cls} text-emerald-400`} />
  return <FileIcon className={`${cls} text-brand-400`} />
}

export default function DownloadPage() {
  const { fileId } = useParams()
  const [file,        setFile]        = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState(null)
  const [downloading, setDownloading] = useState(false)
  const [downloaded,  setDownloaded]  = useState(false)

  useEffect(() => {
    if (!fileId) return
    fetchFileById(fileId)
      .then(setFile)
      .catch(() => setError('File not found or has been deleted.'))
      .finally(() => setLoading(false))
  }, [fileId])

  const handleDownload = async () => {
    if (!file || downloading) return
    setDownloading(true)

    // Fire-and-forget: increment counter, don't block download
    incrementDownloadCount(file.id).catch(console.warn)

    try {
      const publicUrl = getPublicUrl(file.storage_key)

      if (file.is_compressed) {
        // Fetch as blob, decompress in-browser, then trigger download
        const response = await fetch(publicUrl)
        const compressedBlob = await response.blob()
        const decompressed = await decompressBlob(compressedBlob, file.mime_type)
        const objectUrl = URL.createObjectURL(decompressed)
        const link = document.createElement('a')
        link.href = objectUrl
        link.download = file.name
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      } else {
        const link = document.createElement('a')
        link.href = publicUrl
        link.download = file.name
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }

      setDownloaded(true)
    } catch {
      // Let the user retry on failure
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-brand-50 to-slate-100 flex flex-col">
      {/* Top bar */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur px-4 py-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          WFileShare
        </Link>
      </header>

      {/* Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-3xl shadow-2xl shadow-slate-200 border border-slate-100
                        p-8 sm:p-10 w-full max-w-sm text-center">

          {loading && (
            <div className="py-8">
              <Loader2 className="w-10 h-10 animate-spin text-brand-400 mx-auto" />
              <p className="text-sm text-slate-400 mt-3">Loading file info…</p>
            </div>
          )}

          {error && (
            <div className="py-8 flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-red-400" />
              </div>
              <div>
                <p className="font-semibold text-slate-700">{error}</p>
                <p className="text-sm text-slate-400 mt-1">
                  The link may be invalid or the file was deleted.
                </p>
              </div>
              <Link
                to="/"
                className="mt-2 text-sm text-brand-600 hover:underline"
              >
                Go to dashboard
              </Link>
            </div>
          )}

          {file && !loading && (
            <>
              {/* File icon */}
              <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-100
                              flex items-center justify-center mx-auto mb-6">
                <BigFileIcon mimeType={file.mime_type} />
              </div>

              {/* File name */}
              <h1 className="text-lg font-bold text-slate-800 break-all leading-snug">
                {file.name}
              </h1>

              {/* Metadata */}
              <dl className="mt-5 space-y-2 text-sm text-left">
                {[
                  ['Size',      formatBytes(file.size_bytes)],
                  ['Type',      file.mime_type],
                  ['Uploaded',  formatDate(file.created_at)],
                  ['Downloads', file.download_count.toLocaleString()],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-1.5 border-b border-slate-50">
                    <dt className="text-slate-400">{label}</dt>
                    <dd className="font-medium text-slate-700 text-right break-all">{value}</dd>
                  </div>
                ))}
              </dl>

              {/* Download button */}
              <button
                onClick={handleDownload}
                disabled={downloading}
                className={[
                  'mt-7 w-full flex items-center justify-center gap-2.5',
                  'px-6 py-3.5 rounded-2xl font-semibold text-white text-sm',
                  'transition-all duration-200 active:scale-95 shadow-lg shadow-brand-200',
                  downloading
                    ? 'bg-brand-400 cursor-wait'
                    : downloaded
                      ? 'bg-green-500 hover:bg-green-600 shadow-green-100'
                      : 'bg-brand-600 hover:bg-brand-700',
                ].join(' ')}
              >
                {downloading
                  ? <Loader2 className="w-5 h-5 animate-spin" />
                  : <Download className="w-5 h-5" />
                }
                {downloading
                  ? (file.is_compressed ? 'Decompressing…' : 'Preparing download…')
                  : downloaded ? 'Downloaded!' : 'Download file'
                }
              </button>

              <p className="text-xs text-slate-300 mt-5">
                Shared via <span className="font-medium text-slate-400">WFileShare</span> — free, no signup
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
