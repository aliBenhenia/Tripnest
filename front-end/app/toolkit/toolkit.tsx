"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { BookOpen, Bus, CloudSun, ExternalLink, Mic, Volume2, Wallet, ArrowLeftRight } from "lucide-react"
import { destinations } from "@/lib/data"

const TOOLS = [
  { id: "guide", label: "Travel Guide", icon: BookOpen },
  { id: "weather", label: "Weather", icon: CloudSun },
  { id: "currency", label: "Currency", icon: Wallet },
  { id: "phrases", label: "Phrasebook", icon: Mic },
  { id: "transport", label: "Bus & Train", icon: Bus },
]

const field =
  "w-full px-4 py-3 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"

const Problem = ({ text, retry }: { text: string; retry: () => void }) => (
  <div className="text-center py-10">
    <p className="text-red-600">{text}</p>
    <button onClick={retry} className="mt-4 px-5 py-2 rounded-full bg-blue-600 text-white text-sm font-medium">Try again</button>
  </div>
)

const Loading = () => (
  <div className="flex justify-center py-12" role="status" aria-label="Loading">
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600" />
  </div>
)

/* ---------------------------------------------------------------- Weather */

const SKY: [number[], string, string][] = [
  [[0], "☀️", "Clear"],
  [[1, 2], "🌤️", "Partly cloudy"],
  [[3], "☁️", "Cloudy"],
  [[45, 48], "🌫️", "Fog"],
  [[51, 53, 55, 56, 57], "🌦️", "Drizzle"],
  [[61, 63, 65, 66, 67, 80, 81, 82], "🌧️", "Rain"],
  [[71, 73, 75, 77, 85, 86], "🌨️", "Snow"],
  [[95, 96, 99], "⛈️", "Storm"],
]
const sky = (code: number) => SKY.find(([codes]) => codes.includes(code)) || SKY[2]

function Weather() {
  const [slug, setSlug] = useState("marrakech")
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const city = destinations.find((c) => c.slug === slug)!
    const stop = new AbortController()
    setData(null)
    setError(false)
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&timezone=auto` +
        `&current=temperature_2m,weather_code,wind_speed_10m&forecast_days=7` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max`,
      { signal: stop.signal },
    )
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => !stop.signal.aborted && setError(true))
    return () => stop.abort()
  }, [slug, attempt])

  return (
    <div className="space-y-6">
      <label className="block max-w-sm">
        <span className="block text-sm font-medium text-gray-700 mb-2">City</span>
        <select className={field} value={slug} onChange={(e) => setSlug(e.target.value)}>
          {destinations.map((c) => <option key={c.slug} value={c.slug}>{c.name}, {c.country}</option>)}
        </select>
      </label>
      {error ? <Problem text="The forecast could not be loaded." retry={() => setAttempt(attempt + 1)} /> : !data ? <Loading /> : (
        <>
          <div className="flex items-center gap-5 bg-blue-50 rounded-2xl p-6">
            <span className="text-6xl">{sky(data.current.weather_code)[1]}</span>
            <div>
              <p className="text-4xl font-bold text-gray-900">{Math.round(data.current.temperature_2m)}°C</p>
              <p className="text-gray-600">{sky(data.current.weather_code)[2]}, wind {Math.round(data.current.wind_speed_10m)} km/h</p>
            </div>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {data.daily.time.map((day: string, i: number) => (
              <li key={day} className="border border-gray-200 rounded-xl p-4 text-center">
                <p className="text-sm font-medium text-gray-700">
                  {i === 0 ? "Today" : new Date(`${day}T12:00`).toLocaleDateString("en", { weekday: "short", day: "numeric" })}
                </p>
                <p className="text-3xl my-2" title={sky(data.daily.weather_code[i])[2]}>{sky(data.daily.weather_code[i])[1]}</p>
                <p className="text-gray-900 font-semibold">
                  {Math.round(data.daily.temperature_2m_max[i])}° <span className="text-gray-500 font-normal">{Math.round(data.daily.temperature_2m_min[i])}°</span>
                </p>
                <p className="text-xs text-blue-700 mt-1">Rain {data.daily.precipitation_probability_max[i] ?? 0}%</p>
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-500">Forecast by <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>.</p>
        </>
      )}
    </div>
  )
}

/* --------------------------------------------------------------- Currency */

const MAIN = ["MAD", "EUR", "USD", "GBP", "CAD", "CHF", "AED", "SAR", "TRY", "JPY"]

function Currency() {
  const [rates, setRates] = useState<Record<string, number> | null>(null)
  const [updated, setUpdated] = useState("")
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [amount, setAmount] = useState("100")
  const [from, setFrom] = useState("EUR")
  const [to, setTo] = useState("MAD")

  useEffect(() => {
    setError(false)
    fetch("https://open.er-api.com/v6/latest/MAD")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (d.result !== "success") throw new Error()
        setRates(d.rates)
        setUpdated(new Date(d.time_last_update_unix * 1000).toLocaleDateString("en", { dateStyle: "medium" }))
      })
      .catch(() => setError(true))
  }, [attempt])

  const codes = useMemo(
    () => (rates ? [...MAIN, ...Object.keys(rates).filter((c) => !MAIN.includes(c)).sort()] : MAIN),
    [rates],
  )
  if (error) return <Problem text="The exchange rates could not be loaded." retry={() => setAttempt(attempt + 1)} />
  if (!rates) return <Loading />

  const value = parseFloat(amount.replace(",", ".")) || 0
  const money = (n: number, code: string) => `${n.toLocaleString("en", { maximumFractionDigits: 2 })} ${code}`
  const convert = (n: number) => (n / rates[from]) * rates[to]
  const pick = (label: string, code: string, set: (c: string) => void) => (
    <label className="block flex-1">
      <span className="block text-sm font-medium text-gray-700 mb-2">{label}</span>
      <select className={field} value={code} onChange={(e) => set(e.target.value)}>
        {codes.map((c) => <option key={c}>{c}</option>)}
      </select>
    </label>
  )

  return (
    <div className="max-w-xl space-y-6">
      <label className="block">
        <span className="block text-sm font-medium text-gray-700 mb-2">Amount</span>
        <input className={field} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <div className="flex items-end gap-3">
        {pick("From", from, setFrom)}
        <button aria-label="Swap currencies" onClick={() => { setFrom(to); setTo(from) }} className="p-3.5 rounded-xl border border-gray-300 hover:bg-gray-50">
          <ArrowLeftRight size={18} />
        </button>
        {pick("To", to, setTo)}
      </div>
      <div className="bg-blue-50 rounded-2xl p-6">
        <p className="text-gray-600">{money(value, from)} =</p>
        <p className="text-3xl font-bold text-gray-900">{money(convert(value), to)}</p>
        <p className="text-sm text-gray-600 mt-2">1 {from} = {convert(1).toLocaleString("en", { maximumSignificantDigits: 5 })} {to}</p>
      </div>
      <p className="text-xs text-gray-500">
        Rates of {updated}, for orientation only. Banks and exchange offices use their own.{" "}
        <a className="underline" href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates By Exchange Rate API</a>
      </p>
    </div>
  )
}

