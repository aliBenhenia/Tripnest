'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, ArrowRight } from 'lucide-react'

/** "Describe your trip" box that opens the AI planner. */
export function AskAI() {
  const router = useRouter()
  const [q, setQ] = useState('')
  const go = () => router.push(q.trim().length > 1 ? `/plan?q=${encodeURIComponent(q.trim())}` : '/plan')
  return (
    <form onSubmit={(e) => { e.preventDefault(); go() }} className="mt-3 flex items-center gap-2 rounded-full border border-dashed border-ink/20 bg-white/70 p-1.5 pl-4">
      <Sparkles className="h-4 w-4 shrink-0 text-blue-500" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        maxLength={300}
        placeholder="Or describe it: 3 days in Rome, food and history"
        aria-label="Describe your trip for the AI planner"
        className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink/45"
      />
      <button type="submit" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600">
        Plan with AI <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  )
}
