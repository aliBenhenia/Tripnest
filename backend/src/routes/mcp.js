/**
 * Tripnest as an MCP server, so AI agents (Claude, ChatGPT, Cursor, any MCP
 * client) can search places, read a city guide and plan trips.
 *
 * Endpoint: POST /api/mcp  (Streamable HTTP, stateless, JSON responses)
 *
 * Every tool is read-only and uses the same public endpoints as the website
 * (/api/places/*), so answers, caching and fallbacks are identical, and the
 * agent can never touch anyone's account or saved trips.
 */
const express = require('express');
const cors = require('cors');
const { z } = require('zod');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');

const router = express.Router();
const SITE = 'https://tripnest-app-tawny.vercel.app';
const CATEGORIES = ['sights', 'food', 'cafes', 'hotels', 'nature', 'nightlife', 'shopping'];

/** Calls Tripnest's own public API on the same deployment. */
function api(base) {
  return async (path) => {
    const res = await fetch(`${base}/api/places${path}`, { signal: AbortSignal.timeout(45000) });
    if (!res.ok) throw new Error(`Tripnest returned ${res.status}`);
    return res.json();
  };
}

const text = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });
const fail = (message) => ({ isError: true, content: [{ type: 'text', text: message }] });
const slim = (p) => ({
  name: p.name,
  kind: p.kind,
  distance_km: p.distanceKm != null ? Number(p.distanceKm.toFixed(2)) : undefined,
  address: p.address || undefined,
  stars: p.stars || undefined,
  cuisine: p.cuisine || undefined,
  website: p.website || undefined,
  image: p.image || undefined,
  lat: p.lat,
  lon: p.lon,
});
const cityLink = (place) => `${SITE}/place?${new URLSearchParams({ name: place.name, lat: String(place.lat), lon: String(place.lon), ...(place.area ? { area: place.area } : {}) })}`;

