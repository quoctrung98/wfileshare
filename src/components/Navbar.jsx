import { Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Navbar() {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <Share2 className="text-brand-500 w-5 h-5" />
          <span className="text-lg font-bold text-slate-800 tracking-tight">
            WFileShare
          </span>
        </Link>
        <span className="ml-auto text-xs text-slate-400 hidden sm:block">
          Free · No signup · Instant links
        </span>
      </div>
    </header>
  )
}
