import Link from 'next/link'
import { ArrowRight, Bot, Plug, Search, MapPin, CalendarDays, CloudSun } from 'lucide-react'
import { Footer } from '@/components/Footer'
import { CopyField } from './copy-field'

export const metadata = {
  title: 'Tripnest for AI agents (MCP) | Tripnest',
  description: 'Connect Claude, ChatGPT, Cursor or any MCP client to Tripnest: search any place, read a city guide and plan trips. Free, read-only, no key.',
}

const URL = 'https://tripnest-app-tawny.vercel.app/api/mcp'

const TOOLS = [
  { icon: Search, name: 'search_places', text: 'Find any city, town or island, with coordinates.' },
  { icon: CloudSun, name: 'city_guide', text: 'A short description and the 7-day weather.' },
  { icon: MapPin, name: 'find_nearby', text: 'Sights, food, cafés, hotels, nature, nightlife, shops.' },
  { icon: CalendarDays, name: 'plan_trip', text: 'A day-by-day plan with real places and the weather.' },
]

const CLIENTS = [
  { name: 'Claude', steps: 'Settings → Connectors → Add custom connector → paste the URL.' },
  { name: 'ChatGPT', steps: 'Connector settings → add a custom MCP connector (developer mode) → paste the URL.' },
  { name: 'Cursor, Claude Code, VS Code', steps: 'Add it as an HTTP MCP server:' },
]

const CONFIG = `{
  "mcpServers": {
    "tripnest": { "type": "http", "url": "${URL}" }
  }
}`

export default function Developers() {
  return (
    <div className="pb-10">
      <section className="pt-12 md:pt-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1 text-sm text-ink/70">
          <Bot className="h-4 w-4" /> For AI agents
        </span>
        <h1 className="mt-6 max-w-3xl font-display text-[clamp(2.4rem,5.5vw,4.2rem)] leading-[1.03] text-ink">
          Let your AI plan the trip. <em className="text-blue-500">With real places.</em>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink/70">
          Tripnest is an MCP server. Connect it once and your assistant can search any place on Earth and plan days around it. Free, read-only, no key.
        </p>
        <div className="mt-8 max-w-2xl">
          <CopyField value={URL} />
        </div>
      </section>

      <section className="mt-14 grid gap-3 sm:grid-cols-2">
        {TOOLS.map(({ icon: Icon, name, text }) => (
          <div key={name} className="rounded-[24px] border border-ink/10 bg-white p-6">
            <Icon className="h-5 w-5 text-blue-500" />
            <p className="mt-3 font-mono text-[15px] font-semibold text-ink">{name}</p>
            <p className="mt-1 text-ink/65">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-14 rounded-[28px] border border-ink/10 bg-white p-7 md:p-10">
        <h2 className="flex items-center gap-2 font-display text-3xl text-ink"><Plug className="h-6 w-6 text-blue-500" /> Connect in a minute</h2>
        <ul className="mt-6 space-y-5">
          {CLIENTS.map((c) => (
            <li key={c.name}>
              <p className="font-semibold text-ink">{c.name}</p>
              <p className="text-ink/65">{c.steps}</p>
            </li>
          ))}
        </ul>
        <pre className="mt-4 overflow-x-auto rounded-2xl bg-ink p-5 text-[13px] leading-relaxed text-white/90"><code>{CONFIG}</code></pre>
        <p className="mt-6 text-ink/65">
          Then ask: <span className="text-ink">&ldquo;Plan 3 days in Lisbon with Tripnest.&rdquo;</span>
        </p>
        <Link href="/plan" className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">
          See an agent use these tools live <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <Footer />
    </div>
  )
}
