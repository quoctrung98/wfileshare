import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
    'Copy .env.example to .env and fill in your Supabase credentials.'
  )
}

/**
 * Supabase recently introduced a new "sb_publishable_*" key format that
 * embeds a standard JWT inside it. The Supabase JS SDK v2.49 passes the
 * full string as the Bearer token, which causes the server to respond with
 * "JWS Protected Header is invalid" because the prefix corrupts the JWT.
 *
 * Fix: extract the embedded JWT (always starts with "eyJ") so the SDK
 * sends a valid token. This is safe — the JWT carries the same anon claims.
 */
function resolveAnonKey(key) {
  if (key && key.startsWith('sb_publishable_')) {
    const idx = key.indexOf('eyJ')
    if (idx !== -1) return key.slice(idx)
  }
  return key
}

export const supabase = createClient(supabaseUrl, resolveAnonKey(supabaseKey))

const BUCKET = 'files'

// ─── Storage helpers ───────────────────────────────────────────────────────────

/**
 * Build the storage path inside the bucket.
 * Format: uploads/<fileId>/<sanitised-filename>
 */
export function buildStorageKey(fileId, filename) {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '_')
  return `uploads/${fileId}/${safe}`
}

/**
 * Upload a File using the Supabase JS SDK.
 * Using the SDK (not raw XHR) so that the new sb_publishable_* key format is
 * handled correctly — the SDK manages authentication headers internally.
 * onUploadProgress is natively supported by @supabase/storage-js (v2.49+).
 */
export async function uploadToStorage(fileId, file, onProgress) {
  const storageKey = buildStorageKey(fileId, file.name)

  const { error } = await supabase.storage.from(BUCKET).upload(storageKey, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'application/octet-stream',
    onUploadProgress: (progress) => {
      if (onProgress && progress.total) {
        onProgress(Math.round((progress.loaded / progress.total) * 100))
      }
    },
  })

  if (error) throw new Error(error.message)

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storageKey)
  return { storageKey, publicUrl: data.publicUrl }
}

/**
 * Get the public CDN URL for an already-uploaded file.
 */
export function getPublicUrl(storageKey) {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storageKey)
  return data.publicUrl
}

/**
 * Delete a file from Supabase Storage.
 */
export async function deleteFromStorage(storageKey) {
  const { error } = await supabase.storage.from(BUCKET).remove([storageKey])
  if (error) throw error
}

// ─── Database helpers ──────────────────────────────────────────────────────────

/**
 * Insert a new file metadata record.
 */
export async function insertFileRecord({ id, name, storageKey, mimeType, sizeBytes }) {
  const { data, error } = await supabase
    .from('files')
    .insert({
      id,
      name,
      storage_key: storageKey,
      mime_type:   mimeType || 'application/octet-stream',
      size_bytes:  sizeBytes,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Fetch all files, newest first.
 */
export async function fetchAllFiles() {
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Fetch a single file by UUID.
 */
export async function fetchFileById(fileId) {
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .eq('id', fileId)
    .single()

  if (error) throw error
  return data
}

/**
 * Atomically increment the download counter via a Postgres function.
 */
export async function incrementDownloadCount(fileId) {
  const { error } = await supabase.rpc('increment_download_count', { file_id: fileId })
  if (error) console.warn('Could not increment download count:', error.message)
}

/**
 * Delete a file metadata record from the database.
 */
export async function deleteFileRecord(fileId) {
  const { error } = await supabase.from('files').delete().eq('id', fileId)
  if (error) throw error
}