/* ------------------------------------------------------------- Phrasebook */

const PHRASES: [string, [string, string, string][]][] = [
  ["Basics", [
    ["Hello (peace be upon you)", "Salam alaykoum", "السلام عليكم"],
    ["How are you?", "Labas?", "لاباس؟"],
    ["Thank you", "Choukran", "شكرا"],
    ["Please", "Afak", "عافاك"],
    ["Yes / No", "Iyeh / La", "إيه / لا"],
    ["Excuse me, sorry", "Smeh liya", "سمح ليا"],
    ["Goodbye", "Bslama", "بسلامة"],
  ]],
  ["Shopping", [
    ["How much is this?", "Bch-hal hada?", "بشحال هادا؟"],
    ["That is too expensive", "Ghali bezzaf", "غالي بزاف"],
    ["Lower the price a little", "Nqess chwiya", "نقص شوية"],
    ["I would like this one", "Bghit hada", "بغيت هادا"],
    ["No thank you", "La, choukran", "لا شكرا"],
  ]],
  ["Getting around", [
    ["Where is...?", "Fin kayn...?", "فين كاين...؟"],
    ["The train station", "La gare", "لاگار"],
    ["Straight ahead", "Nichan", "نيشان"],
    ["Right / Left", "Limen / Liser", "ليمن / ليسر"],
    ["Stop here please", "Hbess hna afak", "حبس هنا عافاك"],
  ]],
  ["Food", [
    ["Water", "L-ma", "الما"],
    ["Mint tea", "Atay b naanaa", "أتاي بالنعناع"],
    ["Without meat", "Bla l-hem", "بلا لحم"],
    ["The bill please", "L-hssab afak", "الحساب عافاك"],
    ["It is delicious", "Bnin", "بنين"],
  ]],
  ["Help", [
    ["Help me", "Aawenni", "عاونّي"],
    ["I am ill", "Ana mrid (m) / mrida (f)", "أنا مريض / مريضة"],
    ["I need a doctor", "Khassni tbib", "خاصني طبيب"],
    ["I do not understand", "Ma fhemtch", "ما فهمتش"],
  ]],
]

