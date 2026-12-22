/**
 * Places anywhere in the world, from free open data that needs no key:
 *  - Photon (komoot) and Nominatim for finding a city, town or place by name;
 *  - Overpass (OpenStreetMap) for hotels, restaurants, cafés, sights and more around it;
 *  - Wikipedia / Wikidata for descriptions and photos;
 *  - Open-Meteo for the weather.
 *
 * Every answer is kept in MongoDB. A fresh copy is served straight away, and when an upstream
 * service is down the last good copy is served instead, so a search that worked once keeps working.
 */
const express = require('express');
const mongoose = require('mongoose');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();
const UA = 'Tripnest/2.0 (+https://tripnest-app-tawny.vercel.app)';

/* ---------- cache ---------- */

const cacheSchema = new mongoose.Schema({
  _id: String,
  data: mongoose.Schema.Types.Mixed,
  savedAt: Date,
  deleteAt: { type: Date, index: { expireAfterSeconds: 0 } },
});
const ApiCache = mongoose.models.ApiCache || mongoose.model('ApiCache', cacheSchema);
const memory = new Map();

async function cachedCall(key, freshSeconds, load) {
  const now = Date.now();
  const freshFor = (data) => (typeof freshSeconds === 'function' ? freshSeconds(data) : freshSeconds);
  const mem = memory.get(key);
  if (mem && now - mem.savedAt < freshFor(mem.data) * 1000) return mem.data;

  let stored = null;
  const dbReady = mongoose.connection.readyState === 1;
  if (dbReady) {
    try {
      stored = await ApiCache.findById(key).lean().maxTimeMS(3000);
    } catch { /* the cache is optional */ }
  }
  if (stored && now - new Date(stored.savedAt).getTime() < freshFor(stored.data) * 1000) {
    memory.set(key, { data: stored.data, savedAt: new Date(stored.savedAt).getTime() });
    return stored.data;
  }

  try {
    const data = await load();
    memory.set(key, { data, savedAt: now });
    if (memory.size > 500) memory.delete(memory.keys().next().value);
    if (dbReady) ApiCache.updateOne(
      { _id: key },
      { data, savedAt: new Date(now), deleteAt: new Date(now + 60 * 86400 * 1000) },
      { upsert: true },
    ).catch(() => {});
    return data;
  } catch (err) {
    const stale = mem?.data ?? stored?.data;
    if (stale) return stale;
    throw err;
  }
}

/* ---------- HTTP helpers ---------- */

async function getJson(url, { timeout = 9000, ...init } = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { 'User-Agent': UA, Accept: 'application/json', ...(init.headers || {}) },
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.json();
}

/** Starts the next attempt if the previous one is slow or fails; the first good answer wins. */
function firstGood(tasks, staggerMs = 2500) {
  return new Promise((resolve, reject) => {
    let failed = 0;
    let done = false;
    const errors = [];
    tasks.forEach((task, i) => {
      setTimeout(() => {
        if (done) return;
        task().then(
          (v) => { if (!done) { done = true; resolve(v); } },
          (e) => { errors.push(e.message); if (++failed === tasks.length) reject(new Error(errors.join('; '))); },
        );
      }, i * staggerMs);
    });
  });
}

const publicCache = (res, seconds) =>
  res.set('Cache-Control', `public, max-age=300, s-maxage=${seconds}, stale-while-revalidate=604800`);

/* ---------- search ---------- */

const PLACE_TYPES = new Set(['city', 'town', 'village', 'hamlet', 'suburb', 'island', 'county', 'state', 'country', 'locality', 'municipality', 'region', 'district', 'province', 'administrative']);

function fromPhoton(f) {
  const p = f.properties || {};
  const [lon, lat] = f.geometry?.coordinates || [];
  return {
    id: `${p.osm_type || 'X'}${p.osm_id || `${lat},${lon}`}`,
    name: p.name,
    kind: p.osm_value || p.type || 'place',
    area: [p.city !== p.name ? p.city : null, p.state, p.country].filter(Boolean).join(', '),
    country: p.country || '',
    countryCode: (p.countrycode || '').toUpperCase(),
    lat, lon,
    bbox: p.extent ? [p.extent[1], p.extent[0], p.extent[3], p.extent[2]] : null, // south, west, north, east
  };
}

