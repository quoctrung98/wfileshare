import { useState, useCallback } from 'react'
import { supabase, uploadToStorage, insertFileRecord } from '../lib/supabase.js'
import { shouldCompress, compressBlob } from '../lib/compression.js'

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
  const [compressing,  setCompressing]  = useState(false)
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
    let fileToUpload = file
    let isCompressed = false

    try {
      // 1. Compress if the file type benefits from it
      if (shouldCompress(file.type)) {
        setCompressing(true)
        try {
          const compressed = await compressBlob(file)
          // Only use compressed version if it's actually smaller
          if (compressed.size < file.size) {
            fileToUpload = new File([compressed], file.name, { type: 'application/gzip' })
            isCompressed = true
          }
        } finally {
          setCompressing(false)
        }
      }

      // 2. Get the current authenticated user
      const { data: { user } } = await supabase.auth.getUser()

      // 3. Upload binary to Supabase Storage
      const { storageKey } = await uploadToStorage(fileId, fileToUpload, setProgress)

      // 4. Save metadata (always store original name, type, and size for display)
      const record = await insertFileRecord({
        id:           fileId,
        name:         file.name,
        storageKey,
        mimeType:     file.type || 'application/octet-stream',
        sizeBytes:    file.size,
        userId:       user?.id,
        isCompressed,
      })

      onSuccess(record)
    } catch (err) {
      setUploadError(err.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      setCompressing(false)
      setCurrentFile(null)
    }
  }, [onSuccess])

  return { upload, uploading, compressing, progress, uploadError, currentFile }
}
