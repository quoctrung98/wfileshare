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
 * Supabase's new sb_publishable_* key format embeds a standard JWT.
 * The SDK v2.49 passes the full string as the Bearer token, causing
 * "JWS Protected Header is invalid". We extract the embedded JWT.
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

// ─── Auth helpers ──────────────────────────────────────────────────────────────

export const signInWithGoogle = () =>
  supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  })

export const signOut = () => supabase.auth.signOut()

// ─── Storage helpers ───────────────────────────────────────────────────────────

export function buildStorageKey(fileId, filename) {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '_')
  return `uploads/${fileId}/${safe}`
}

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

export function getPublicUrl(storageKey) {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storageKey)
  return data.publicUrl
}

export async function deleteFromStorage(storageKey) {
  const { error } = await supabase.storage.from(BUCKET).remove([storageKey])
  if (error) throw error
}

// ─── File DB helpers ───────────────────────────────────────────────────────────

export async function insertFileRecord({ id, name, storageKey, mimeType, sizeBytes, userId, isCompressed = false }) {
  const { data, error } = await supabase
    .from('files')
    .insert({
      id,
      name,
      storage_key:   storageKey,
      mime_type:     mimeType || 'application/octet-stream',
      size_bytes:    sizeBytes,
      user_id:       userId,
      is_compressed: isCompressed,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function fetchAllFiles(userId) {
  let query = supabase.from('files').select('*').order('created_at', { ascending: false })
  if (userId) query = query.eq('user_id', userId)
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function fetchFileById(fileId) {
  const { data, error } = await supabase
    .from('files').select('*').eq('id', fileId).single()
  if (error) throw error
  return data
}

export async function incrementDownloadCount(fileId) {
  const { error } = await supabase.rpc('increment_download_count', { file_id: fileId })
  if (error) console.warn('Could not increment download count:', error.message)
}

export async function deleteFileRecord(fileId) {
  const { error } = await supabase.from('files').delete().eq('id', fileId)
  if (error) throw error
}

// ─── Profile helpers ───────────────────────────────────────────────────────────

export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles').select('*').eq('id', userId).single()
  if (error) throw error
  return data
}

/** Search users by email or name (excludes self) */
export async function searchProfiles(query, currentUserId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .or(`email.ilike.%${query}%,full_name.ilike.%${query}%`)
    .neq('id', currentUserId)
    .limit(10)
  if (error) throw error
  return data
}

// ─── Friendship helpers ────────────────────────────────────────────────────────

/** Returns all friendships (pending + accepted) for the current user, with profile data */
export async function fetchFriendships(userId) {
  const { data, error } = await supabase
    .from('friendships')
    .select(`
      *,
      requester:requester_id(id, email, full_name, avatar_url),
      addressee:addressee_id(id, email, full_name, avatar_url)
    `)
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function sendFriendRequest(requesterId, addresseeId) {
  const { data, error } = await supabase
    .from('friendships')
    .insert({ requester_id: requesterId, addressee_id: addresseeId })
    .select(`*, requester:requester_id(id,email,full_name,avatar_url), addressee:addressee_id(id,email,full_name,avatar_url)`)
    .single()
  if (error) throw error
  return data
}

export async function acceptFriendRequest(friendshipId) {
  const { data, error } = await supabase
    .from('friendships')
    .update({ status: 'accepted' })
    .eq('id', friendshipId)
    .select(`*, requester:requester_id(id,email,full_name,avatar_url), addressee:addressee_id(id,email,full_name,avatar_url)`)
    .single()
  if (error) throw error
  return data
}

export async function declineFriendRequest(friendshipId) {
  const { error } = await supabase.from('friendships').delete().eq('id', friendshipId)
  if (error) throw error
}

// ─── Message helpers ───────────────────────────────────────────────────────────

/** Fetch all messages between two users, ordered by time */
export async function fetchMessages(userId, friendId) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(
      `and(sender_id.eq.${userId},receiver_id.eq.${friendId}),` +
      `and(sender_id.eq.${friendId},receiver_id.eq.${userId})`
    )
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function sendMessage(senderId, receiverId, content) {
  const { data, error } = await supabase
    .from('messages')
    .insert({ sender_id: senderId, receiver_id: receiverId, content })
    .select()
    .single()
  if (error) throw error
  return data
}

/** Mark all messages from a specific sender as read */
export async function markMessagesAsRead(senderId, receiverId) {
  const { error } = await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('sender_id', senderId)
    .eq('receiver_id', receiverId)
    .is('read_at', null)
  if (error) console.warn('Could not mark messages as read:', error.message)
}

/** Count total unread messages for a user */
export async function fetchUnreadCount(userId) {
  const { count, error } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('receiver_id', userId)
    .is('read_at', null)
  if (error) return 0
  return count ?? 0
}

/** Fetch the last message for each friend conversation */
export async function fetchLastMessages(userId, friendIds) {
  if (!friendIds.length) return {}
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(
      friendIds.map(fid =>
        `and(sender_id.eq.${userId},receiver_id.eq.${fid}),` +
        `and(sender_id.eq.${fid},receiver_id.eq.${userId})`
      ).join(',')
    )
    .order('created_at', { ascending: false })
  if (error) return {}
  // Group by conversation: take the first (latest) for each friend
  const map = {}
  for (const msg of (data || [])) {
    const friendId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id
    if (!map[friendId]) map[friendId] = msg
  }
  return map
}