function fromNominatim(r) {
  const a = r.address || {};
  const b = (r.boundingbox || []).map(Number);
  return {
    id: `${(r.osm_type || 'X')[0].toUpperCase()}${r.osm_id}`,
    name: r.name || r.display_name.split(',')[0],
    kind: r.addresstype || r.type || 'place',
    area: [a.state, a.country].filter(Boolean).join(', '),
    country: a.country || '',
    countryCode: (a.country_code || '').toUpperCase(),
    lat: Number(r.lat), lon: Number(r.lon),
    bbox: b.length === 4 ? [b[0], b[2], b[1], b[3]] : null,
  };
}

async function searchPlaces(q) {
  // Two asks in parallel: places only (cities, towns, islands) and everything.
  const photon = async () => {
    const base = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lang=en`;
    const [places, all] = await Promise.all([
      getJson(`${base}&osm_tag=place`, { timeout: 6000 }).catch(() => ({ features: [] })),
      getJson(base, { timeout: 6000 }),
    ]);
    return [...(places.features || []), ...(all.features || [])].map(fromPhoton);
  };
  const nominatim = async () => {
    const d = await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=10&accept-language=en&q=${encodeURIComponent(q)}`, { timeout: 7000 });
    return d.map(fromNominatim);
  };
  const list = await firstGood([photon, nominatim], 3000);
  const seen = new Set();
  return list
    .filter((p) => p.name && Number.isFinite(p.lat) && Number.isFinite(p.lon))
    // Cities and towns first, and an exact name before a partial one: that is what people search for.
    .map((p, i) => ({ p, rank: (PLACE_TYPES.has(p.kind) ? 0 : 10) + (/^(city|town|village|island)$/.test(p.kind) ? 0 : 2) + (p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === q.toLowerCase() ? 0 : 5) + (/aerodrome|airport|station/i.test(`${p.kind} ${p.name}`) ? 20 : 0) + i * 0.05 }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ p }) => p)
    .filter((p) => { const k = `${p.name}|${p.area}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 8);
}

router.get('/search', catchAsync(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q.length < 2) return res.json([]);
  const results = await cachedCall(`search3:${q.toLowerCase()}`, 7 * 86400, () => searchPlaces(q));
  publicCache(res, 86400);
  res.json(results);
}));

/* ---------- places around a point ---------- */

const CATEGORIES = {
  hotels: ['nwr["tourism"~"^(hotel|hostel|guest_house|motel|apartment|chalet|resort)$"]["name"]'],
  food: ['nwr["amenity"~"^(restaurant|fast_food|food_court)$"]["name"]'],
  cafes: ['nwr["amenity"~"^(cafe|ice_cream)$"]["name"]', 'nwr["shop"="bakery"]["name"]'],
  sights: [
    'nwr["tourism"~"^(attraction|viewpoint|museum|gallery|theme_park|zoo|aquarium)$"]["name"]',
    'nwr["historic"~"^(monument|castle|fort|palace|ruins|archaeological_site|city_gate|memorial|church|mosque|temple)$"]["name"]',
    'nwr["amenity"="place_of_worship"]["name"]["wikidata"]',
  ],
  nature: ['nwr["leisure"~"^(park|garden|nature_reserve|beach_resort)$"]["name"]', 'nwr["natural"~"^(beach|peak|waterfall|cave_entrance)$"]["name"]'],
  nightlife: ['nwr["amenity"~"^(bar|pub|nightclub|biergarten)$"]["name"]'],
  shopping: ['nwr["shop"~"^(mall|department_store|gift|souvenir|books|clothes|crafts|art)$"]["name"]', 'nwr["amenity"="marketplace"]["name"]'],
};

const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

function overpass(query) {
  return firstGood(OVERPASS.map((url) => () =>
    getJson(url, {
      method: 'POST',
      timeout: 20000,
      // Overpass refuses "Accept: application/json" (406); it sends JSON because the query asks for it.
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: '*/*' },
      body: `data=${encodeURIComponent(query)}`,
    }).then((d) => { if (!Array.isArray(d.elements)) throw new Error('bad answer'); return d.elements; }),
  ), 3000);
}

function distanceKm(aLat, aLon, bLat, bLon) {
  const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLon - aLon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const pretty = (v) => (v ? String(v).replace(/_/g, ' ').replace(/;/g, ', ') : '');

function kindOf(t) {
  return pretty(t.tourism || t.historic || t.amenity || t.leisure || t.natural || t.shop || 'place');
}

function commons(t) {
  const raw = t.image || t.wikimedia_commons || '';
  if (/^https:\/\/upload\.wikimedia\.org\//.test(raw)) return raw;
  const file = /^File:(.+)$/i.exec(raw)?.[1];
  return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=640` : '';
}

function toPlace(el, lat, lon, category) {
  const t = el.tags || {};
  const pLat = el.lat ?? el.center?.lat;
  const pLon = el.lon ?? el.center?.lon;
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const stars = parseFloat(t.stars);
  const score =
    (t.wikidata ? 4 : 0) + (t.wikipedia ? 3 : 0) + (t.website || t['contact:website'] ? 2 : 0) +
    (t.opening_hours ? 1 : 0) + (commons(t) ? 2 : 0) + (stars ? stars / 2 : 0) + (t['name:en'] ? 1 : 0) - (t.fromWiki ? 4 : 0);
  return {
    id: `${el.type[0]}${el.id}`,
    name: t['name:en'] || t.name,
    localName: t['name:en'] && t.name !== t['name:en'] ? t.name : '',
    category,
    kind: kindOf(t),
    cuisine: pretty(t.cuisine),
    stars: Number.isFinite(stars) ? stars : null,
    address: [street, t['addr:city']].filter(Boolean).join(', '),
    website: t.website || t['contact:website'] || '',
    phone: t.phone || t['contact:phone'] || '',
    hours: t.opening_hours || '',
    wheelchair: t.wheelchair === 'yes',
    internet: ['wlan', 'yes'].includes(t.internet_access),
    wikidata: t.wikidata || '',
    wikipedia: t.wikipedia || '',
    image: commons(t),
    lat: pLat, lon: pLon,
    distanceKm: Math.round(distanceKm(lat, lon, pLat, pLon) * 10) / 10,
    score,
    osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
  };
}

/** Photo from Wikidata (P18) for places that have a Wikidata entry. */
async function wikidataPhotos(places) {
  const need = places.filter((p) => !p.image && p.wikidata).slice(0, 45);
  if (!need.length) return;
  try {
    const ids = need.map((p) => p.wikidata).join('|');
    const d = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${ids}`, { timeout: 7000 });
    for (const p of need) {
      const file = d.entities?.[p.wikidata]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
      if (file) p.image = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=640`;
    }
  } catch { /* photos are a bonus */ }
}

