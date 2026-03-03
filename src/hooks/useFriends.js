import { useState, useEffect, useCallback } from 'react'
import { supabase, fetchFriendships, sendFriendRequest, acceptFriendRequest, declineFriendRequest } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'

/**
 * Returns processed friendship data for the current user.
 * - friends:          accepted friendships (with the other person's profile)
 * - sentRequests:     pending requests the current user sent
 * - receivedRequests: pending requests the current user received
 */
export function useFriends() {
  const { user } = useAuth()
  const [friends,           setFriends]           = useState([])
  const [sentRequests,      setSentRequests]      = useState([])
  const [receivedRequests,  setReceivedRequests]  = useState([])
  const [loading,           setLoading]           = useState(true)
  const [error,             setError]             = useState(null)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchFriendships(user.id)
      processFriendships(data, user.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user])

  function processFriendships(data, userId) {
    const accepted  = []
    const sent      = []
    const received  = []

    for (const f of data) {
      // The "other" person in the friendship
      const other = f.requester_id === userId ? f.addressee : f.requester
      const entry = { ...f, other }

      if (f.status === 'accepted') {
        accepted.push(entry)
      } else if (f.status === 'pending') {
        if (f.requester_id === userId) sent.push(entry)
        else received.push(entry)
      }
    }

    setFriends(accepted)
    setSentRequests(sent)
    setReceivedRequests(received)
  }

  useEffect(() => { load() }, [load])

  // Realtime: listen for friendship changes
  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel('friendships-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'friendships',
        filter: `requester_id=eq.${user.id}`,
      }, () => load())
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'friendships',
        filter: `addressee_id=eq.${user.id}`,
      }, () => load())
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user, load])

  const sendRequest = useCallback(async (addresseeId) => {
    const data = await sendFriendRequest(user.id, addresseeId)
    setSentRequests(prev => [...prev, { ...data, other: data.addressee }])
    return data
  }, [user])

  const acceptRequest = useCallback(async (friendshipId) => {
    const data = await acceptFriendRequest(friendshipId)
    setReceivedRequests(prev => prev.filter(r => r.id !== friendshipId))
    setFriends(prev => [...prev, { ...data, other: data.requester }])
  }, [])

  const declineRequest = useCallback(async (friendshipId) => {
    await declineFriendRequest(friendshipId)
    setReceivedRequests(prev => prev.filter(r => r.id !== friendshipId))
    setSentRequests(prev => prev.filter(r => r.id !== friendshipId))
  }, [])

  const removeFriend = useCallback(async (friendshipId) => {
    await declineFriendRequest(friendshipId) // uses delete
    setFriends(prev => prev.filter(f => f.id !== friendshipId))
  }, [])

  return {
    friends,
    sentRequests,
    receivedRequests,
    loading,
    error,
    reload: load,
    sendRequest,
    acceptRequest,
    declineRequest,
    removeFriend,
  }
}
