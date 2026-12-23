import Link from 'next/link'
import { TripnestMark } from './logo'

export function Footer() {
  return (
    <footer className="mt-16 border-t border-ink/10">
      <div className="mx-auto grid max-w-6xl gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <TripnestMark />
            <span className="font-display text-xl font-semibold">trip<span className="text-blue-500">nest</span></span>
          </div>
          <p className="mt-3 text-sm text-ink/60">A free trip planner for anywhere, with extra care for Morocco. Made in El Jadida.</p>
        </div>
        <FooterCol title="Find" links={[['/place', 'Search any city'], ['/explore', 'Morocco map'], ['/place?name=Marrakech&lat=31.6295&lon=-7.9811&area=Morocco', 'Marrakech guide']]} />
        <FooterCol title="Plan" links={[['/planner', 'Trip planner'], ['/toolkit', 'Travel toolkit'], ['/saved', 'Saved places']]} />
        <FooterCol title="Tripnest" links={[['/investors', 'For investors'], ['/developers', 'For AI agents (MCP)'], ['mailto:alibenhenia1@gmail.com', 'Contact'], ['https://github.com/aliBenhenia/Tripnest', 'Source code']]} />
      </div>
      <div className="border-t border-ink/10 py-5 text-center text-xs text-ink/45">
        © {new Date().getFullYear()} Tripnest · Map data © OpenStreetMap contributors · Text and photos from Wikipedia
      </div>
    </footer>
  )
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(([href, label]) => (
          <li key={href}><Link href={href} className="text-ink/60 hover:text-ink">{label}</Link></li>
        ))}
      </ul>
    </div>
  )
}
