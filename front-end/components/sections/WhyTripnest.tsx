import Link from "next/link"
import { MapPin, CalendarDays, Wallet, CloudSun, MessageCircle, Bus, Heart, ArrowRight } from "lucide-react"

const FEATURES = [
  {
    icon: MapPin,
    title: "Cities, without the guesswork",
    text: "Each city page shows real sights with photos and a map, so you can decide in minutes where you actually want to go.",
    href: "/explore",
    cta: "Browse cities",
  },
  {
    icon: CalendarDays,
    title: "A plan that fits in one screen",
    text: "Build your trip day by day. Activities, packing list, budget, travel companions and documents all live together.",
    href: "/planner",
    cta: "Plan a trip",
  },
  {
    icon: Wallet,
    title: "Know what things cost",
    text: "Convert prices to dirhams with live rates, and log what you spend on each trip.",
    href: "/toolkit?tool=currency",
    cta: "Open converter",
  },
  {
    icon: CloudSun,
    title: "Pack for the right weather",
    text: "Check the week's forecast for the main Moroccan cities before you fill your bag. The Sahara at night is colder than you think.",
    href: "/toolkit?tool=weather",
    cta: "See the forecast",
  },
  {
    icon: MessageCircle,
    title: "Say hello in Darija",
    text: "A small phrasebook for greetings, taxis, markets and restaurants. A few words go a long way in the souk.",
    href: "/toolkit?tool=phrases",
    cta: "Learn a few words",
  },
  {
    icon: Bus,
    title: "Get between cities",
    text: "Go straight to ONCF trains, CTM buses and Supratours, with a line on what each one is good for.",
    href: "/toolkit?tool=transport",
    cta: "Compare transport",
  },
]

const STEPS = [
  { n: "1", title: "Pick your cities", text: "Explore Marrakech, Fes, Chefchaouen and more. Tap the heart on places you like." },
  { n: "2", title: "Shape your days", text: "Create a trip, add dates, then drop activities into each day. Change it as often as you want." },
  { n: "3", title: "Travel with it", text: "Your packing list, budget and documents stay in your account, ready on your phone." },
]

export function WhyTripnest() {
  return (
    <>
      <section className="px-4 md:px-8 lg:px-16 py-12 md:py-16 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <p className="text-sm font-semibold text-primary uppercase tracking-wide">Why Tripnest</p>
          <h2 className="mt-2 text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 max-w-3xl">
            Everything you look up before a trip to Morocco, in one place
          </h2>
          <p className="mt-3 text-gray-600 max-w-2xl">
            No more twenty open tabs. Tripnest keeps the cities, your plan and the practical bits together, and it&apos;s free.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text, href, cta }) => (
              <Link
                key={title}
                href={href}
                className="group bg-white rounded-2xl border border-gray-200 p-6 hover:border-primary/40 hover:shadow-md transition-all"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon size={22} />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                  {cta} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 md:px-8 lg:px-16 py-12 md:py-16">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">From idea to itinerary in three steps</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="relative rounded-2xl border border-gray-200 p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-900 text-white font-semibold">{s.n}</span>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-center gap-2 text-sm text-gray-500">
            <Heart size={16} className="text-rose-500" /> Made in El Jadida, Morocco.
          </p>
        </div>
      </section>
    </>
  )
}
