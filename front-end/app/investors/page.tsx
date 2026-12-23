import Link from 'next/link'
import { ArrowRight, Check, Globe2, Layers, Coins, Rocket, Mail } from 'lucide-react'
import { Footer } from '@/components/Footer'
import { TripnestMark } from '@/components/logo'

export const metadata = {
  title: 'For investors | Tripnest',
  description: 'Tripnest is a free trip planner for any city in the world, starting with deep guides for Morocco.',
}

const LIVE = [
  'Plan with AI: one sentence in, a day-by-day plan out, with real places, walking routes and weather-aware days',
  'An MCP server, so any AI agent (Claude, ChatGPT, Cursor) can plan trips with Tripnest',
  'Search any city, town or island in the world',
  'Sights, hotels, restaurants, cafés, parks, nightlife and shops around it, on a map with filters',
  'Photos and short stories from Wikipedia, and a 7-day forecast',
  'Accounts, saved places, day-by-day trips, budget, packing list, companions and documents',
  'Morocco toolkit: currency, Darija phrases, trains and buses',
]

const ROADMAP = [
  { when: 'Next', what: 'Save AI plans to your account and plan with friends in the same chat' },
  { when: 'Next', what: 'Booking links for stays and tours, so the plan becomes a trip in one click' },
  { when: 'Later', what: 'Offline trips on the phone, and shared live trips for groups' },
  { when: 'Later', what: 'Verified local partners in Morocco: riads, guides, drivers' },
]

export default function Investors() {
  return (
    <div className="pb-10">
      <section className="pt-12 md:pt-20">
        <div className="flex items-center gap-3">
          <TripnestMark className="h-12 w-12" />
          <span className="rounded-full border border-ink/10 bg-white px-3 py-1 text-sm text-ink/70">For investors and partners</span>
        </div>
        <h1 className="mt-6 max-w-4xl font-display text-[clamp(2.4rem,5.5vw,4.4rem)] leading-[1.03] text-ink">
          Trip planning is still twenty open tabs. <em className="text-blue-500">We&apos;re making it one.</em>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-ink/70">
          Tripnest is a free planner that works for any place on the map. You search, you see what&apos;s there, you save what you
          like and you turn it into days. We started in Morocco, where we live, and went global on open data.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/place?name=Marrakech&lat=31.6295&lon=-7.9811&area=Morocco" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-medium text-white">
            Try the product <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="mailto:alibenhenia1@gmail.com?subject=Tripnest" className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-6 py-3 font-medium text-ink">
            <Mail className="h-4 w-4" /> Talk to the founder
          </a>
        </div>
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-3">
        {[
          { icon: Globe2, title: 'The problem', text: 'Travellers jump between maps, blogs, booking sites and notes. Plans live in screenshots. Small towns are poorly covered.' },
          { icon: Layers, title: 'Our answer', text: 'One place to find, choose and plan, built on OpenStreetMap and Wikipedia. That gives worldwide coverage from day one at almost no data cost.' },
          { icon: Coins, title: 'How it makes money', text: 'Commission on stays, tours and transport booked from a plan. A paid tier for groups and AI planning. Listings for local partners.' },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-[28px] border border-ink/10 bg-white p-7">
            <Icon className="h-6 w-6 text-blue-500" />
            <h2 className="mt-4 font-display text-2xl text-ink">{title}</h2>
            <p className="mt-2 text-ink/65">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-16 grid gap-8 rounded-[32px] bg-ink p-8 text-white md:grid-cols-2 md:p-12">
        <div>
          <h2 className="font-display text-3xl">Live today</h2>
          <p className="mt-2 text-white/65">Everything below works now at this address. No mock-ups.</p>
          <ul className="mt-6 space-y-3">
            {LIVE.map((l) => (
              <li key={l} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" /> <span className="text-white/85">{l}</span></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-3xl">What comes next</h2>
          <ul className="mt-6 space-y-4">
            {ROADMAP.map((r) => (
              <li key={r.what} className="flex gap-4">
                <span className="mt-0.5 shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-xs uppercase tracking-wide text-white/70">{r.when}</span>
                <span className="text-white/85">{r.what}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="rounded-[28px] border border-ink/10 bg-white p-8">
          <Rocket className="h-6 w-6 text-purple-600" />
          <h2 className="mt-4 font-display text-2xl text-ink">Why Morocco first</h2>
          <p className="mt-2 text-ink/65">
            Morocco is one of Africa&apos;s most visited countries and is getting ready to co-host the 2030 World Cup.
            Visitors need help with things global apps skip: medinas, riads, Darija, trains and grand taxis. We know them because we live here.
          </p>
        </div>
        <div className="rounded-[28px] border border-ink/10 bg-white p-8">
          <h2 className="font-display text-2xl text-ink">Founder</h2>
          <p className="mt-2 text-ink/65">
            Ali Benhenia, full-stack and AI engineer in El Jadida. Builds ERP software and AI agent tooling for a Montreal company,
            trained at 1337 (42 Network).
          </p>
          <a href="https://ali-benhenia.vercel.app" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
            Portfolio <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      <section className="mt-16 rounded-[32px] bg-blue-500 p-10 text-center text-white md:p-14">
        <h2 className="font-display text-3xl md:text-4xl">Want to back it, partner, or just give feedback?</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/85">We answer every message. A short call is the fastest way to see where Tripnest is going.</p>
        <a href="mailto:alibenhenia1@gmail.com?subject=Tripnest" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 font-medium text-ink">
          <Mail className="h-4 w-4" /> alibenhenia1@gmail.com
        </a>
      </section>

      <Footer />
    </div>
  )
}
