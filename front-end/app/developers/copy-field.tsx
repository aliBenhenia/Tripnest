'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-ink/10 bg-white p-2 pl-4">
      <code className="min-w-0 flex-1 truncate font-mono text-[14px] text-ink">{value}</code>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          } catch { /* clipboard blocked */ }
        }}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-white"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? 'Copied' : 'Copy URL'}
      </button>
    </div>
  )
}
