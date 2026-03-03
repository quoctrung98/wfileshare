import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Send, ArrowLeft, MessageCircle, Users, Loader2,
  CheckCheck, Check,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useFriends } from '../hooks/useFriends.js'
import { useChat } from '../hooks/useChat.js'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Avatar({ profile, size = 9 }) {
  const initials = (profile?.full_name || profile?.email || '?')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  if (profile?.avatar_url) {
    return <img src={profile.avatar_url} alt={profile.full_name}
      className={`w-${size} h-${size} rounded-full object-cover flex-shrink-0`} />
  }
  return (
    <div className={`w-${size} h-${size} rounded-full bg-brand-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
      {initials}
    </div>
  )
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

function formatDay(iso) {
  const d = new Date(iso)
  const today = new Date()
  if (d.toDateString() === today.toDateString()) return 'Hôm nay'
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) return 'Hôm qua'
  return d.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })
}

// ─── Friend list sidebar ───────────────────────────────────────────────────────

function FriendList({ friends, activeFriendId, loading }) {
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-slate-300" />
      </div>
    )
  }

  if (friends.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Users className="w-10 h-10 text-slate-200" />
        <p className="text-sm text-slate-400">Chưa có bạn bè nào</p>
        <Link to="/friends"
          className="text-xs text-brand-600 hover:underline font-medium">
          Thêm bạn bè →
        </Link>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {friends.map(f => {
        const isActive = f.other?.id === activeFriendId
        return (
          <Link
            key={f.id}
            to={`/chat/${f.other?.id}`}
            className={[
              'flex items-center gap-3 px-4 py-3 transition-colors',
              isActive
                ? 'bg-brand-50 border-r-2 border-brand-500'
                : 'hover:bg-slate-50',
            ].join(' ')}
          >
            <Avatar profile={f.other} size={10} />
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold truncate ${isActive ? 'text-brand-700' : 'text-slate-800'}`}>
                {f.other?.full_name}
              </p>
              <p className="text-xs text-slate-400 truncate">{f.other?.email}</p>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

// ─── Message bubble ────────────────────────────────────────────────────────────

function MessageBubble({ msg, isOwn, showAvatar, friendProfile }) {
  return (
    <div className={`flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Friend avatar */}
      {!isOwn && (
        <div className="w-7 flex-shrink-0">
          {showAvatar && <Avatar profile={friendProfile} size={7} />}
        </div>
      )}
      <div className={`max-w-[72%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}>
        <div className={[
          'px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed break-words',
          isOwn
            ? 'bg-brand-600 text-white rounded-br-sm'
            : 'bg-white text-slate-800 border border-slate-100 shadow-sm rounded-bl-sm',
          msg._pending ? 'opacity-60' : '',
        ].join(' ')}>
          {msg.content}
        </div>
        <div className={`flex items-center gap-1 text-[11px] text-slate-400 px-1 ${isOwn ? 'flex-row-reverse' : ''}`}>
          <span>{formatTime(msg.created_at)}</span>
          {isOwn && (
            msg._pending
              ? <Check className="w-3 h-3" />
              : msg.read_at
                ? <CheckCheck className="w-3 h-3 text-brand-400" />
                : <CheckCheck className="w-3 h-3" />
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Chat window ───────────────────────────────────────────────────────────────

function ChatWindow({ friendProfile }) {
  const { user } = useAuth()
  const { friendId } = useParams()
  const { messages, loading, sending, sendMessage } = useChat(friendId)
  const [text, setText] = useState('')
  const bottomRef = useRef(null)

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    sendMessage(text)
    setText('')
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-slate-300" />
      </div>
    )
  }

  // Group messages by day
  const grouped = []
  let lastDay = null
  for (const msg of messages) {
    const day = formatDay(msg.created_at)
    if (day !== lastDay) { grouped.push({ type: 'day', label: day }); lastDay = day }
    grouped.push({ type: 'msg', msg })
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2 bg-slate-50">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-slate-200" />
            </div>
            <p className="text-sm text-slate-400">
              Chưa có tin nhắn nào. Hãy bắt đầu trò chuyện!
            </p>
          </div>
        )}
        {grouped.map((item, i) =>
          item.type === 'day' ? (
            <div key={`day-${i}`} className="flex items-center gap-3 py-2">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs text-slate-400 font-medium">{item.label}</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>
          ) : (
            <MessageBubble
              key={item.msg.id}
              msg={item.msg}
              isOwn={item.msg.sender_id === user.id}
              showAvatar={item.msg.sender_id !== user.id}
              friendProfile={friendProfile}
            />
          )
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex-shrink-0 flex items-end gap-2 px-4 py-3 bg-white border-t border-slate-100"
      >
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e) } }}
          placeholder="Nhập tin nhắn..."
          rows={1}
          className="flex-1 resize-none rounded-2xl border border-slate-200 px-4 py-2.5 text-sm
                     focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-300
                     max-h-32 overflow-y-auto transition"
          style={{ lineHeight: '1.5' }}
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="w-10 h-10 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40
                     flex items-center justify-center text-white transition-all active:scale-95 flex-shrink-0"
        >
          {sending
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Send className="w-4 h-4" />
          }
        </button>
      </form>
    </div>
  )
}

// ─── Main ChatPage ─────────────────────────────────────────────────────────────

export default function ChatPage() {
  const { friendId } = useParams()
  const navigate     = useNavigate()
  const { friends, loading } = useFriends()

  // Find the profile of the active friend
  const activeFriend = friends.find(f => f.other?.id === friendId)

  return (
    <div className="flex h-full">
      {/* ── Friend list panel (hidden on mobile when a chat is open) ── */}
      <div className={[
        'flex flex-col border-r border-slate-200 bg-white flex-shrink-0',
        'w-full sm:w-72',
        friendId ? 'hidden sm:flex' : 'flex',
      ].join(' ')}>
        {/* Panel header */}
        <div className="px-4 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Tin nhắn</h2>
          <p className="text-xs text-slate-400 mt-0.5">{friends.length} bạn bè</p>
        </div>
        <FriendList
          friends={friends}
          activeFriendId={friendId}
          loading={loading}
        />
      </div>

      {/* ── Chat window ── */}
      {friendId ? (
        <div className={[
          'flex-1 flex flex-col min-w-0 min-h-0',
          friendId ? 'flex' : 'hidden sm:flex',
        ].join(' ')}>
          {/* Chat header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-100 flex-shrink-0">
            <button
              onClick={() => navigate('/chat')}
              className="sm:hidden p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            {activeFriend && <Avatar profile={activeFriend.other} size={9} />}
            <div className="min-w-0">
              <p className="font-semibold text-slate-800 text-sm truncate">
                {activeFriend?.other?.full_name ?? '…'}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {activeFriend?.other?.email}
              </p>
            </div>
          </div>

          <ChatWindow friendProfile={activeFriend?.other} />
        </div>
      ) : (
        // Empty state when no friend selected (desktop only)
        <div className="hidden sm:flex flex-1 items-center justify-center flex-col gap-4 text-center bg-slate-50">
          <div className="w-20 h-20 rounded-3xl bg-white border border-slate-100 shadow-sm flex items-center justify-center">
            <MessageCircle className="w-10 h-10 text-slate-200" />
          </div>
          <div>
            <p className="font-semibold text-slate-600">Chọn một cuộc trò chuyện</p>
            <p className="text-sm text-slate-400 mt-1">Hoặc tìm bạn bè để bắt đầu chat</p>
          </div>
          <Link to="/friends"
            className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors">
            Tìm bạn bè
          </Link>
        </div>
      )}
    </div>
  )
}