/** The photo a hotel or restaurant shows for itself: the og:image of its own website. */
const SKIP_SITES = /(facebook|instagram|tiktok|twitter|x)\.com|linktr\.ee|wa\.me/i;
async function websitePhoto(site) {
  const url = site.startsWith('http') ? site : `https://${site}`;
  if (SKIP_SITES.test(url)) return '';
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TripnestBot/2.0; +https://tripnest-app-tawny.vercel.app)', Accept: 'text/html' },
      redirect: 'follow',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok || !/html/i.test(res.headers.get('content-type') || '')) return '';
    const html = (await res.text()).slice(0, 200000);
    const tag = /<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]*>/i.exec(html)?.[0] || '';
    let img = /content=["']([^"']+)["']/i.exec(tag)?.[1] || '';
    if (!img) return '';
    img = new URL(img.replace(/&amp;/g, '&'), res.url).href;
    return /^https:\/\//.test(img) && !/logo|favicon|icon|placeholder|default/i.test(img) ? img : '';
  } catch {
    return '';
  }
}

async function websitePhotos(places) {
  const need = places.filter((p) => !p.image && p.website).slice(0, 40);
  const found = await Promise.all(need.map((p) => websitePhoto(p.website)));
  need.forEach((p, i) => { if (found[i]) p.image = found[i]; });
}

