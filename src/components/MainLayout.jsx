import { NavLink, useNavigate } from 'react-router-dom'
import { Share2, Files, MessageCircle, Users, LogOut, ChevronRight } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext.jsx'

function Avatar({ profile, size = 8 }) {
  const initials = (profile?.full_name || profile?.email || '?')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt={profile.full_name}
        className={`w-${size} h-${size} rounded-full object-cover ring-2 ring-white`}
      />
    )
  }
  return (
    <div className={`w-${size} h-${size} rounded-full bg-brand-500 flex items-center justify-center text-white text-xs font-bold ring-2 ring-white`}>
      {initials}
    </div>
  )
}

const NAV = [
  { to: '/',        icon: Files,          label: 'Files'   },
  { to: '/chat',    icon: MessageCircle,  label: 'Chat'    },
  { to: '/friends', icon: Users,          label: 'Friends' },
]

// Desktop sidebar nav item
function SideNavItem({ to, icon: Icon, label, exact }) {
  return (
    <NavLink
      to={to}
      end={exact}
      className={({ isActive }) => [
        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
        isActive
          ? 'bg-brand-50 text-brand-700'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800',
      ].join(' ')}
    >
      {({ isActive }) => (
        <>
          <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-brand-500' : ''}`} />
          <span>{label}</span>
          {isActive && <ChevronRight className="w-4 h-4 ml-auto text-brand-400" />}
        </>
      )}
    </NavLink>
  )
}

// Mobile bottom nav item
function BottomNavItem({ to, icon: Icon, label, exact }) {
  return (
    <NavLink
      to={to}
      end={exact}
      className={({ isActive }) => [
        'flex flex-col items-center gap-0.5 px-4 py-2 text-xs font-medium transition-colors',
        isActive ? 'text-brand-600' : 'text-slate-500',
      ].join(' ')}
    >
      {({ isActive }) => (
        <>
          <Icon className={`w-5 h-5 ${isActive ? 'text-brand-500' : ''}`} />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  )
}

export default function MainLayout({ children }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex flex-col w-60 bg-white border-r border-slate-200 flex-shrink-0">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-4 py-5 border-b border-slate-100">
          <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center flex-shrink-0">
            <Share2 className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-slate-800 text-base tracking-tight">WFileShare</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.map(({ to, icon, label }) => (
            <SideNavItem key={to} to={to} icon={icon} label={label} exact={to === '/'} />
          ))}
        </nav>

        {/* User profile */}
        <div className="border-t border-slate-100 p-3">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 transition-colors">
            <Avatar profile={profile} size={8} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">
                {profile?.full_name || 'Loading…'}
              </p>
              <p className="text-xs text-slate-400 truncate">{profile?.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 flex-shrink-0">
          <Share2 className="w-5 h-5 text-brand-500" />
          <span className="font-bold text-slate-800">WFileShare</span>
          <div className="ml-auto flex items-center gap-2">
            <Avatar profile={profile} size={8} />
            <button onClick={handleSignOut} className="p-1.5 text-slate-400 hover:text-red-500 transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto pb-16 lg:pb-0">
          {children}
        </main>

        {/* ── Mobile Bottom Navigation ── */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around z-20">
          {NAV.map(({ to, icon, label }) => (
            <BottomNavItem key={to} to={to} icon={icon} label={label} exact={to === '/'} />
          ))}
        </nav>
      </div>
    </div>
  )
}
