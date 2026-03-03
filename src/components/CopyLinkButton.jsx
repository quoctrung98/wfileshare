import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export default function CopyLinkButton({ fileId }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async (e) => {
    e.stopPropagation()
    const url = `${window.location.origin}/f/${fileId}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // Fallback for HTTP or older browsers
      const ta = document.createElement('textarea')
      ta.value = url
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={handleCopy}
      title="Copy shareable link"
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium',
        'transition-colors duration-150',
        copied
          ? 'bg-green-100 text-green-700'
          : 'bg-slate-100 text-slate-600 hover:bg-brand-100 hover:text-brand-700',
      ].join(' ')}
    >
      {copied
        ? <Check className="w-3.5 h-3.5" />
        : <Copy className="w-3.5 h-3.5" />
      }
      {copied ? 'Copied!' : 'Copy link'}
    </button>
  )
}