/** Real photos taken right at the place, from Wikimedia Commons (one request for the whole area). */
async function commonsPhotos(places, lat, lon, radius) {
  const need = places.filter((p) => !p.image);
  if (!need.length) return;
  try {
    const d = await getJson(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&list=geosearch&gsnamespace=6&gscoord=${lat}|${lon}&gsradius=${Math.min(radius, 10000)}&gslimit=500`,
      { timeout: 8000 },
    );
    const photos = (d.query?.geosearch || [])
      .filter((f) => /\.(jpe?g)$/i.test(f.title) && !/map|plan|logo|flag|coat of arms|diagram|scan|panorama/i.test(f.title))
      .map((f) => ({
        lat: f.lat,
        lon: f.lon,
        url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f.title.replace(/^File:/, ''))}?width=640`,
        used: false,
      }));
    for (const p of need) {
      let best = null;
      let bestKm = 0.08; // within 80 m, so the photo shows this place and not the next street
      for (const ph of photos) {
        if (ph.used) continue;
        const km = distanceKm(p.lat, p.lon, ph.lat, ph.lon);
        if (km < bestKm) { best = ph; bestKm = km; }
      }
      if (best) { p.image = best.url; best.used = true; }
    }
  } catch { /* photos are a bonus */ }
}

/** Places found by the search engine get their full OpenStreetMap details (website, stars, hours, photo). */
async function addOsmDetails(elements) {
  const byType = { node: [], way: [], relation: [] };
  elements.forEach((el) => { if (byType[el.type] && el.id) byType[el.type].push(el); });
  await Promise.all(Object.entries(byType).map(async ([type, list]) => {
    for (let i = 0; i < list.length; i += 100) {
      const chunk = list.slice(i, i + 100);
      try {
        const d = await getJson(`https://api.openstreetmap.org/api/0.6/${type}s.json?${type}s=${chunk.map((e) => e.id).join(',')}`, { timeout: 7000 });
        const tags = new Map((d.elements || []).map((e) => [e.id, e.tags || {}]));
        chunk.forEach((el) => { el.tags = { ...(tags.get(el.id) || {}), ...Object.fromEntries(Object.entries(el.tags).filter(([, v]) => v)) }; });
      } catch { /* details are a bonus */ }
    }
  }));
}

async function addPhotos(places, lat, lon, radius) {
  await Promise.all([wikidataPhotos(places), websitePhotos(places)]);
  await commonsPhotos(places, lat, lon, radius);
}

/** Second source: the Photon search engine (komoot), asked for each kind of place inside the area. */
const PHOTON_TERMS = {
  hotels: [['hotel', ['tourism:hotel', 'tourism:motel', 'tourism:resort']], ['guest house', ['tourism:guest_house', 'tourism:apartment', 'tourism:chalet']], ['hostel', ['tourism:hostel']]],
  food: [['restaurant', ['amenity:restaurant']], ['fast food', ['amenity:fast_food']]],
  cafes: [['cafe', ['amenity:cafe']], ['bakery', ['shop:bakery']]],
  sights: [['museum', ['tourism:museum', 'tourism:gallery']], ['attraction', ['tourism:attraction', 'tourism:viewpoint']], ['monument', ['historic:monument', 'historic:castle', 'historic:memorial', 'historic:ruins']]],
  nature: [['park', ['leisure:park', 'leisure:garden']], ['beach', ['natural:beach']]],
  nightlife: [['bar', ['amenity:bar', 'amenity:pub']], ['club', ['amenity:nightclub']]],
  shopping: [['mall', ['shop:mall', 'shop:department_store']], ['market', ['amenity:marketplace']], ['souvenir', ['shop:gift', 'shop:souvenir', 'shop:crafts']]],
};

