import { useState, useEffect, useCallback } from 'react'
import { fetchAllFiles, deleteFileRecord, deleteFromStorage } from '../lib/supabase.js'

export function useFiles() {
  const [files, setFiles]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const loadFiles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAllFiles()
      setFiles(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadFiles() }, [loadFiles])

  const addFile = useCallback((newFile) => {
    setFiles(prev => [newFile, ...prev])
  }, [])

  const removeFile = useCallback(async (fileId, storageKey) => {
    // Optimistic removal — feels instant to the user
    setFiles(prev => prev.filter(f => f.id !== fileId))
    try {
      await deleteFromStorage(storageKey)
      await deleteFileRecord(fileId)
    } catch (err) {
      setError(err.message)
      loadFiles() // revert on failure
    }
  }, [loadFiles])

  return { files, loading, error, addFile, removeFile, reload: loadFiles }
}
