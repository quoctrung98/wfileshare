import { RefreshCw, Upload } from 'lucide-react'
import DropZone from '../components/DropZone.jsx'
import UploadProgress from '../components/UploadProgress.jsx'
import FileTable from '../components/FileTable.jsx'
import { useFiles } from '../hooks/useFiles.js'
import { useUpload } from '../hooks/useUpload.js'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function Dashboard() {
  const { user, profile } = useAuth()
  const { files, loading, error, addFile, removeFile, reload } = useFiles(user?.id)
  const { upload, uploading, compressing, progress, uploadError, currentFile } = useUpload(addFile)

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Files</h1>
          <p className="text-sm text-slate-400 mt-1">
            Xin chào <span className="font-medium text-slate-600">{profile?.full_name}</span> —
            upload file để lấy link chia sẻ ngay lập tức.
          </p>
        </div>
        <button
          onClick={reload}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm text-slate-500
                     hover:bg-white hover:text-slate-700 transition-colors border border-transparent
                     hover:border-slate-200 hover:shadow-sm"
          title="Làm mới danh sách"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {/* Upload zone */}
      <DropZone onFileDrop={upload} disabled={uploading} />

      {/* Progress / error */}
      <UploadProgress
        filename={currentFile?.name}
        progress={progress}
        error={uploadError}
        compressing={compressing}
      />

      {/* Stats bar */}
      {!loading && !error && files.length > 0 && (
        <div className="flex items-center gap-4 text-xs text-slate-400 px-1">
          <span className="flex items-center gap-1">
            <Upload className="w-3.5 h-3.5" />
            {files.length} file{files.length !== 1 ? 's' : ''}
          </span>
          <span>
            {(files.reduce((acc, f) => acc + f.size_bytes, 0) / 1024 / 1024).toFixed(1)} MB
          </span>
          <span>
            {files.reduce((acc, f) => acc + f.download_count, 0).toLocaleString()} lượt tải
          </span>
        </div>
      )}

      {/* File list */}
      <section>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
          Tất cả files
        </h2>
        <FileTable
          files={files}
          loading={loading}
          error={error}
          onDelete={removeFile}
        />
      </section>
    </div>
  )
}
