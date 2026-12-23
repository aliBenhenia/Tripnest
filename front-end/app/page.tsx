'use client'

import { AskAI } from '@/components/AskAI'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Landmark, BedDouble, UtensilsCrossed, Map, CalendarDays, Backpack } from 'lucide-react'
import WorldSearch from '@/components/WorldSearch'
import { WhyTripnest } from '@/components/sections/WhyTripnest'
import { Footer } from '@/components/Footer'
import { about, placeHref, flagUrl } from '@/lib/places'

const STARTERS = [
  { name: 'Marrakech', area: 'Morocco', cc: 'MA', lat: 31.6295, lon: -7.9811, image: '/images/marrakech.jpg', line: 'Souks, riads and rooftop dinners' },
  { name: 'Kyoto', area: 'Japan', cc: 'JP', lat: 35.0116, lon: 135.7681, line: 'Temples, gardens and quiet lanes' },
  { name: 'Lisbon', area: 'Portugal', cc: 'PT', lat: 38.7223, lon: -9.1393, line: 'Trams, viewpoints and pastéis' },
  { name: 'Chefchaouen', area: 'Morocco', cc: 'MA', lat: 35.1688, lon: -5.2636, image: '/images/chefchaouen.jpg', line: 'The blue town in the Rif' },
  { name: 'Cusco', area: 'Peru', cc: 'PE', lat: -13.532, lon: -71.9675, line: 'Inca stone and the road to Machu Picchu' },
  { name: 'Istanbul', area: 'Türkiye', cc: 'TR', lat: 41.0082, lon: 28.9784, line: 'Two continents, one ferry ride' },
  { name: 'Cape Town', area: 'South Africa', cc: 'ZA', lat: -33.9249, lon: 18.4241, line: 'Table Mountain and two oceans' },
  { name: 'Fes', area: 'Morocco', cc: 'MA', lat: 34.0331, lon: -5.0003, image: '/images/fes.jpg', line: 'The oldest medina you can walk' },
]

export default function Home() {
  return (
    <div className="pb-10">
      {/* Hero */}
      <section className="grid items-center gap-10 pt-10 md:pt-16 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1 text-sm text-ink/70">
            <span className="h-2 w-2 rounded-full bg-purple-500" /> Free · works for any city on the map
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[1.02] text-ink">
            Plan a trip to <em className="text-blue-500">anywhere.</em>
            <br />Start with one search.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink/70">
            Type a city, a village or an island. Tripnest shows what to see, where to sleep and where to eat on one map,
            with the weather for the week. Then build the trip, day by day.
          </p>
          <div className="mt-8 max-w-xl">
            <WorldSearch />
            <AskAI />
          </div>
        </div>

        {/* A picture of the product, not of numbers. */}
        <div className="relative mx-auto hidden aspect-[4/5] w-full max-w-md lg:block">
          <img src="/images/chefchaouen.jpg" alt="Blue streets of Chefchaouen" className="absolute right-0 top-0 h-[78%] w-[78%] rounded-[32px] object-cover shadow-2xl" />
          <img src="/images/marrakech.jpg" alt="Marrakech at dusk" className="absolute bottom-0 left-0 h-[48%] w-[52%] rounded-[28px] border-[6px] border-sand-50 object-cover shadow-xl" />
          <div className="absolute left-2 top-10 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm shadow-xl">
            <Landmark className="h-4 w-4 text-blue-500" /> Things to see
          </div>
          <div className="absolute bottom-24 right-[-8px] flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm shadow-xl">
            <BedDouble className="h-4 w-4 text-purple-600" /> Riads nearby
          </div>
          <div className="absolute bottom-6 right-10 flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-xl">
            <UtensilsCrossed className="h-4 w-4" /> Dinner, 400 m away
          </div>
        </div>
      </section>

      {/* Starting points */}
      <section className="mt-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl text-ink md:text-4xl">Not sure yet? Start here.</h2>
            <p className="mt-2 text-ink/60">A few places people dream about. Every other place works the same way.</p>
          </div>
          <Link href="/place" className="hidden items-center gap-1 text-sm font-medium text-blue-600 hover:underline sm:flex">
            Search anywhere <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {STARTERS.map((s) => <StarterCard key={s.name} s={s} />)}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-20 rounded-[32px] bg-ink px-6 py-12 text-white md:px-12 md:py-16">
        <h2 className="font-display text-3xl md:text-4xl">From “where?” to a plan, in three steps</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            { icon: Map, title: 'Search a place', text: 'Any city or town. You get sights, stays, food, cafés, parks and nightlife around it, with filters and a map.' },
            { icon: CalendarDays, title: 'Save what you like', text: 'Tap the heart. Your picks wait in Saved, on your phone and your laptop.' },
            { icon: Backpack, title: 'Build the trip', text: 'Put places on days, track the budget, share it with friends and tick off the packing list.' },
          ].map(({ icon: Icon, title, text }, i) => (
            <div key={title}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 font-display text-lg">{i + 1}</span>
                <Icon className="h-5 w-5 text-white/60" />
              </div>
              <h3 className="mt-4 text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-white/70">{text}</p>
            </div>
          ))}
        </div>
        <Link href="/planner" className="mt-10 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-medium text-ink hover:bg-sand-100">
          Start a trip, it&apos;s free <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <div className="-mx-4 mt-20 md:mx-0 md:overflow-hidden md:rounded-[32px]">
        <WhyTripnest />
      </div>

      {/* Open data + investors */}
      <section className="mt-20 grid gap-4 md:grid-cols-2">
        <div className="rounded-[28px] border border-ink/10 bg-white p-8">
          <h2 className="font-display text-2xl text-ink">Built on open data, so it works everywhere</h2>
          <p className="mt-3 text-ink/65">
            Places come from OpenStreetMap, written by millions of locals. Photos and stories come from Wikipedia, the weather from Open-Meteo.
            Tripnest keeps a copy of every search, so a city that loaded once keeps loading.
          </p>
        </div>
        <Link href="/investors" className="group rounded-[28px] bg-blue-500 p-8 text-white transition hover:bg-blue-600">
          <h2 className="font-display text-2xl">We&apos;re building the open trip planner</h2>
          <p className="mt-3 text-white/85">Where we are, where we&apos;re going, and how to talk to us.</p>
          <span className="mt-6 inline-flex items-center gap-2 font-medium">For investors <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
        </Link>
      </section>

      <Footer />
    </div>
  )
}

function StarterCard({ s }: { s: (typeof STARTERS)[number] }) {
  const [img, setImg] = useState(s.image || '')
  useEffect(() => {
    if (s.image) return
    const ctrl = new AbortController()
    about(s.name, s.lat, s.lon, ctrl.signal).then((a) => a.summary?.image && setImg(a.summary.image)).catch(() => {})
    return () => ctrl.abort()
  }, [s])
  return (
    <Link
      href={placeHref(s)}
      className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-sand-200"
    >
      {img && <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="flex items-center gap-1.5 text-xs text-white/80"><img src={flagUrl(s.cc)} alt="" className="h-3 w-[18px] rounded-[2px] object-cover" /> {s.area}</p>
        <h3 className="font-display text-2xl leading-tight">{s.name}</h3>
        <p className="mt-1 text-sm text-white/80 line-clamp-2">{s.line}</p>
      </div>
    </Link>
  )
}
