/**
 * POST /api/agent  { message, plan? }
 * Streams the agent's steps as lines of JSON (NDJSON), then the plan:
 *   {"type":"step","text":"Searching for Lisbon","call":"search_places(\"Lisbon\")"}
 *   {"type":"plan","plan":{...}}   or   {"type":"say","text":"..."}
 * No account needed. Read-only: it never touches anyone's saved trips.
 */
const express = require('express');
const { runAgent, gather, finish, serverHasAI } = require('../agent/planner');

const router = express.Router();

// A light per-address limit so one visitor can't use up the free AI for everyone.
const hits = new Map();
const LIMIT = 30;
const WINDOW_MS = 60 * 60 * 1000;
function allowed(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= LIMIT) return false;
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

const clean = (s, max) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Only the parts of a previous plan the agent needs, checked and size-limited. */
function currentPlan(p) {
  if (!p || typeof p !== 'object' || !p.place || !Array.isArray(p.days)) return null;
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
  const stop = (s) => (s && s.id && s.name && num(s.lat) != null && num(s.lon) != null
    ? { ...s, id: clean(s.id, 12), name: clean(s.name, 120), category: clean(s.category, 20), lat: num(s.lat), lon: num(s.lon) }
    : null);
  const place = { name: clean(p.place.name, 100), area: clean(p.place.area, 100), country: clean(p.place.country, 80), lat: num(p.place.lat), lon: num(p.place.lon) };
  if (!place.name || place.lat == null || place.lon == null) return null;
  return {
    place,
    prompt: clean(p.prompt, 600),
    days: p.days.slice(0, 7).map((d, i) => ({ day: i + 1, theme: clean(d.theme, 80), stops: (d.stops || []).slice(0, 10).map(stop).filter(Boolean) })),
    pool: (p.pool || []).slice(0, 160).map(stop).filter(Boolean),
  };
}

/** The context from step 1, sent back by the browser in step 2: checked and size-limited. */
function context(c) {
  if (!c || typeof c !== 'object' || !c.place) return null;
  const p = currentPlan({ place: c.place, prompt: c.prompt, days: [], pool: c.pool });
  if (!p) return null;
  const days = Math.min(Math.max(Number(c.days) || 3, 1), 7);
  const weather = Array.isArray(c.about?.weather?.days) ? c.about.weather.days.slice(0, 7).map((d) => ({
    date: clean(d.date, 12), code: Number(d.code) || 0, max: Number(d.max) || 0, min: Number(d.min) || 0, rain: d.rain == null ? null : Number(d.rain),
  })) : null;
  return {
    prompt: p.prompt, want: c.want && typeof c.want === 'object' ? c.want : null, days, place: p.place, pool: p.pool,
    about: { summary: { extract: clean(c.about?.summary?.extract, 700), image: /^https:\/\//.test(c.about?.summary?.image || '') ? clean(c.about.summary.image, 500) : '' }, weather: weather ? { days: weather } : null },
  };
}

router.post('/', express.json({ limit: '300kb' }), async (req, res) => {
  const mode = req.body?.mode;
  const message = clean(req.body?.message, 500);
  if (mode !== 'finish' && message.length < 2) return res.status(400).json({ message: 'Tell me where you want to go.' });
  if (mode !== 'finish' && !allowed(req.ip)) return res.status(429).json({ message: 'You planned a lot this hour. Please try again a bit later.' });
  const ctx = mode === 'finish' ? context(req.body?.context) : null;
  if (mode === 'finish' && !ctx) return res.status(400).json({ message: 'Missing trip details. Please plan again.' });

  res.status(200);
  res.set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  res.flushHeaders?.();
  let open = true;
  res.on('close', () => { open = false; });
  const emit = (event) => { if (open) res.write(`${JSON.stringify(event)}\n`); };

  const base = process.env.SELF_URL || `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}`;
  try {
    if (mode === 'finish') finish({ context: ctx, picks: req.body?.picks, title: req.body?.title, summary: req.body?.summary, emit });
    else if (serverHasAI()) await runAgent({ req, base, message, current: currentPlan(req.body?.plan), emit });
    else await gather({ base, message, current: currentPlan(req.body?.plan), emit });
  } catch (e) {
    console.error('Agent failed:', e.message);
    emit({ type: 'say', text: 'Something went wrong while planning. Please try again.' });
  }
  emit({ type: 'done' });
  res.end();
});

module.exports = router;
