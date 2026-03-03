import { useState, useCallback } from 'react'
import { uploadToStorage, insertFileRecord } from '../lib/supabase.js'

const MAX_SIZE_MB    = 50
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024

function generateId() {
  return crypto.randomUUID()
}

/**
 * @param {(record: object) => void} onSuccess  Called with the new DB record on success
 */
export function useUpload(onSuccess) {
  const [uploading,    setUploading]    = useState(false)
  const [progress,     setProgress]     = useState(0)
  const [uploadError,  setUploadError]  = useState(null)
  const [currentFile,  setCurrentFile]  = useState(null)

  const upload = useCallback(async (file) => {
    if (!file) return

    if (file.size > MAX_SIZE_BYTES) {
      setUploadError(`File too large. Maximum size is ${MAX_SIZE_MB} MB.`)
      return
    }

    setUploading(true)
    setProgress(0)
    setUploadError(null)
    setCurrentFile(file)

    const fileId = generateId()

    try {
      // 1. Upload binary to Supabase Storage (XHR for progress tracking)
      const { storageKey } = await uploadToStorage(fileId, file, setProgress)

      // 2. Save metadata to the database
      const record = await insertFileRecord({
        id:         fileId,
        name:       file.name,
        storageKey,
        mimeType:   file.type || 'application/octet-stream',
        sizeBytes:  file.size,
      })

      onSuccess(record)
    } catch (err) {
      setUploadError(err.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      setCurrentFile(null)
    }
  }, [onSuccess])

  return { upload, uploading, progress, uploadError, currentFile }
}
