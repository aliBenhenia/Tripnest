/** Worldwide places, through Tripnest's own API (which caches the open-data services behind it). */
import {
  BedDouble, UtensilsCrossed, Coffee, Landmark, Trees, Martini, ShoppingBag, type LucideIcon,
} from 'lucide-react';

const API = `${process.env.NEXT_PUBLIC_API_URL || ''}/api/places`;

export interface PlaceHit {
  id: string;
  name: string;
  kind: string;
  area: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  bbox: [number, number, number, number] | null;
}

export interface Place {
  id: string;
  name: string;
  localName: string;
  category: CategoryId;
  kind: string;
  cuisine: string;
  stars: number | null;
  address: string;
  website: string;
  phone: string;
  hours: string;
  wheelchair: boolean;
  internet: boolean;
  wikidata: string;
  wikipedia: string;
  image: string;
  lat: number;
  lon: number;
  distanceKm: number;
  score: number;
  osmUrl: string;
}

export interface About {
  summary: { title: string; extract: string; image: string; url: string } | null;
  weather: {
    now: { temp: number; code: number; wind: number };
    days: { date: string; code: number; max: number; min: number; rain: number | null }[];
    timezone: string;
  } | null;
}

export type CategoryId = 'sights' | 'hotels' | 'food' | 'cafes' | 'nature' | 'nightlife' | 'shopping';

export const CATEGORIES: { id: CategoryId; label: string; icon: LucideIcon }[] = [
  { id: 'sights', label: 'Things to see', icon: Landmark },
  { id: 'hotels', label: 'Places to stay', icon: BedDouble },
  { id: 'food', label: 'Restaurants', icon: UtensilsCrossed },
  { id: 'cafes', label: 'Cafés', icon: Coffee },
  { id: 'nature', label: 'Parks & beaches', icon: Trees },
  { id: 'nightlife', label: 'Nightlife', icon: Martini },
  { id: 'shopping', label: 'Shopping', icon: ShoppingBag },
];

async function get<T>(url: string, signal?: AbortSignal, tries = 2): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal });
      if (res.ok) return res.json();
      last = new Error((await res.json().catch(() => null))?.message || `Error ${res.status}`);
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      last = e;
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  throw last instanceof Error ? last : new Error('The service could not be reached');
}

export const searchPlaces = (q: string, signal?: AbortSignal) =>
  get<PlaceHit[]>(`${API}/search?v=3&q=${encodeURIComponent(q)}`, signal, 1);

export const nearby = (lat: number, lon: number, category: CategoryId, radius: number, signal?: AbortSignal) =>
  get<{ places: Place[] }>(`${API}/nearby?v=5&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&category=${category}&radius=${radius}`, signal, 3)
    .then((d) => d.places);

export const about = (name: string, lat: number, lon: number, signal?: AbortSignal) =>
  get<About>(`${API}/about?v=2&name=${encodeURIComponent(name)}&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`, signal);

/** Link to a destination page. */
export const placeHref = (p: { name: string; lat: number; lon: number; country?: string; area?: string; countryCode?: string; cc?: string }) =>
  `/place?${new URLSearchParams({
    name: p.name,
    lat: p.lat.toFixed(4),
    lon: p.lon.toFixed(4),
    ...(p.area || p.country ? { area: p.area || p.country || '' } : {}),
    ...(p.countryCode || p.cc ? { cc: (p.countryCode || p.cc || '').toLowerCase() } : {}),
  })}`;

/** WMO weather codes in words. */
export function weatherLabel(code: number): { label: string; emoji: string } {
  if (code === 0) return { label: 'Clear', emoji: '☀️' };
  if (code <= 2) return { label: 'Partly cloudy', emoji: '⛅' };
  if (code === 3) return { label: 'Cloudy', emoji: '☁️' };
  if (code <= 48) return { label: 'Fog', emoji: '🌫️' };
  if (code <= 57) return { label: 'Drizzle', emoji: '🌦️' };
  if (code <= 67) return { label: 'Rain', emoji: '🌧️' };
  if (code <= 77) return { label: 'Snow', emoji: '❄️' };
  if (code <= 82) return { label: 'Showers', emoji: '🌦️' };
  if (code <= 86) return { label: 'Snow showers', emoji: '🌨️' };
  return { label: 'Storm', emoji: '⛈️' };
}

/** Small flag picture (emoji flags do not show on Windows). */
export const flagUrl = (code: string) => (code && code.length === 2 ? `https://flagcdn.com/w40/${code.toLowerCase()}.png` : '');
