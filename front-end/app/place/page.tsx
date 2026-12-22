'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Heart, Navigation, Globe, Phone, Clock, Star, MapPin, Accessibility, Wifi, RotateCcw,
  Map as MapIcon, List, AlertCircle, ExternalLink, Search, Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import WorldSearch from '@/components/WorldSearch';
import {
  CATEGORIES, about as loadAbout, nearby, searchPlaces, weatherLabel, flagUrl,
  type About, type CategoryId, type Place,
} from '@/lib/places';
import { hasSession, loginAddress, saves, type SavedPlace } from '@/lib/api';

const PlacesMap = dynamic(() => import('@/components/PlacesMap'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-sand-200" />,
});

const RADII = [1000, 3000, 5000, 10000, 20000];
type Sort = 'best' | 'near' | 'az';

function PlacePage() {
  const params = useSearchParams();
  const router = useRouter();
  const name = params.get('name') || '';
  const area = params.get('area') || '';
  const [center, setCenter] = useState<{ lat: number; lon: number } | null>(() => {
    const lat = Number(params.get('lat'));
    const lon = Number(params.get('lon'));
    return params.get('lat') && Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
  });
  const [countryCode, setCountryCode] = useState(params.get('cc') || '');
  const [info, setInfo] = useState<About | null>(null);

  const [category, setCategory] = useState<CategoryId>((params.get('c') as CategoryId) || 'sights');
  const [radius, setRadius] = useState(5000);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const [text, setText] = useState('');
  const [sort, setSort] = useState<Sort>('best');
  const [minStars, setMinStars] = useState(0);
  const [cuisine, setCuisine] = useState('');
  const [withPhoto, setWithPhoto] = useState(false);
  const [withSite, setWithSite] = useState(false);
  const [access, setAccess] = useState(false);
  const [wifi, setWifi] = useState(false);

  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [saved, setSaved] = useState<SavedPlace[]>([]);

  // A link with only a name (old city links) is found first.
  useEffect(() => {
    if (center || !name) return;
    searchPlaces(name)
      .then((hits) => {
        const hit = hits[0];
        if (!hit) { setError(`We could not find “${name}”.`); setLoading(false); return; }
        setCenter({ lat: hit.lat, lon: hit.lon });
        setCountryCode(hit.countryCode);
      })
      .catch(() => { setError('Search is slow right now.'); setLoading(false); });
  }, [center, name]);

  useEffect(() => {
    if (!center || !name) return;
    const ctrl = new AbortController();
    loadAbout(name, center.lat, center.lon, ctrl.signal).then(setInfo).catch(() => {});
    if (!countryCode) {
      searchPlaces(`${name} ${area}`.trim(), ctrl.signal).then((h) => setCountryCode(h[0]?.countryCode || '')).catch(() => {});
    }
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center?.lat, center?.lon, name]);

  useEffect(() => {
    if (!center) return;
    const ctrl = new AbortController();
    setLoading(true);
    setError('');
    setSelected(null);
    nearby(center.lat, center.lon, category, radius, ctrl.signal)
      .then((p) => { setPlaces(p); setLoading(false); })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        setError('The map data service is busy. Your search is fine, it just needs another try.');
        setLoading(false);
      });
    return () => ctrl.abort();
  }, [center, category, radius, attempt]);

  useEffect(() => {
    if (hasSession()) saves.list().then(setSaved).catch(() => {});
  }, []);

  // Keep the address in step, so a page can be shared.
  useEffect(() => {
    if (!center) return;
    const next = new URLSearchParams(params.toString());
    next.set('lat', center.lat.toFixed(4));
    next.set('lon', center.lon.toFixed(4));
    next.set('c', category);
    router.replace(`/place?${next}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center, category]);

  const cuisines = useMemo(() => {
    const count = new Map<string, number>();
    places.forEach((p) => p.cuisine.split(', ').filter(Boolean).forEach((c) => count.set(c, (count.get(c) || 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([c]) => c);
  }, [places]);

  const shown = useMemo(() => {
    const t = text.trim().toLowerCase();
    const list = places.filter((p) =>
      (!t || `${p.name} ${p.localName} ${p.kind} ${p.cuisine} ${p.address}`.toLowerCase().includes(t)) &&
      (!minStars || (p.stars ?? 0) >= minStars) &&
      (!cuisine || p.cuisine.includes(cuisine)) &&
      (!withPhoto || p.image) && (!withSite || p.website) && (!access || p.wheelchair) && (!wifi || p.internet),
    );
    if (sort === 'near') list.sort((a, b) => a.distanceKm - b.distanceKm);
    if (sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [places, text, minStars, cuisine, withPhoto, withSite, access, wifi, sort]);

  const filtersOn = !!(text || minStars || cuisine || withPhoto || withSite || access || wifi);
  const reset = () => { setText(''); setMinStars(0); setCuisine(''); setWithPhoto(false); setWithSite(false); setAccess(false); setWifi(false); };

  const switchCategory = (c: CategoryId) => { setCategory(c); setMinStars(0); setCuisine(''); setWifi(false); };

  const toggleSave = useCallback(async (p: Place) => {
    if (!hasSession()) { router.push(loginAddress()); return; }
    const existing = saved.find((s) => s.activityId === p.id);
    try {
      if (existing) {
        await saves.remove(existing._id);
        setSaved((s) => s.filter((x) => x._id !== existing._id));
        toast.success('Removed from saved');
      } else {
        const item = await saves.add({
          activityId: p.id,
          name: p.name,
          description: [p.kind, p.cuisine, p.address, name].filter(Boolean).join(' · ').slice(0, 2900),
          imageUrl: p.image,
          type: p.category,
          latitude: p.lat,
          longitude: p.lon,
        });
        setSaved((s) => [item, ...s]);
        toast.success(`Saved ${p.name}`);
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [saved, router, name]);

  if (!name) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <h1 className="font-display text-4xl text-ink">Where do you want to go?</h1>
        <div className="mt-6"><WorldSearch autoFocus /></div>
      </div>
    );
  }

  const hero = info?.summary?.image;
  const w = info?.weather;
  const catInfo = CATEGORIES.find((c) => c.id === category)!;

  return (
    <div className="pb-24">
      {/* Hero */}
      <section className="relative -mx-4 overflow-hidden md:mx-0 md:mt-4 md:rounded-[28px]">
        <div className="absolute inset-0 bg-ink">
          {hero && <img src={hero} alt="" className="h-full w-full object-cover opacity-70" />}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/10" />
        <div className="relative flex min-h-[340px] flex-col justify-end gap-5 px-5 pb-7 pt-24 text-white md:min-h-[400px] md:px-10 md:pb-10">
          <div className="max-w-md"><WorldSearch size="md" /></div>
          <div>
            <p className="flex items-center gap-2 text-sm text-white/80">
              <MapPin className="h-4 w-4" /> {area || 'Destination'} {countryCode && <img src={flagUrl(countryCode)} alt="" className="h-3.5 w-5 rounded-sm object-cover" />}
            </p>
            <h1 className="mt-1 font-display text-5xl leading-none md:text-7xl">{name}</h1>
            {info?.summary?.extract && (
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/85 line-clamp-3">
                {info.summary.extract}{' '}
                {info.summary.url && (
                  <a href={info.summary.url} target="_blank" rel="noreferrer" className="whitespace-nowrap underline decoration-white/40 underline-offset-4 hover:decoration-white">
                    Read more
                  </a>
                )}
              </p>
            )}
          </div>
          {w && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-sm backdrop-blur">
                {weatherLabel(w.now.code).emoji} {Math.round(w.now.temp)}°C now · {weatherLabel(w.now.code).label}
              </span>
              <div className="flex gap-1 overflow-x-auto">
                {w.days.slice(1, 7).map((d) => (
                  <span key={d.date} className="shrink-0 rounded-full bg-white/10 px-2.5 py-1.5 text-xs text-white/85 backdrop-blur" title={weatherLabel(d.code).label}>
                    {new Date(d.date).toLocaleDateString('en', { weekday: 'short' })} {weatherLabel(d.code).emoji} {Math.round(d.max)}°
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Categories */}
      <nav className="sticky top-0 z-30 -mx-4 mt-6 border-b border-ink/10 bg-sand-50/95 px-4 backdrop-blur md:top-16 md:mx-0 md:px-0">
        <div className="flex gap-1 overflow-x-auto py-2">
          {CATEGORIES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => switchCategory(id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                category === id ? 'bg-ink text-white' : 'text-ink/70 hover:bg-ink/5'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      </nav>

      {/* Filters */}
      <div className="-mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <label className="flex min-w-[200px] shrink-0 flex-1 items-center gap-2 rounded-xl border border-ink/10 bg-white px-3 py-2 md:max-w-xs">
          <Search className="h-4 w-4 text-ink/40" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Filter ${catInfo.label.toLowerCase()}`} className="w-full bg-transparent text-sm outline-none" />
        </label>
        <select value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="tn-select shrink-0" aria-label="Distance">
          {RADII.map((r) => <option key={r} value={r}>Within {r / 1000} km</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="tn-select shrink-0" aria-label="Sort">
          <option value="best">Best match</option>
          <option value="near">Nearest first</option>
          <option value="az">A to Z</option>
        </select>
        {category === 'hotels' && (
          <select value={minStars} onChange={(e) => setMinStars(Number(e.target.value))} className="tn-select shrink-0" aria-label="Stars">
            <option value={0}>Any stars</option>
            <option value={3}>3 stars and up</option>
            <option value={4}>4 stars and up</option>
            <option value={5}>5 stars</option>
          </select>
        )}
        {category === 'food' && cuisines.length > 0 && (
          <select value={cuisine} onChange={(e) => setCuisine(e.target.value)} className="tn-select shrink-0" aria-label="Cuisine">
            <option value="">Any cuisine</option>
            {cuisines.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
          </select>
        )}
        <Chip on={withPhoto} set={setWithPhoto}>With photo</Chip>
        <Chip on={withSite} set={setWithSite}>Has website</Chip>
        <Chip on={access} set={setAccess}><Accessibility className="h-3.5 w-3.5" /> Accessible</Chip>
        {(category === 'hotels' || category === 'cafes') && <Chip on={wifi} set={setWifi}><Wifi className="h-3.5 w-3.5" /> Wi-Fi</Chip>}
        {filtersOn && (
          <button onClick={reset} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50">
            <RotateCcw className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between text-sm text-ink/60">
        <span>
          {loading ? 'Looking around…' : `${shown.length} ${catInfo.label.toLowerCase()}${filtersOn ? ` (of ${places.length})` : ''} within ${radius / 1000} km`}
        </span>
        <div className="flex rounded-full border border-ink/10 bg-white p-0.5 lg:hidden">
          <button onClick={() => setView('list')} className={`flex items-center gap-1 rounded-full px-3 py-1 ${view === 'list' ? 'bg-ink text-white' : ''}`}><List className="h-4 w-4" /> List</button>
          <button onClick={() => setView('map')} className={`flex items-center gap-1 rounded-full px-3 py-1 ${view === 'map' ? 'bg-ink text-white' : ''}`}><MapIcon className="h-4 w-4" /> Map</button>
        </div>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className={view === 'map' ? 'hidden lg:block' : ''}>
          {loading && <Skeletons />}
          {!loading && error && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6 text-ink">
              <p className="flex items-center gap-2 font-medium"><AlertCircle className="h-5 w-5 text-blue-600" /> {error}</p>
              <button onClick={() => setAttempt((a) => a + 1)} className="mt-4 rounded-full bg-ink px-4 py-2 text-sm text-white">Try again</button>
            </div>
          )}
          {!loading && !error && shown.length === 0 && (
            <div className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-ink/70">
              <p className="font-medium text-ink">No {catInfo.label.toLowerCase()} match here yet.</p>
              <p className="mt-1 text-sm">
                {filtersOn ? 'Try clearing a filter.' : 'Try a wider distance: small towns often have places a little further out.'}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {filtersOn && <button onClick={reset} className="rounded-full border border-ink/15 px-4 py-2 text-sm">Clear filters</button>}
                {radius < 20000 && <button onClick={() => setRadius(RADII[RADII.indexOf(radius) + 1])} className="rounded-full bg-ink px-4 py-2 text-sm text-white">Search within {RADII[RADII.indexOf(radius) + 1] / 1000} km</button>}
              </div>
            </div>
          )}
          {!loading && !error && (
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {shown.map((p, i) => (
                <PlaceCard
                  key={p.id}
                  p={p}
                  n={i + 1}
                  on={selected === p.id}
                  saved={saved.some((s) => s.activityId === p.id)}
                  onSave={() => toggleSave(p)}
                  onSelect={() => setSelected(p.id)}
                  icon={catInfo.icon}
                  cityPhoto={hero || ''}
                  city={name}
                />
              ))}
            </ol>
          )}
        </div>

        <div className={`${view === 'list' ? 'hidden lg:block' : ''}`}>
          <div className="sticky top-32 h-[70vh] overflow-hidden rounded-3xl border border-ink/10 bg-sand-100 lg:h-[calc(100vh-170px)]">
            {center && <PlacesMap center={center} places={shown} selected={selected} onSelect={(id) => { setSelected(id); document.getElementById(`place-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} />}
          </div>
          <p className="mt-2 text-xs text-ink/45">Places from OpenStreetMap contributors, photos and text from Wikipedia, weather from Open-Meteo.</p>
        </div>
      </div>
    </div>
  );
}

function Chip({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      onClick={() => set(!on)}
      aria-pressed={on}
      className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition ${
        on ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-ink/10 bg-white text-ink/70 hover:border-ink/25'
      }`}
    >
      {children}
    </button>
  );
}

function PlaceCard({
  p, n, on, saved, onSave, onSelect, icon: Icon, cityPhoto, city,
}: {
  p: Place; n: number; on: boolean; saved: boolean; onSave: () => void; onSelect: () => void;
  icon: React.ComponentType<{ className?: string }>; cityPhoto: string; city: string;
}) {
  const [imgOk, setImgOk] = useState(true);
  const own = p.image && imgOk;
  const details = [p.kind, p.cuisine].filter(Boolean).join(' · ');
  return (
    <li id={`place-${p.id}`}>
      <article
        onClick={onSelect}
        className={`group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-0.5 hover:shadow-lg ${on ? 'border-blue-500 ring-2 ring-blue-200' : 'border-ink/10'}`}
      >
        <div className="relative h-40 overflow-hidden bg-gradient-to-br from-sand-100 to-sand-200">
          {own ? (
            <img src={p.image} alt={p.name} loading="lazy" onError={() => setImgOk(false)} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : cityPhoto ? (
            <>
              <img src={cityPhoto} alt="" loading="lazy" style={{ objectPosition: `${(n * 37) % 100}% ${(n * 53) % 100}%`, transform: `scale(${1.15 + (n % 4) * 0.12})` }} className="h-full w-full object-cover saturate-[.85]" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
              <span className="absolute bottom-2 left-3 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-ink">
                <Icon className="h-3.5 w-3.5" /> Photo of {city}
              </span>
            </>
          ) : (
            <div className="flex h-full items-center justify-center"><Icon className="h-10 w-10 text-ink/15" /></div>
          )}
          <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">{n}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onSave(); }}
            aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow"
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-blue-500 text-blue-500' : 'text-ink'}`} />
          </button>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold leading-snug text-ink">{p.name}</h3>
            <span className="shrink-0 text-xs text-ink/50">{p.distanceKm < 1 ? `${Math.round(p.distanceKm * 1000)} m` : `${p.distanceKm} km`}</span>
          </div>
          {p.localName && <p className="text-sm text-ink/50">{p.localName}</p>}
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm capitalize text-ink/65">
            {details}
            {p.stars ? <span className="flex items-center gap-0.5 text-amber-600">{Array.from({ length: Math.round(p.stars) }, (_, i) => <Star key={i} className="h-3 w-3 fill-current" />)}</span> : null}
          </p>
          {p.address && <p className="mt-2 flex gap-1.5 text-sm text-ink/60"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {p.address}</p>}
          {p.hours && <p className="mt-1 flex gap-1.5 text-sm text-ink/60"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> <span className="line-clamp-1">{p.hours}</span></p>}
          <div className="mt-auto flex flex-wrap gap-2 pt-4 text-sm">
            <a onClick={(e) => e.stopPropagation()} href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-white">
              <Navigation className="h-3.5 w-3.5" /> Directions
            </a>
            {p.website && (
              <a onClick={(e) => e.stopPropagation()} href={p.website.startsWith('http') ? p.website : `https://${p.website}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1.5 text-ink/80 hover:border-ink/30">
                <Globe className="h-3.5 w-3.5" /> Website
              </a>
            )}
            {p.phone && (
              <a onClick={(e) => e.stopPropagation()} href={`tel:${p.phone.split(/[;,]/)[0]}`} className="flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1.5 text-ink/80 hover:border-ink/30">
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
            )}
            {p.wikipedia && (
              <a onClick={(e) => e.stopPropagation()} href={`https://${p.wikipedia.split(':')[0]}.wikipedia.org/wiki/${encodeURIComponent(p.wikipedia.split(':').slice(1).join(':'))}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1.5 text-ink/80 hover:border-ink/30">
                <ExternalLink className="h-3.5 w-3.5" /> About
              </a>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}

function Skeletons() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
          <div className="h-36 animate-pulse bg-sand-200" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-2/3 animate-pulse rounded bg-sand-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-sand-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-ink/30" /></div>}>
      <PlacePage />
    </Suspense>
  );
}
