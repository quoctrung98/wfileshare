import { File, Image, Film, Music, Archive, Code } from 'lucide-react'
import { Link } from 'react-router-dom'
import CopyLinkButton from './CopyLinkButton.jsx'
import DeleteButton from './DeleteButton.jsx'

function formatBytes(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

function FileTypeIcon({ mimeType }) {
  const cls = 'w-4 h-4 flex-shrink-0'
  if (mimeType.startsWith('image/'))       return <Image  className={`${cls} text-violet-400`} />
  if (mimeType.startsWith('video/'))       return <Film   className={`${cls} text-pink-400`}   />
  if (mimeType.startsWith('audio/'))       return <Music  className={`${cls} text-amber-400`}  />
  if (mimeType.includes('zip') || mimeType.includes('tar') || mimeType.includes('rar'))
    return <Archive className={`${cls} text-orange-400`} />
  if (mimeType.includes('javascript') || mimeType.includes('json') || mimeType.includes('html') || mimeType.includes('css'))
    return <Code    className={`${cls} text-emerald-400`} />
  return <File className={`${cls} text-brand-400`} />
}

function TypeBadge({ mimeType }) {
  const ext = mimeType.split('/')[1]?.split(';')[0]?.toUpperCase() ?? mimeType.split('/')[0]?.toUpperCase()
  const map = {
    'JPEG': 'bg-violet-50 text-violet-600',
    'JPG':  'bg-violet-50 text-violet-600',
    'PNG':  'bg-violet-50 text-violet-600',
    'GIF':  'bg-violet-50 text-violet-600',
    'WEBP': 'bg-violet-50 text-violet-600',
    'MP4':  'bg-pink-50 text-pink-600',
    'MP3':  'bg-amber-50 text-amber-600',
    'PDF':  'bg-red-50 text-red-600',
    'ZIP':  'bg-orange-50 text-orange-600',
  }
  const cls = map[ext] ?? 'bg-slate-100 text-slate-500'
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-medium ${cls}`}>
      {ext}
    </span>
  )
}

export default function FileRow({ file, onDelete }) {
  return (
    <tr className="group hover:bg-slate-50 transition-colors">
      {/* Name */}
      <td className="px-4 py-3">
        <Link
          to={`/f/${file.id}`}
          className="flex items-center gap-2 min-w-0 hover:text-brand-600 transition-colors"
          title={file.name}
        >
          <FileTypeIcon mimeType={file.mime_type} />
          <span className="text-sm font-medium text-slate-700 group-hover:text-brand-600 truncate max-w-[200px] sm:max-w-xs transition-colors">
            {file.name}
          </span>
        </Link>
      </td>

      {/* Size */}
      <td className="px-4 py-3 text-sm text-slate-500 whitespace-nowrap">
        {formatBytes(file.size_bytes)}
      </td>

      {/* Type */}
      <td className="px-4 py-3 whitespace-nowrap">
        <TypeBadge mimeType={file.mime_type} />
      </td>

      {/* Date */}
      <td className="px-4 py-3 text-sm text-slate-500 whitespace-nowrap">
        {formatDate(file.created_at)}
      </td>

      {/* Downloads */}
      <td className="px-4 py-3 text-sm text-slate-500 whitespace-nowrap tabular-nums">
        {file.download_count.toLocaleString()}
      </td>

      {/* Actions */}
      <td className="px-4 py-3 whitespace-nowrap">
        <div className="flex items-center gap-1">
          <CopyLinkButton fileId={file.id} />
          <DeleteButton onDelete={() => onDelete(file.id, file.storage_key)} />
        </div>
      </td>
    </tr>
  )
}