function buildServer(base) {
  const get = api(base);
  const server = new McpServer(
    { name: 'tripnest', title: 'Tripnest trip planner', version: '1.0.0', websiteUrl: SITE },
    {
      instructions:
        'Tripnest finds places anywhere in the world from open data (OpenStreetMap, Wikipedia, Open-Meteo). ' +
        'Usual flow: search_places to get coordinates, then city_guide, find_nearby or plan_trip with those coordinates. ' +
        'All tools are read-only. Link people to the Tripnest page for a place when it helps.',
    },
  );

  const readOnly = { readOnlyHint: true, openWorldHint: true, idempotentHint: true };

  server.registerTool(
    'search_places',
    {
      title: 'Search places',
      description: 'Find a city, town, island or landmark anywhere in the world. Returns names with coordinates, best match first.',
      inputSchema: { query: z.string().min(2).max(100).describe('Place name, e.g. "Lisbon" or "Chefchaouen"') },
      annotations: readOnly,
    },
    async ({ query }) => {
      try {
        const results = await get(`/search?q=${encodeURIComponent(query)}`);
        if (!results.length) return text({ query, results: [], note: 'Nothing found. Try another spelling or a nearby city.' });
        return text({ query, results: results.map((p) => ({ ...p, tripnest_url: cityLink(p) })) });
      } catch (e) {
        return fail(`Search failed: ${e.message}`);
      }
    },
  );

  server.registerTool(
    'city_guide',
    {
      title: 'City guide',
      description: 'A short description of a place (from Wikipedia) and its weather now and for the next 7 days.',
      inputSchema: {
        name: z.string().min(1).max(100),
        lat: z.number().min(-90).max(90),
        lon: z.number().min(-180).max(180),
      },
      annotations: readOnly,
    },
    async ({ name, lat, lon }) => {
      try {
        const about = await get(`/about?name=${encodeURIComponent(name)}&lat=${lat}&lon=${lon}`);
        return text({ ...about, tripnest_url: cityLink({ name, lat, lon }) });
      } catch (e) {
        return fail(`Could not load the guide: ${e.message}`);
      }
    },
  );

  server.registerTool(
    'find_nearby',
    {
      title: 'Find places nearby',
      description: `Places around a point, best first. Categories: ${CATEGORIES.join(', ')}.`,
      inputSchema: {
        lat: z.number().min(-90).max(90),
        lon: z.number().min(-180).max(180),
        category: z.enum(CATEGORIES).default('sights'),
        radius_km: z.number().min(0.5).max(25).default(5),
        limit: z.number().int().min(1).max(40).default(12),
      },
      annotations: readOnly,
    },
    async ({ lat, lon, category, radius_km, limit }) => {
      try {
        const data = await get(`/nearby?lat=${lat}&lon=${lon}&category=${category}&radius=${Math.round(radius_km * 1000)}`);
        return text({ category, radius_km, count: data.count, places: data.places.slice(0, limit).map(slim) });
      } catch (e) {
        return fail(`Could not load nearby places: ${e.message}`);
      }
    },
  );

  server.registerTool(
    'plan_trip',
    {
      title: 'Plan a trip',
      description: 'A day-by-day plan for a place: sights for the morning and afternoon, a café and a dinner spot each day, plus the weather. Uses real places from OpenStreetMap.',
      inputSchema: {
        place: z.string().min(2).max(100).describe('City or town, e.g. "Kyoto"'),
        days: z.number().int().min(1).max(7).default(3),
        include_nature: z.boolean().default(true).describe('Mix parks, beaches and viewpoints into the plan'),
      },
      annotations: readOnly,
    },
    async ({ place, days, include_nature }) => {
      try {
        const [city] = await get(`/search?q=${encodeURIComponent(place)}`);
        if (!city) return fail(`No place called "${place}" was found.`);
        const q = `lat=${city.lat}&lon=${city.lon}&radius=6000`;
        const [about, sights, nature, cafes, food] = await Promise.all([
          get(`/about?name=${encodeURIComponent(city.name)}&lat=${city.lat}&lon=${city.lon}`).catch(() => null),
          get(`/nearby?${q}&category=sights`).catch(() => ({ places: [] })),
          include_nature ? get(`/nearby?${q}&category=nature`).catch(() => ({ places: [] })) : { places: [] },
          get(`/nearby?${q}&category=cafes`).catch(() => ({ places: [] })),
          get(`/nearby?${q}&category=food`).catch(() => ({ places: [] })),
        ]);
        // Alternate sights and nature so no day is all museums.
        const visits = [];
        const s = sights.places || [];
        const n = nature.places || [];
        for (let i = 0; visits.length < days * 2 && (i < s.length || i < n.length); i += 1) {
          if (s[i]) visits.push(s[i]);
          if (n[i] && visits.length < days * 2 && i % 2 === 1) visits.push(n[i]);
        }
        const plan = Array.from({ length: days }, (_, d) => ({
          day: d + 1,
          weather: about?.weather?.days?.[d] || undefined,
          morning: visits[d * 2] ? slim(visits[d * 2]) : undefined,
          coffee: cafes.places?.[d] ? slim(cafes.places[d]) : undefined,
          afternoon: visits[d * 2 + 1] ? slim(visits[d * 2 + 1]) : undefined,
          dinner: food.places?.[d] ? slim(food.places[d]) : undefined,
        }));
        return text({
          place: { name: city.name, area: city.area, country: city.country, lat: city.lat, lon: city.lon },
          about: about?.summary?.extract || undefined,
          plan,
          tripnest_url: cityLink(city),
          note: 'Opening hours are not included; check before going.',
        });
      } catch (e) {
        return fail(`Could not plan the trip: ${e.message}`);
      }
    },
  );

  return server;
}

// Any MCP client or inspector may call this, from anywhere.
router.use(cors({ origin: '*', exposedHeaders: ['Mcp-Session-Id'] }));
router.use(express.json({ limit: '100kb' }));

router.post('/', async (req, res) => {
  const base = process.env.SELF_URL || `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}`;
  const server = buildServer(base);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on('close', () => {
    transport.close();
    server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('MCP error:', err.message);
    if (!res.headersSent) res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal error' }, id: null });
  }
});

// Stateless server: no streams to open and no sessions to end.
const notAllowed = (req, res) =>
  res.status(405).set('Allow', 'POST').json({ jsonrpc: '2.0', error: { code: -32000, message: 'Use POST. See https://tripnest-app-tawny.vercel.app/developers' }, id: null });
router.get('/', notAllowed);
router.delete('/', notAllowed);

module.exports = router;
