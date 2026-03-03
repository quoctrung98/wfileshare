import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, UserPlus, MessageCircle, UserX, Check, X,
  Clock, Users, Loader2, UserCheck,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useFriends } from '../hooks/useFriends.js'
import { searchProfiles } from '../lib/supabase.js'

function Avatar({ profile, size = 10 }) {
  const initials = (profile?.full_name || profile?.email || '?')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  if (profile?.avatar_url) {
    return (
      <img src={profile.avatar_url} alt={profile?.full_name}
        className={`w-${size} h-${size} rounded-full object-cover`} />
    )
  }
  return (
    <div className={`w-${size} h-${size} rounded-full bg-brand-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
      {initials}
    </div>
  )
}

function SectionTitle({ icon: Icon, label, count }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <Icon className="w-4 h-4 text-slate-400" />
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">{label}</h2>
      {count > 0 && (
        <span className="ml-auto bg-brand-100 text-brand-700 text-xs font-bold px-2 py-0.5 rounded-full">
          {count}
        </span>
      )}
    </div>
  )
}

export default function FriendsPage() {
  const { user } = useAuth()
  const { friends, sentRequests, receivedRequests, loading, sendRequest, acceptRequest, declineRequest, removeFriend } = useFriends()

  const [query,        setQuery]        = useState('')
  const [results,      setResults]      = useState([])
  const [searching,    setSearching]    = useState(false)
  const [actionLoading, setActionLoading] = useState({}) // { [id]: true }

  // IDs already involved in a friendship (to show proper state)
  const friendIds    = friends.map(f => f.other?.id)
  const sentIds      = sentRequests.map(f => f.addressee_id)
  const receivedIds  = receivedRequests.map(f => f.requester_id)

  const handleSearch = useCallback(async (e) => {
    const q = e.target.value
    setQuery(q)
    if (q.trim().length < 2) { setResults([]); return }
    setSearching(true)
    try {
      const data = await searchProfiles(q.trim(), user.id)
      setResults(data)
    } finally {
      setSearching(false)
    }
  }, [user])

  const withLoading = (id, fn) => async () => {
    setActionLoading(p => ({ ...p, [id]: true }))
    try { await fn() } finally {
      setActionLoading(p => { const n = { ...p }; delete n[id]; return n })
    }
  }

  const SearchResultCard = ({ profile }) => {
    const isFriend   = friendIds.includes(profile.id)
    const isPending  = sentIds.includes(profile.id)
    const isReceived = receivedIds.includes(profile.id)
    const busy       = actionLoading[profile.id]

    return (
      <div className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-slate-100 shadow-sm">
        <Avatar profile={profile} size={10} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-800 text-sm truncate">{profile.full_name}</p>
          <p className="text-xs text-slate-400 truncate">{profile.email}</p>
        </div>
        {isFriend ? (
          <Link to={`/chat/${profile.id}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-600 text-xs font-medium hover:bg-brand-100 transition-colors">
            <MessageCircle className="w-3.5 h-3.5" /> Chat
          </Link>
        ) : isPending ? (
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-medium">
            <Clock className="w-3.5 h-3.5" /> Đã gửi
          </span>
        ) : isReceived ? (
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 text-xs font-medium">
            <UserCheck className="w-3.5 h-3.5" /> Đã nhận yêu cầu
          </span>
        ) : (
          <button
            disabled={busy}
            onClick={withLoading(profile.id, () => sendRequest(profile.id))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 transition-colors disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
            Kết bạn
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Bạn bè</h1>
        <p className="text-sm text-slate-400 mt-1">Tìm và quản lý kết nối của bạn</p>
      </div>

      {/* Search */}
      <div className="space-y-3">
        <SectionTitle icon={Search} label="Tìm người dùng" count={0} />
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={handleSearch}
            placeholder="Tìm theo email hoặc tên..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm
                       focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-300 transition"
          />
          {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />}
        </div>
        {results.length > 0 && (
          <div className="space-y-2">
            {results.map(p => <SearchResultCard key={p.id} profile={p} />)}
          </div>
        )}
        {query.length >= 2 && !searching && results.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-4">Không tìm thấy người dùng nào.</p>
        )}
      </div>

      {/* Received requests */}
      {receivedRequests.length > 0 && (
        <div>
          <SectionTitle icon={UserCheck} label="Lời mời kết bạn" count={receivedRequests.length} />
          <div className="space-y-2">
            {receivedRequests.map(req => (
              <div key={req.id} className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-amber-100 shadow-sm">
                <Avatar profile={req.other} size={10} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm truncate">{req.other?.full_name}</p>
                  <p className="text-xs text-slate-400 truncate">{req.other?.email}</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={withLoading(req.id + '_a', () => acceptRequest(req.id))}
                    disabled={actionLoading[req.id + '_a']}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 transition-colors disabled:opacity-50"
                  >
                    {actionLoading[req.id + '_a'] ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                    Chấp nhận
                  </button>
                  <button
                    onClick={withLoading(req.id + '_d', () => declineRequest(req.id))}
                    disabled={actionLoading[req.id + '_d']}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-medium hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
                  >
                    {actionLoading[req.id + '_d'] ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sent requests */}
      {sentRequests.length > 0 && (
        <div>
          <SectionTitle icon={Clock} label="Đã gửi lời mời" count={sentRequests.length} />
          <div className="space-y-2">
            {sentRequests.map(req => (
              <div key={req.id} className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-slate-100 shadow-sm">
                <Avatar profile={req.other} size={10} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm truncate">{req.other?.full_name}</p>
                  <p className="text-xs text-slate-400 truncate">{req.other?.email}</p>
                </div>
                <button
                  onClick={withLoading(req.id, () => declineRequest(req.id))}
                  disabled={actionLoading[req.id]}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-medium hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <X className="w-3 h-3" /> Hủy
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Friends list */}
      <div>
        <SectionTitle icon={Users} label="Bạn bè" count={friends.length} />
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
          </div>
        ) : friends.length === 0 ? (
          <div className="text-center py-10">
            <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-sm text-slate-400">Chưa có bạn bè nào. Hãy tìm và kết bạn!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {friends.map(f => (
              <div key={f.id} className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-slate-100 shadow-sm">
                <Avatar profile={f.other} size={10} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm truncate">{f.other?.full_name}</p>
                  <p className="text-xs text-slate-400 truncate">{f.other?.email}</p>
                </div>
                <div className="flex gap-1.5">
                  <Link to={`/chat/${f.other?.id}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-600 text-xs font-medium hover:bg-brand-100 transition-colors">
                    <MessageCircle className="w-3.5 h-3.5" /> Chat
                  </Link>
                  <button
                    onClick={withLoading(f.id, () => removeFriend(f.id))}
                    disabled={actionLoading[f.id]}
                    className="p-1.5 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    title="Hủy kết bạn"
                  >
                    {actionLoading[f.id] ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserX className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
