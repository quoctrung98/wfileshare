import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase, fetchMessages, sendMessage as _sendMessage, markMessagesAsRead } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'

/**
 * Manages messages for a single conversation.
 * Subscribes to Supabase Realtime to receive messages instantly.
 */
export function useChat(friendId) {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [sending,  setSending]  = useState(false)
  const [error,    setError]    = useState(null)
  const channelRef = useRef(null)

  const load = useCallback(async () => {
    if (!user || !friendId) return
    setLoading(true)
    try {
      const data = await fetchMessages(user.id, friendId)
      setMessages(data)
      // Mark messages from the friend as read
      await markMessagesAsRead(friendId, user.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user, friendId])

  useEffect(() => { load() }, [load])

  // Subscribe to realtime new messages for this conversation
  useEffect(() => {
    if (!user || !friendId) return

    // Clean up previous channel
    if (channelRef.current) supabase.removeChannel(channelRef.current)

    const channel = supabase
      .channel(`chat-${[user.id, friendId].sort().join('-')}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `receiver_id=eq.${user.id}`,
      }, async (payload) => {
        const msg = payload.new
        // Only handle messages from this specific friend
        if (msg.sender_id !== friendId) return
        setMessages(prev => {
          // Avoid duplicates
          if (prev.some(m => m.id === msg.id)) return prev
          return [...prev, msg]
        })
        // Mark as read immediately since we're viewing this chat
        await markMessagesAsRead(friendId, user.id)
      })
      .subscribe()

    channelRef.current = channel
    return () => {
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [user, friendId])

  const sendMessage = useCallback(async (content) => {
    if (!content.trim() || !user || !friendId) return
    setSending(true)

    // Optimistic insert
    const optimistic = {
      id:          crypto.randomUUID(),
      sender_id:   user.id,
      receiver_id: friendId,
      content:     content.trim(),
      created_at:  new Date().toISOString(),
      read_at:     null,
      _pending:    true,
    }
    setMessages(prev => [...prev, optimistic])

    try {
      const saved = await _sendMessage(user.id, friendId, content.trim())
      // Replace optimistic message with real one
      setMessages(prev => prev.map(m => m.id === optimistic.id ? saved : m))
    } catch (err) {
      // Remove optimistic on failure
      setMessages(prev => prev.filter(m => m.id !== optimistic.id))
      setError(err.message)
    } finally {
      setSending(false)
    }
  }, [user, friendId])

  return { messages, loading, sending, error, sendMessage }
}