function Phrases() {
  const [query, setQuery] = useState("")
  const [speech, setSpeech] = useState(false)
  useEffect(() => setSpeech("speechSynthesis" in window), [])

  const speak = (text: string) => {
    const words = new SpeechSynthesisUtterance(text)
    words.lang = "ar-MA"
    speechSynthesis.cancel()
    speechSynthesis.speak(words)
  }
  const q = query.trim().toLowerCase()
  const groups = PHRASES.map(([title, list]) => [title, list.filter((p) => p.join(" ").toLowerCase().includes(q))] as const)
    .filter(([, list]) => list.length)

  return (
    <div className="space-y-6">
      <p className="text-gray-600">Everyday phrases in Darija, the Arabic spoken in Morocco.</p>
      <input className={`${field} max-w-sm`} placeholder="Search a phrase..." value={query} onChange={(e) => setQuery(e.target.value)} />
      {groups.length === 0 && <p className="text-gray-500">No phrase matches.</p>}
      {groups.map(([title, list]) => (
        <section key={title}>
          <h3 className="font-semibold text-gray-900 mb-3">{title}</h3>
          <ul className="grid md:grid-cols-2 gap-3">
            {list.map(([en, latin, arabic]) => (
              <li key={en} className="flex items-center justify-between gap-4 border border-gray-200 rounded-xl p-4">
                <div>
                  <p className="text-sm text-gray-500">{en}</p>
                  <p className="font-semibold text-gray-900">{latin}</p>
                  <p lang="ar" dir="rtl" className="text-left text-gray-700">{arabic}</p>
                </div>
                {speech && (
                  <button aria-label={`Listen: ${en}`} onClick={() => speak(arabic)} className="p-2.5 rounded-full text-blue-600 hover:bg-blue-50">
                    <Volume2 size={18} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

/* ---------------------------------------------------- Guide and transport */

const GUIDE: [string, string][] = [
  ["Money", "The dirham (MAD) is best exchanged or withdrawn in Morocco. Keep cash for souks, taxis and small cafés; hotels and larger shops usually take cards."],
  ["Emergency numbers", "Police in cities: 19. Gendarmerie outside cities: 177. Ambulance and fire: 15."],
  ["Taxis", "Small taxis stay within one city: ask for the meter or agree on the price first. Large taxis run between cities and leave when full."],
  ["Souks", "Bargaining is part of buying in the markets. Stay friendly, know your limit, and walk away when the price does not suit you."],
  ["Customs", "Modest clothing is appreciated, above all in medinas and villages. Ask before you photograph people. Most mosques are open to Muslims only; the Hassan II Mosque in Casablanca offers tours."],
  ["Ramadan", "During Ramadan many cafés and restaurants close by day and streets come alive after sunset. Opening hours change, so check ahead."],
  ["Tipping", "Rounding up or leaving around 10% in restaurants is common. Small change is welcome for porters and parking guards."],
  ["Electricity", "Sockets are type C and E with 220 V, as in France."],
  ["Entry rules", "Passport and visa rules depend on your nationality. Check the website of your foreign ministry or the Moroccan consulate before booking."],
]

const Guide = () => (
  <div className="grid md:grid-cols-2 gap-4">
    {GUIDE.map(([title, text]) => (
      <section key={title} className="border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
        <p className="text-gray-700">{text}</p>
      </section>
    ))}
  </div>
)

const LINKS: [string, string, string][] = [
  ["ONCF", "Trains, including the high-speed Al Boraq line between Tangier and Casablanca.", "https://www.oncf.ma"],
  ["CTM", "Buses between most Moroccan cities.", "https://www.ctm.ma"],
  ["Supratours", "Buses that connect with the trains, for example to Essaouira and the south.", "https://www.supratours.ma"],
]

const Transport = () => (
  <div className="space-y-4 max-w-2xl">
    <p className="text-gray-600">Timetables and tickets come from the companies themselves, so you always see the current ones.</p>
    {LINKS.map(([name, text, href]) => (
      <a key={name} href={href} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-4 border border-gray-200 rounded-xl p-5 hover:border-blue-400 hover:bg-blue-50">
        <span>
          <span className="block font-semibold text-gray-900">{name}</span>
          <span className="text-gray-700">{text}</span>
        </span>
        <ExternalLink size={18} className="text-blue-600 shrink-0" />
      </a>
    ))}
  </div>
)

const VIEWS: Record<string, () => React.ReactNode> = {
  guide: () => <Guide />,
  weather: () => <Weather />,
  currency: () => <Currency />,
  phrases: () => <Phrases />,
  transport: () => <Transport />,
}

export default function Toolkit() {
  const router = useRouter()
  const wanted = useSearchParams().get("tool") || ""
  const tool = wanted in VIEWS ? wanted : "guide"

  return (
    <div className="max-w-6xl mx-auto py-8">
      <h1 className="text-3xl font-bold text-gray-900">Travel Toolkit</h1>
      <p className="text-gray-600 mt-1">Small helpers for your trip to Morocco</p>
      <nav className="flex gap-2 overflow-x-auto my-6 pb-1">
        {TOOLS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-pressed={tool === id}
            onClick={() => router.replace(`/toolkit?tool=${id}`, { scroll: false })}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium whitespace-nowrap border ${
              tool === id ? "bg-blue-600 border-blue-600 text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </nav>
      {VIEWS[tool]()}
    </div>
  )
}