async function photonPlaces(lat, lon, category, radius) {
  const dLat = radius / 111000;
  const dLon = radius / (111000 * Math.cos((lat * Math.PI) / 180));
  const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat].map((n) => n.toFixed(5)).join(',');
  const lists = await Promise.all(PHOTON_TERMS[category].map(async ([q, tags]) => {
    const filter = tags.map((t) => `&osm_tag=${encodeURIComponent(t)}`).join('');
    try {
      const d = await getJson(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&bbox=${bbox}&limit=50&lang=en${filter}`, { timeout: 8000 });
      return d.features || [];
    } catch {
      return [];
    }
  }));
  return lists.flat().map((f) => {
    const p = f.properties || {};
    const [fLon, fLat] = f.geometry.coordinates;
    return {
      type: { N: 'node', W: 'way', R: 'relation' }[p.osm_type] || 'node',
      id: p.osm_id,
      lat: fLat,
      lon: fLon,
      tags: { name: p.name, [p.osm_key]: p.osm_value, 'addr:street': p.street, 'addr:housenumber': p.housenumber, 'addr:city': p.city },
    };
  }).filter((el) => el.tags.name);
}

let overpassDownUntil = 0;

const withDeadline = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('too slow')), ms))]);

// Wikipedia articles near a point that are not places to visit.
const NOT_A_SIGHT = /\b(ministry|government|agency|company|corporation|broadcasting|newspaper|bank|school|university|college|hospital|station|railway|line|ward|district|neighbou?rhood|municipality|prefecture|era|period|war|battle|siege|incident|election|embassy|office|headquarters|court|police|stock exchange|hotel|street|road|avenue|expressway|subway|metro|airport|people|born|family)\b/i;

/** When OpenStreetMap servers are all busy, sights still come from Wikipedia articles nearby. */
async function wikipediaSights(lat, lon, radius) {
  const d = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=${Math.min(radius, 10000)}&ggslimit=60&prop=coordinates|pageimages|description&piprop=thumbnail&pithumbsize=640`, { timeout: 8000 });
  return Object.values(d.query?.pages || {})
    .filter((p) => p.coordinates?.[0] && !/^(List of|Geography of|History of)/.test(p.title))
    .filter((p) => !NOT_A_SIGHT.test(`${p.title} ${p.description || ''}`))
    .map((p) => ({
      type: 'node', id: p.pageid, lat: p.coordinates[0].lat, lon: p.coordinates[0].lon,
      tags: { name: p.title, tourism: 'attraction', wikipedia: `en:${p.title}`, description: p.description || '', image: p.thumbnail?.source || '', fromWiki: 'yes' },
    }));
}

async function loadPlaces(lat, lon, category, radius) {
  const lines = CATEGORIES[category].map((q) => `${q}(around:${radius},${lat},${lon});`).join('');
  let elements;
  let source = 'osm';
  // The search engine starts at once, so a busy OpenStreetMap server costs a few seconds, not thirty.
  const backup = Promise.all([
    photonPlaces(lat, lon, category, radius).then(async (found) => { await addOsmDetails(found); return found; }),
    category === 'sights' ? wikipediaSights(lat, lon, radius).catch(() => []) : [],
  ]).then(([a, b]) => [...a, ...b]);
  backup.catch(() => {});
  try {
    if (Date.now() < overpassDownUntil) throw new Error('OpenStreetMap servers were busy a moment ago');
    elements = await withDeadline(overpass(`[out:json][timeout:15];(${lines});out center tags 400;`), 9000);
  } catch (err) {
    overpassDownUntil = Date.now() + 2 * 60 * 1000;
    source = 'fallback';
    elements = await backup;
    if (!elements.length) throw err;
  }
  const seen = new Set();
  const places = elements
    .filter((el) => el.tags?.name && (el.lat ?? el.center?.lat) != null)
    .map((el) => toPlace(el, lat, lon, category))
    .filter((p) => { const k = p.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm)
    .slice(0, 150);
  await addPhotos(places, lat, lon, radius);
  // Places with a real photo go a little higher in "best match".
  places.forEach((p) => { if (p.image) p.score += 1.5; });
  places.sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm);
  return { source, places };
}

router.get('/nearby', catchAsync(async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const category = String(req.query.category || 'sights');
  const radius = Math.min(Math.max(Number(req.query.radius) || 5000, 500), 25000);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return res.status(400).json({ message: 'lat and lon are required' });
  }
  if (!CATEGORIES[category]) return res.status(400).json({ message: `Unknown category: ${category}` });
  // About 1 km grid, so people searching the same city share one copy.
  const key = `nearby5:${category}:${radius}:${lat.toFixed(2)},${lon.toFixed(2)}`;
  // Full OpenStreetMap answers stay fresh for days; a fallback answer is replaced after an hour.
  const { source, places } = await cachedCall(key, (d) => (d.source === 'osm' ? 3 * 86400 : 3600), () => loadPlaces(lat, lon, category, radius));
  publicCache(res, source === 'osm' ? 86400 : 600);
  res.json({ category, radius, source, count: places.length, places });
}));

/* ---------- about a place: description, photo, weather ---------- */

async function wikiSummary(name, lat, lon) {
  const summary = async (title) => {
    try {
      const s = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`, { timeout: 6000 });
      return s.type === 'standard' ? s : null;
    } catch {
      return null;
    }
  };
  // Only the article about the place itself counts, and only if it sits near the point
  // ("Paris" in France, not Texas; never an article that merely starts with the name).
  const near = (s, km) => s?.coordinates && distanceKm(lat, lon, s.coordinates.lat, s.coordinates.lon) < km;
  let page = await summary(name);
  if (!near(page, 60)) {
    page = null;
    try {
      const geo = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&list=geosearch&gscoord=${lat}|${lon}&gsradius=10000&gslimit=100`, { timeout: 6000 });
      const want = name.toLowerCase();
      const hit = (geo.query?.geosearch || []).find((g) => {
        const t = g.title.toLowerCase();
        return t === want || t.startsWith(`${want},`) || t.startsWith(`${want} (`);
      });
      if (hit) page = await summary(hit.title);
    } catch { /* no article */ }
  }
  if (!page) return null;
  return {
    title: page.title,
    extract: page.extract || '',
    image: page.originalimage?.source || page.thumbnail?.source || '',
    url: page.content_urls?.desktop?.page || '',
  };
}

