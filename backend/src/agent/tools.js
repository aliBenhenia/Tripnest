/**
 * The agent's tools: Tripnest's own public data (/api/places), plus the
 * plain maths that turns a list of places into a day you can actually walk.
 *
 * Nothing here needs an AI model, so a plan can always be built from it.
 */
const CATEGORIES = ['sights', 'food', 'cafes', 'hotels', 'nature', 'nightlife', 'shopping'];
const SITE = 'https://tripnest-app-tawny.vercel.app';

function api(base) {
  return async (path, timeout = 40000) => {
    const res = await fetch(`${base}/api/places${path}`, { signal: AbortSignal.timeout(timeout) });
    if (!res.ok) throw new Error(`Tripnest returned ${res.status}`);
    return res.json();
  };
}

function km(a, b) {
  const R = 6371;
  const r = (d) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** WMO weather code in a few words. */
function sky(code) {
  if (code == null) return '';
  if (code === 0) return 'Sunny';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Cloudy';
  if (code <= 48) return 'Foggy';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  return 'Storms';
}

const wet = (w) => w && ((w.rain ?? 0) >= 60 || (w.code >= 51 && w.code <= 99 && (w.rain ?? 0) >= 40));

/** A place as stored in the agent's pool and sent to the browser. */
function toStop(p, id) {
  return {
    id,
    name: p.name,
    category: p.category,
    kind: p.kind || '',
    cuisine: p.cuisine || '',
    hours: p.hours || '',
    image: p.image || '',
    address: p.address || '',
    website: p.website || '',
    wheelchair: Boolean(p.wheelchair),
    lat: p.lat,
    lon: p.lon,
    osmUrl: p.osmUrl || '',
  };
}

const cityLink = (c) => `${SITE}/place?${new URLSearchParams({ name: c.name, lat: String(c.lat), lon: String(c.lon), ...(c.area ? { area: c.area } : {}) })}`;

/**
 * Pool of real places the agent may use. Each gets a short id (p1, p2, ...),
 * so a model can only pick places that exist.
 */
class Pool {
  constructor(items = []) {
    this.byId = new Map();
    this.byKey = new Map();
    for (const s of items) this.add(s, s.id);
  }

  add(place, id) {
    if (!place?.name || !Number.isFinite(place.lat)) return null;
    const key = `${place.name.toLowerCase()}|${place.lat.toFixed(4)}`;
    if (this.byKey.has(key)) return this.byKey.get(key);
    const pid = id || `p${this.byId.size + 1}`;
    const stop = { ...toStop(place, pid), category: place.category };
    this.byId.set(pid, stop);
    this.byKey.set(key, stop);
    return stop;
  }

  get(id) { return this.byId.get(String(id).trim()); }

  of(category) { return [...this.byId.values()].filter((s) => s.category === category); }

  list() { return [...this.byId.values()]; }
}

function makeTools(base) {
  const get = api(base);
  return {
    async search(query) {
      return get(`/search?q=${encodeURIComponent(query)}`, 15000);
    },
    async guide(name, lat, lon) {
      return get(`/about?name=${encodeURIComponent(name)}&lat=${lat}&lon=${lon}`, 15000);
    },
    async nearby(lat, lon, category, radiusKm = 6, timeout = 40000) {
      if (!CATEGORIES.includes(category)) throw new Error(`Unknown category ${category}`);
      const data = await get(`/nearby?lat=${lat}&lon=${lon}&category=${category}&radius=${Math.round(radiusKm * 1000)}`, timeout);
      return (data.places || []).filter((p) => p.name).map((p) => ({ ...p, category }));
    },
  };
}

/* ---------- turning picks into a day you can walk ---------- */

const MINUTES = { sights: 90, nature: 105, cafes: 40, food: 70, nightlife: 90, shopping: 60, hotels: 0 };
const WALK_KMH = 4.5;
const DETOUR = 1.3; // streets are not straight lines

/** Visits in walking order; café after the first visit, meals and bars last. */
function orderDay(stops) {
  const meals = stops.filter((s) => s.category === 'food');
  const cafes = stops.filter((s) => s.category === 'cafes');
  const late = stops.filter((s) => s.category === 'nightlife');
  let visits = stops.filter((s) => !['food', 'cafes', 'nightlife', 'hotels'].includes(s.category));

  // Nearest neighbour from the visit furthest from the others' middle: a simple loop with no back-tracking.
  if (visits.length > 2) {
    const mid = { lat: visits.reduce((a, s) => a + s.lat, 0) / visits.length, lon: visits.reduce((a, s) => a + s.lon, 0) / visits.length };
    let current = visits.reduce((a, s) => (km(s, mid) > km(a, mid) ? s : a));
    const left = visits.filter((s) => s !== current);
    const route = [current];
    while (left.length) {
      left.sort((a, b) => km(current, a) - km(current, b));
      current = left.shift();
      route.push(current);
    }
    visits = route;
  }

  const day = [];
  const nearest = (list, from) => (from ? [...list].sort((a, b) => km(from, a) - km(from, b)) : list);
  visits.forEach((v, i) => {
    day.push(v);
    if (i === 0) nearest(cafes, v).slice(0, 1).forEach((c) => day.push(c));
    if (i === Math.floor((visits.length - 1) / 2) && meals.length > 1) day.push(nearest(meals, v)[0]);
  });
  for (const c of cafes) if (!day.includes(c)) day.splice(Math.min(1, day.length), 0, c);
  for (const m of nearest(meals, day[day.length - 1])) if (!day.includes(m)) day.push(m);
  for (const b of late) day.push(b);
  return day;
}

const clock = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/** Times, walking legs and a Google Maps walking route for one day. */
function timeDay(stops) {
  let t = 9 * 60 + 30;
  let walk = 0;
  const lastMeal = stops.map((s) => s.category).lastIndexOf('food');
  const out = stops.map((s, i) => {
    const leg = i ? km(stops[i - 1], s) * DETOUR : 0;
    walk += leg;
    t += Math.round((leg / WALK_KMH) * 60);
    if (s.category === 'nightlife') t = Math.max(t, 21 * 60 + 30);
    else if (s.category === 'food' && i === lastMeal) t = Math.max(t, 19 * 60 + 30);
    else if (s.category === 'food') t = Math.max(t, 12 * 60 + 30);
    const at = clock(Math.round(t / 5) * 5);
    t += MINUTES[s.category] ?? 60;
    return { ...s, time: at, walkFromPrevKm: i ? Math.round(leg * 10) / 10 : null };
  });
  const pts = out.map((s) => `${s.lat},${s.lon}`);
  const mapsUrl = pts.length > 1
    ? `https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=${pts[0]}&destination=${pts[pts.length - 1]}${pts.length > 2 ? `&waypoints=${encodeURIComponent(pts.slice(1, -1).slice(0, 8).join('|'))}` : ''}`
    : pts.length ? `https://www.google.com/maps/search/?api=1&query=${pts[0]}` : '';
  return { stops: out, walkKm: Math.round(walk * 10) / 10, mapsUrl };
}

/** Moves parks and beaches off rainy days onto dry ones. Returns what moved. */
function dodgeRain(days) {
  const moves = [];
  for (const d of days) {
    if (!wet(d.weather)) continue;
    for (const s of d.stops.filter((x) => x.category === 'nature')) {
      const dry = days.find((o) => o !== d && o.weather && !wet(o.weather) && o.stops.some((x) => x.category === 'sights'));
      if (!dry) break;
      const swap = dry.stops.find((x) => x.category === 'sights');
      d.stops[d.stops.indexOf(s)] = swap;
      dry.stops[dry.stops.indexOf(swap)] = s;
      moves.push(`Moved ${s.name} to day ${dry.day}: rain is likely on day ${d.day}.`);
    }
  }
  return moves;
}

function packing(days) {
  const w = days.map((d) => d.weather).filter(Boolean);
  if (!w.length) return [];
  const list = [];
  const max = Math.max(...w.map((x) => x.max));
  const min = Math.min(...w.map((x) => x.min));
  if (w.some(wet)) list.push('Umbrella or rain jacket');
  if (min <= 8) list.push('Warm coat and layers');
  else if (min <= 14) list.push('A light jacket for the evenings');
  if (max >= 27) list.push('Sun cream, hat and a water bottle');
  if (w.some((x) => x.code >= 71 && x.code <= 77)) list.push('Waterproof shoes');
  list.push('Comfortable walking shoes');
  return list;
}

/**
 * Builds the final plan from day picks (lists of pool ids). Used both when a
 * model chose the places and when Tripnest chose them alone.
 */
function finishPlan({ pool, city, about, picks, title, summary, engine, extraNotes = [] }) {
  const forecast = about?.weather?.days || [];
  let days = picks.map((p, i) => ({
    day: i + 1,
    theme: p.theme || '',
    tip: p.tip || '',
    weather: forecast[i] ? { ...forecast[i], label: sky(forecast[i].code) } : null,
    stops: (p.stops || []).map((id) => pool.get(id)).filter(Boolean),
  })).filter((d) => d.stops.length);
  const notes = [...extraNotes, ...dodgeRain(days)];
  days = days.map((d, i) => ({ ...d, day: i + 1, ...timeDay(orderDay(d.stops)) }));
  return {
    title: title || `${days.length} ${days.length === 1 ? 'day' : 'days'} in ${city.name}`,
    summary: summary || '',
    place: { name: city.name, area: city.area || '', country: city.country || '', lat: city.lat, lon: city.lon, url: cityLink(city) },
    about: about?.summary?.extract ? about.summary.extract.slice(0, 600) : '',
    photo: about?.summary?.image || '',
    days,
    notes,
    packing: packing(days),
    pool: pool.list(),
    engine,
    createdAt: new Date().toISOString(),
  };
}

module.exports = { CATEGORIES, makeTools, Pool, finishPlan, sky, wet, km };
