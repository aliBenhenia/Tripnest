'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowUp, Check, ChevronDown, Clock, Copy, Footprints, Loader2, MapPin, Navigation, RotateCcw, Share2, Sparkles,
  CloudRain, Umbrella, Wand2, Terminal,
} from 'lucide-react'
import { Footer } from '@/components/Footer'
import { CATEGORIES, weatherLabel, type Place } from '@/lib/places'
import { askAgent, planAsText, type TripPlan, type PlanStop } from '@/lib/agent'

const PlacesMap = dynamic(() => import('@/components/PlacesMap'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-[24px] bg-sand-100" />,
})

const EXAMPLES = [
  '3 days in Lisbon, food and history',
  'Weekend in Marrakech with kids',
  '4 days in Tokyo, relaxed, love cafés',
  '2 days in Istanbul, cheap, some nightlife',
]
const TWEAKS = ['Make day 1 more relaxed', 'Add a park or a beach', 'More food spots', 'Add one more day']
const STORE = 'tripnest:ai-plan'

type Step = { text: string; call?: string }

function PlanPage() {
  const params = useSearchParams()
  const [input, setInput] = useState('')
  const [tweak, setTweak] = useState('')
  const [plan, setPlan] = useState<TripPlan | null>(null)
  const [steps, setSteps] = useState<Step[]>([])
  const [trace, setTrace] = useState<Step[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [day, setDay] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const started = useRef(false)
  const abort = useRef<AbortController | null>(null)
  const live = useRef<Step[]>([])

  // Keep the last plan, so a reload or a later visit shows it again.
  useEffect(() => {
    const q = params.get('q')
    if (q && !started.current) {
      started.current = true
      setInput(q)
      run(q, null)
      return
    }
    try {
      const saved = localStorage.getItem(STORE)
      if (saved) setPlan(JSON.parse(saved))
    } catch { /* storage off */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function run(message: string, current: TripPlan | null) {
    const text = message.trim()
    if (text.length < 2 || busy) return
    abort.current?.abort()
    abort.current = new AbortController()
    setBusy(true)
    setError('')
    setSteps([])
    live.current = []
    let got: TripPlan | null = null
    try {
      await askAgent(text, current, (e) => {
        if (e.type === 'step') { live.current = [...live.current, { text: e.text, call: e.call }]; setSteps(live.current) }
        else if (e.type === 'say') setError(e.text)
        else if (e.type === 'plan') got = e.plan
      }, abort.current.signal)
      if (got) {
        const p: TripPlan = got
        setPlan(p)
        setTrace(live.current)
        setDay(0)
        setSelected(null)
        setTweak('')
        try { localStorage.setItem(STORE, JSON.stringify(p)) } catch { /* storage full */ }
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    abort.current?.abort()
    setPlan(null)
    setSteps([])
    setTrace([])
    setError('')
    setInput('')
    try { localStorage.removeItem(STORE) } catch { /* ignore */ }
  }

  async function share() {
    if (!plan) return
    const text = planAsText(plan)
    try {
      if (navigator.share) await navigator.share({ title: plan.title, text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      }
    } catch { /* closed */ }
  }

  async function copy() {
    if (!plan) return
    try {
      await navigator.clipboard.writeText(planAsText(plan))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* blocked */ }
  }

  /* ---------- first screen ---------- */
  if (!plan) {
    return (
      <div className="pb-10">
        <section className="mx-auto max-w-3xl pt-10 text-center md:pt-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1 text-sm text-ink/70">
            <Sparkles className="h-4 w-4 text-blue-500" /> Plan with AI · free
          </span>
          <h1 className="mt-5 font-display text-[clamp(2.4rem,6vw,4.2rem)] leading-[1.03] text-ink">
            Describe your trip.<br /><em className="text-blue-500">Get a real plan.</em>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ink/65">
            Real places from the map, days grouped by area so you walk less, and indoor plans on rainy days.
          </p>

          <form
            onSubmit={(e) => { e.preventDefault(); run(input, null) }}
            className="mt-8 rounded-[28px] border border-ink/10 bg-white p-2 text-left shadow-sm focus-within:border-ink/30"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(input, null) } }}
              rows={2}
              maxLength={500}
              placeholder="e.g. 4 days in Rome with my partner, food and history, not too rushed"
              className="w-full resize-none bg-transparent px-4 pt-3 text-[17px] text-ink outline-none placeholder:text-ink/40"
              aria-label="Describe your trip"
            />
            <div className="flex items-center justify-between gap-2 px-2 pb-1">
              <span className="pl-2 text-xs text-ink/40">Any city in the world · any language</span>
              <button
                type="submit"
                disabled={busy || input.trim().length < 2}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                {busy ? 'Planning…' : 'Plan my trip'}
              </button>
            </div>
          </form>

          {!busy && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {EXAMPLES.map((x) => (
                <button key={x} onClick={() => { setInput(x); run(x, null) }} className="rounded-full border border-ink/10 bg-white px-3.5 py-1.5 text-sm text-ink/70 hover:border-ink/30 hover:text-ink">
                  {x}
                </button>
              ))}
            </div>
          )}

          {busy && <Progress steps={steps} />}
          {error && !busy && <p className="mx-auto mt-6 max-w-xl rounded-2xl bg-blue-50 px-4 py-3 text-sm text-blue-900">{error}</p>}
        </section>

        {!busy && (
          <section className="mx-auto mt-16 grid max-w-4xl gap-3 sm:grid-cols-3">
            {[
              { icon: MapPin, t: 'Only real places', d: 'Every stop is checked on OpenStreetMap. Nothing invented, nothing sponsored.' },
              { icon: Footprints, t: 'Walk less', d: 'Each day stays in one area, in walking order, with a route you can open in Maps.' },
              { icon: Umbrella, t: 'Weather-aware', d: 'Rain on Tuesday? Parks move to a dry day and you get a packing list.' },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-[24px] border border-ink/10 bg-white p-5">
                <Icon className="h-5 w-5 text-blue-500" />
                <p className="mt-3 font-semibold text-ink">{t}</p>
                <p className="mt-1 text-sm text-ink/60">{d}</p>
              </div>
            ))}
          </section>
        )}
        <Footer />
      </div>
    )
  }

  /* ---------- the plan ---------- */
  const d = plan.days[Math.min(day, plan.days.length - 1)]
  const sky = (code: number) => weatherLabel(code)

  return (
    <div className="pb-32">
      <section className="relative mt-6 overflow-hidden rounded-[32px] bg-ink text-white">
        {plan.photo && <img src={plan.photo} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/20" />
        <div className="relative p-6 md:p-10">
          <div className="flex flex-wrap items-center gap-2 text-sm text-white/70">
            <Sparkles className="h-4 w-4" /> Your plan
            <span>·</span>
            <a href={plan.place.url} className="inline-flex items-center gap-1 underline-offset-4 hover:underline"><MapPin className="h-3.5 w-3.5" />{plan.place.name}{plan.place.country ? `, ${plan.place.country}` : ''}</a>
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-[clamp(2rem,5vw,3.4rem)] leading-[1.05]">{plan.title}</h1>
          {plan.summary && <p className="mt-3 max-w-2xl text-white/80">{plan.summary}</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={share} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-ink"><Share2 className="h-4 w-4" /> Share</button>
            <button onClick={copy} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur hover:bg-white/25">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Copied' : 'Copy as text'}
            </button>
            <button onClick={reset} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur hover:bg-white/25"><RotateCcw className="h-4 w-4" /> New trip</button>
          </div>
        </div>
      </section>

      {plan.notes.length > 0 && (
        <div className="mt-4 space-y-2">
          {plan.notes.map((n) => (
            <p key={n} className="flex items-start gap-2 rounded-2xl bg-purple-50 px-4 py-3 text-sm text-purple-900"><CloudRain className="mt-0.5 h-4 w-4 shrink-0" />{n}</p>
          ))}
        </div>
      )}

      {/* Day tabs */}
      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
        {plan.days.map((x, i) => (
          <button
            key={x.day}
            onClick={() => { setDay(i); setSelected(null) }}
            className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition ${i === day ? 'border-ink bg-ink text-white' : 'border-ink/10 bg-white text-ink hover:border-ink/30'}`}
          >
            <span className="block text-sm font-semibold">Day {x.day}</span>
            <span className={`block text-xs ${i === day ? 'text-white/70' : 'text-ink/50'}`}>
              {x.weather ? `${sky(x.weather.code).emoji} ${Math.round(x.weather.max)}°${(x.weather.rain ?? 0) >= 40 ? ` · ${x.weather.rain}% rain` : ''}` : `${x.stops.length} stops`}
            </span>
          </button>
        ))}
      </div>

      <section className="mt-4 grid gap-5 lg:grid-cols-[1fr_0.9fr]">
        <div className="rounded-[28px] border border-ink/10 bg-white p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-ink/50">
                Day {d.day}{d.weather ? ` · ${new Date(`${d.weather.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })} · ${sky(d.weather.code).label}, ${Math.round(d.weather.min)}–${Math.round(d.weather.max)}°` : ''}
              </p>
              <h2 className="mt-1 font-display text-2xl text-ink md:text-3xl">{d.theme || `${d.stops.length} stops`}</h2>
            </div>
            {d.mapsUrl && (
              <a href={d.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-white">
                <Navigation className="h-4 w-4" /> Walking route
              </a>
            )}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink/55"><Footprints className="h-4 w-4" /> About {d.walkKm} km on foot all day</p>
          {d.tip && <p className="mt-3 rounded-2xl bg-sand-100 px-4 py-3 text-sm text-ink/80">💡 {d.tip}</p>}

          <ol className="mt-6">
            {d.stops.map((s, i) => (
              <li key={s.id} id={`stop-${s.id}`}>
                {i > 0 && s.walkFromPrevKm != null && (
                  <p className="ml-[27px] border-l-2 border-dashed border-ink/15 py-2 pl-6 text-xs text-ink/45">
                    {s.walkFromPrevKm < 1 ? `${Math.max(1, Math.round(s.walkFromPrevKm * 10)) * 100} m` : `${s.walkFromPrevKm} km`} · {Math.max(2, Math.round((s.walkFromPrevKm / 4.5) * 60))} min walk
                  </p>
                )}
                <Stop stop={s} active={selected === s.id} onClick={() => setSelected(s.id)} />
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="h-[320px] overflow-hidden rounded-[24px] border border-ink/10 lg:h-[440px]">
            <PlacesMap
              key={d.day}
              center={{ lat: plan.place.lat, lon: plan.place.lon }}
              places={d.stops as unknown as Place[]}
              selected={selected}
              onSelect={(id) => { setSelected(id); document.getElementById(`stop-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }}
            />
          </div>

          {plan.packing.length > 0 && (
            <div className="rounded-[24px] border border-ink/10 bg-white p-5">
              <p className="font-semibold text-ink">Pack for this weather</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {plan.packing.map((x) => <li key={x} className="rounded-full bg-sand-100 px-3 py-1 text-sm text-ink/75">{x}</li>)}
              </ul>
            </div>
          )}

          {trace.length > 0 && (
            <details className="group rounded-[24px] border border-ink/10 bg-white p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-ink">
                <span className="inline-flex items-center gap-2"><Terminal className="h-4 w-4" /> How the agent planned this</span>
                <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <ol className="mt-4 space-y-2">
                {trace.map((t, i) => (
                  <li key={i} className="text-sm">
                    <span className="text-ink/75">{t.text}</span>
                    {t.call && <code className="mt-0.5 block font-mono text-xs text-blue-600">{t.call}</code>}
                  </li>
                ))}
              </ol>
              <Link href="/developers" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline">Use these tools from your own AI →</Link>
            </details>
          )}
          <p className="px-1 text-xs text-ink/40">Opening hours change: check before you go. Places from OpenStreetMap, weather from Open-Meteo.</p>
        </div>
      </section>

      {/* Change the plan by asking */}
      <div className="fixed inset-x-0 bottom-[72px] z-40 pl-3 pr-[72px] md:bottom-4 md:px-3">
        <div className="mx-auto max-w-2xl">
          {busy && <div className="mb-2 rounded-2xl bg-white/95 p-3 shadow-lg backdrop-blur"><Progress steps={steps} compact /></div>}
          {error && !busy && <p className="mb-2 rounded-2xl bg-blue-50 px-4 py-2 text-sm text-blue-900 shadow">{error}</p>}
          {!busy && !tweak && (
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
              {TWEAKS.map((x) => (
                <button key={x} onClick={() => run(x, plan)} className="shrink-0 rounded-full border border-ink/10 bg-white/95 px-3 py-1.5 text-xs text-ink/70 shadow-sm backdrop-blur hover:text-ink">{x}</button>
              ))}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); run(tweak, plan) }} className="flex items-center gap-2 rounded-full border border-ink/10 bg-white p-1.5 pl-5 shadow-xl">
            <Sparkles className="h-4 w-4 shrink-0 text-blue-500" />
            <input
              value={tweak}
              onChange={(e) => setTweak(e.target.value)}
              maxLength={300}
              placeholder="Change anything: “swap day 2 for something indoor”"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink/40"
              aria-label="Change the plan"
            />
            <button type="submit" disabled={busy || tweak.trim().length < 2} aria-label="Send" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-30">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </div>
      <Footer />
    </div>
  )
}

function Stop({ stop, active, onClick }: { stop: PlanStop; active: boolean; onClick: () => void }) {
  const cat = CATEGORIES.find((c) => c.id === stop.category)
  const Icon = cat?.icon || MapPin
  const [broken, setBroken] = useState(false)
  const detail = [stop.cuisine || stop.kind, cat?.label].filter(Boolean)[0]
  return (
    <button onClick={onClick} className={`flex w-full items-start gap-4 rounded-2xl p-2 text-left transition ${active ? 'bg-sand-100' : 'hover:bg-sand-50'}`}>
      <div className="relative h-[58px] w-[58px] shrink-0 overflow-hidden rounded-2xl bg-sand-100">
        {stop.image && !broken
          ? <img src={stop.image} alt="" loading="lazy" className="h-full w-full object-cover" onError={() => setBroken(true)} />
          : <Icon className="absolute inset-0 m-auto h-5 w-5 text-ink/40" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xs font-medium text-blue-600"><Clock className="h-3.5 w-3.5" />{stop.time}</p>
        <p className="mt-0.5 font-semibold leading-snug text-ink">{stop.name}</p>
        <p className="mt-0.5 truncate text-sm capitalize text-ink/55">{detail}{stop.hours ? ` · ${stop.hours}` : ''}</p>
      </div>
    </button>
  )
}

function Progress({ steps, compact = false }: { steps: Step[]; compact?: boolean }) {
  const shown = compact ? steps.slice(-2) : steps
  return (
    <div className={compact ? '' : 'mx-auto mt-8 max-w-md rounded-[24px] border border-ink/10 bg-white p-5 text-left'}>
      {!compact && <p className="mb-3 font-semibold text-ink">Planning your trip…</p>}
      <ol className="space-y-2">
        {shown.length === 0 && <li className="flex items-center gap-2 text-sm text-ink/60"><Loader2 className="h-4 w-4 animate-spin" /> Starting</li>}
        {shown.map((s, i) => {
          const last = i === shown.length - 1
          return (
            <li key={`${s.text}-${i}`} className="flex items-start gap-2 text-sm">
              {last ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-blue-500" /> : <Check className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />}
              <span className={last ? 'text-ink' : 'text-ink/55'}>
                {s.text}
                {s.call && !compact && <code className="block font-mono text-[11px] text-ink/40">{s.call}</code>}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PlanPage />
    </Suspense>
  )
}