async function weather(lat, lon) {
  try {
    const d = await getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`,
      { timeout: 6000 },
    );
    return {
      now: { temp: d.current?.temperature_2m, code: d.current?.weather_code, wind: d.current?.wind_speed_10m },
      days: (d.daily?.time || []).map((date, i) => ({
        date,
        code: d.daily.weather_code[i],
        max: d.daily.temperature_2m_max[i],
        min: d.daily.temperature_2m_min[i],
        rain: d.daily.precipitation_probability_max?.[i] ?? null,
      })),
      timezone: d.timezone,
    };
  } catch {
    return null;
  }
}

router.get('/about', catchAsync(async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const name = String(req.query.name || '').trim().slice(0, 100);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !name) return res.status(400).json({ message: 'name, lat and lon are required' });
  const key = `about2:${name.toLowerCase()}:${lat.toFixed(2)},${lon.toFixed(2)}`;
  const [summary, forecast] = await Promise.all([
    cachedCall(key, 14 * 86400, async () => (await wikiSummary(name, lat, lon)) || { title: name, extract: '', image: '', url: '' }),
    cachedCall(`weather:${lat.toFixed(1)},${lon.toFixed(1)}`, 3 * 3600, async () => {
      const w = await weather(lat, lon);
      if (!w) throw new Error('no weather');
      return w;
    }).catch(() => null),
  ]);
  publicCache(res, 3 * 3600);
  res.json({ summary, weather: forecast });
}));

module.exports = router;
