/**
 * The trip agent. A model plans by calling Tripnest's tools (search, weather,
 * places nearby) and then picks real places by id. Tripnest then orders each
 * day into a walking loop, adds times, moves parks off rainy days and adds a
 * map route.
 *
 * If no model answers, or time runs short, Tripnest plans alone from the same
 * data, so the person always gets a plan.
 */
const { CATEGORIES, makeTools, Pool, finishPlan, sky, km } = require('./tools');
const { createChat } = require('./llm');

const DEADLINE_MS = 42000; // the function may run 60 s; keep room for the fallback
const MAX_TURNS = 8;
const LABEL = { sights: 'things to see', food: 'restaurants', cafes: 'cafés', hotels: 'places to stay', nature: 'parks and nature', nightlife: 'bars and nightlife', shopping: 'shops and markets' };

const SYSTEM = `You are Tripnest's trip planner. You plan real trips with real places, by calling tools.

How to work:
1. search_places for the destination (skip it if a current plan is given and the place stays the same).
2. In ONE turn, call city_guide (weather) and find_nearby for every category the trip needs (always sights, cafes, food; add nature, nightlife or shopping when they fit the request).
3. Call build_itinerary once with the final days. Use ONLY place ids returned by find_nearby or listed in the current plan. Never invent places.

Rules for a good plan:
- 3 to 5 stops a day: 2-3 visits, 1 café, 1 dinner (2 food stops if they love food). Add a bar only if they want nightlife.
- Keep each day in one area: pick places that are close to each other (small dist_km differences).
- On days where rain is 60% or more, use indoor places (museums, markets, cafés) and keep parks for dry days.
- Respect budget words (cheap, luxury), pace (relaxed = fewer stops), who travels (kids, couple) and interests.
- Default to 3 days if no length is given; at most 7 days.
- When a current plan is given, change only what the person asks and keep the rest the same.
- theme, tip and summary: short, warm, practical, in the language the person wrote in. No made-up prices, hours or facts.`;

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_places',
      description: 'Find a city, town, island or region anywhere in the world. Returns coordinates, best match first.',
      parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'city_guide',
      description: 'Short description of a place and its 7-day weather (day 1 = today).',
      parameters: { type: 'object', properties: { name: { type: 'string' }, lat: { type: 'number' }, lon: { type: 'number' } }, required: ['name', 'lat', 'lon'] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'find_nearby',
      description: 'Real places around a point (OpenStreetMap), best first, each with an id to use in build_itinerary.',
      parameters: {
        type: 'object',
        properties: {
          lat: { type: 'number' },
          lon: { type: 'number' },
          category: { type: 'string', enum: CATEGORIES },
          radius_km: { type: 'number', description: '1 to 15, default 6' },
        },
        required: ['lat', 'lon', 'category'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'build_itinerary',
      description: 'Final answer: the trip, day by day, using place ids. Tripnest orders each day into a walking route and adds times.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short trip title' },
          summary: { type: 'string', description: 'One or two sentences on why this plan fits them' },
          days: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                theme: { type: 'string', description: 'Few words, e.g. "Old town and the river"' },
                tip: { type: 'string', description: 'One practical tip for the day' },
                stops: { type: 'array', items: { type: 'string' }, description: 'Place ids, e.g. ["p3","p17"]' },
              },
              required: ['stops'],
            },
          },
        },
        required: ['days'],
      },
    },
  },
];

/* ---------- reading a request without a model ---------- */

const NUM_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5 };

function readRequest(text) {
  const t = ` ${text.toLowerCase()} `;
  let days = 3;
  const n = t.match(/(\d+)\s*-?\s*(?:days?|nights?|jours?|nuits?|أيام|ايام|يوم|días|dias|tage|giorni)/);
  const w = t.match(/\b(one|two|three|four|five|six|seven|un|deux|trois|quatre|cinq)\s+(?:days?|nights?|jours?)/);
  if (n) days = Number(n[1]);
  else if (w) days = NUM_WORDS[w[1]];
  else if (/week-?end/.test(t)) days = 2;
  else if (/\bweek\b|semaine/.test(t)) days = 7;
  days = Math.min(Math.max(days || 3, 1), 7);

  // "in Rome", "à Paris", "في مراكش": prefer a capitalised or non-Latin name, else the last match.
  const found = [...text.matchAll(/(?:^|\s)(?:in|to|visit(?:ing)?|à|en|au|aux|في|إلى|الى)\s+([^,.;!?\n\d]{2,60})/gi)].map((x) => x[1].trim());
  const best = found.find((x) => /^[A-Z\u00C0-\u024F\u0600-\u06FF\u3040-\u9FFF]/.test(x)) || found[found.length - 1];
  let place = best || text.replace(/\d+\s*\S+/g, ' ').split(/[,.;!?\n]/)[0];
  place = place.replace(/^(go|travel|fly|head|come|be|aller|partir)\s+(to|in|à|en)\s+/i, '');
  place = place.replace(/\b(with|for|and|on a|on|cheap|budget|luxury|my|our|the|a|avec|pour|et|pas cher)\b.*$/i, '').trim();

  return {
    days,
    place,
    food: /food|eat|restaurant|cuisine|foodie|manger|gastronom|أكل|طعام/.test(t),
    nature: !/no (park|nature|hike)/.test(t) && /nature|park|beach|hike|garden|view|plage|parc|طبيعة|شاطئ/.test(t),
    night: /night|bar|club|party|nightlife|soirée|sortir|سهر/.test(t),
    shop: /shop|market|souk|souq|marché|سوق|تسوق/.test(t),
    slow: /relax|slow|chill|easy|kids|child|family|tranquille|enfants|أطفال/.test(t),
  };
}

/** Days of places, each day close together, without a model. */
function pickAlone(pool, city, want, days) {
  const used = new Set();
  const free = (cat) => pool.of(cat).filter((s) => !used.has(s.id));
  const take = (list, n) => list.slice(0, n).map((s) => { used.add(s.id); return s; });
  const perDay = want.slow ? 2 : 3;

  // Mix sights and nature, then group by direction from the centre so each day stays in one area.
  const sights = free('sights');
  const nature = want.nature ? free('nature') : free('nature').slice(0, days);
  const visits = [];
  for (let i = 0; visits.length < days * perDay && (i < sights.length || i < nature.length); i += 1) {
    if (sights[i]) visits.push(sights[i]);
    if (nature[i] && (want.nature || i % 2 === 1) && visits.length < days * perDay) visits.push(nature[i]);
  }
  if (want.shop) visits.splice(1, 0, ...free('shopping').slice(0, days));
  const angle = (s) => Math.atan2(s.lat - city.lat, s.lon - city.lon);
  const grouped = take(visits.slice(0, days * perDay), days * perDay).sort((a, b) => angle(a) - angle(b));
  const size = Math.ceil(grouped.length / days) || 1;

  return Array.from({ length: days }, (_, d) => {
    const v = grouped.slice(d * size, d * size + size);
    const centre = v.length ? { lat: v.reduce((a, s) => a + s.lat, 0) / v.length, lon: v.reduce((a, s) => a + s.lon, 0) / v.length } : city;
    const near = (cat) => free(cat).sort((a, b) => km(centre, a) - km(centre, b));
    const day = [
      ...v,
      ...take(near('cafes'), 1),
      ...take(near('food'), want.food ? 2 : 1),
      ...(want.night ? take(near('nightlife'), 1) : []),
    ];
    return { stops: day.map((s) => s.id) };
  });
}

/* ---------- the agent ---------- */

function slimForModel(p) {
  return {
    id: p.id,
    name: p.name,
    kind: p.kind || undefined,
    cuisine: p.cuisine || undefined,
    hours: p.hours ? p.hours.slice(0, 60) : undefined,
    dist_km: p.distanceKm,
  };
}

async function runAgent({ req, base, message, current, emit }) {
  const started = Date.now();
  const tools = makeTools(base);
  const chat = createChat(req);
  const pool = new Pool(current?.pool || []);
  let city = current?.place || null;
  let about = null;
  let engine = 'tripnest';
  const prompt = current?.prompt ? `${current.prompt}\n${message}` : message;

  const step = (text, call) => emit({ type: 'step', text, ...(call ? { call } : {}) });
  const left = () => DEADLINE_MS - (Date.now() - started);

  const fetchPlaces = async (lat, lon, category, radius) => {
    const found = await tools.nearby(lat, lon, category, radius, Math.max(5000, 56000 - (Date.now() - started)));
    const added = found.slice(0, 18).map((p) => {
      const s = pool.add(p);
      return s ? { ...p, id: s.id } : null;
    }).filter(Boolean);
    step(`Found ${added.length} ${LABEL[category]}`, `find_nearby(category: "${category}")`);
    return added;
  };

  /** Plans without a model, from the same data. */
  async function alone(reason) {
    if (reason) step(reason);
    const want = readRequest(prompt);
    if (!city) {
      const query = want.place || message;
      step(`Searching for ${query}`, `search_places("${query}")`);
      const [hit] = await tools.search(query).catch(() => []);
      if (!hit) {
        emit({ type: 'say', text: `I couldn't find a place in "${message}". Try something like "3 days in Lisbon, food and history".` });
        return;
      }
      city = hit;
    }
    if (!about) {
      step(`Checking the 7-day weather in ${city.name}`, `city_guide("${city.name}")`);
      about = await tools.guide(city.name, city.lat, city.lon).catch(() => null);
    }
    const need = ['sights', 'cafes', 'food', 'nature', ...(want.night ? ['nightlife'] : []), ...(want.shop ? ['shopping'] : [])]
      .filter((c) => pool.of(c).length < 4);
    await Promise.all(need.map((c) => fetchPlaces(city.lat, city.lon, c, 6).catch(() => [])));
    const days = current?.days?.length && !/\d+\s*(day|jour|يوم|أيام)/i.test(message) ? current.days.length : want.days;
    step(`Building your ${days}-day plan, grouped by area`);
    const plan = finishPlan({
      pool, city, about, engine: 'tripnest',
      picks: pickAlone(pool, city, want, days),
      summary: 'Real places from OpenStreetMap, grouped by area so you walk less, with the weather for each day.',
    });
    if (!plan.days.length) {
      emit({ type: 'say', text: `Tripnest found too few places around ${city.name} to plan days. Try a bigger town nearby.` });
      return;
    }
    emit({ type: 'plan', plan: { ...plan, prompt } });
  }

  const messages = [{ role: 'system', content: SYSTEM }];
  if (current?.days?.length) {
    messages.push({
      role: 'user',
      content: `Current plan for ${current.place.name} (lat ${current.place.lat}, lon ${current.place.lon}):\n${
        current.days.map((d) => `Day ${d.day}${d.theme ? ` (${d.theme})` : ''}: ${d.stops.map((s) => `${s.id} ${s.name} [${s.category}]`).join(', ')}`).join('\n')
      }\nOther known places: ${pool.list().filter((s) => !current.days.some((d) => d.stops.some((x) => x.id === s.id))).slice(0, 60).map((s) => `${s.id} ${s.name} [${s.category}]`).join(', ')}`,
    });
  }
  messages.push({ role: 'user', content: message });

  const run = async (call) => {
    let args = {};
    try { args = JSON.parse(call.function.arguments || '{}'); } catch { return { error: 'Arguments were not valid JSON.' }; }
    const name = call.function.name;
    try {
      if (name === 'search_places') {
        step(`Searching for ${args.query}`, `search_places("${args.query}")`);
        const hits = await tools.search(String(args.query || ''));
        if (hits[0]) city = hits[0];
        return { results: hits.slice(0, 4).map((h) => ({ name: h.name, area: h.area, country: h.country, lat: h.lat, lon: h.lon, kind: h.kind })) };
      }
      if (name === 'city_guide') {
        step(`Checking the 7-day weather in ${args.name}`, `city_guide("${args.name}")`);
        about = await tools.guide(args.name, args.lat, args.lon);
        if (!city) city = { name: args.name, lat: args.lat, lon: args.lon };
        return {
          about: about?.summary?.extract?.slice(0, 400) || '',
          weather: (about?.weather?.days || []).map((d, i) => ({ day: i + 1, date: d.date, sky: sky(d.code), max: d.max, min: d.min, rain_pct: d.rain })),
        };
      }
      if (name === 'find_nearby') {
        const places = await fetchPlaces(args.lat, args.lon, args.category, Math.min(Math.max(Number(args.radius_km) || 6, 1), 15));
        return { category: args.category, places: places.map(slimForModel) };
      }
      if (name === 'build_itinerary') {
        if (!city) return { error: 'Search the destination first.' };
        const seen = new Set();
        const days = (args.days || []).slice(0, 7).map((d) => ({
          ...d,
          stops: (d.stops || []).map(String).filter((id) => pool.get(id) && !seen.has(id) && seen.add(id)),
        })).filter((d) => d.stops.length);
        if (!days.length) return { error: 'None of those ids exist. Use ids from find_nearby.' };
        if (!about) about = await tools.guide(city.name, city.lat, city.lon).catch(() => null);
        step(`Ordering each day into a walking route`, 'build_itinerary(...)');
        return { plan: finishPlan({ pool, city, about, picks: days, title: args.title, summary: args.summary, engine }) };
      }
      return { error: `Unknown tool ${name}` };
    } catch (e) {
      return { error: e.message };
    }
  };

  try {
    for (let turn = 0; turn < MAX_TURNS; turn += 1) {
      if (left() < 9000) return alone('Finishing the plan quickly');
      const { message: msg, engine: used } = await chat(messages, TOOLS, { timeout: Math.min(25000, left() - 6000) });
      engine = used;
      if (turn === 0) step('Reading your request', null);

      if (!msg.tool_calls?.length) {
        // A question back (for example "which city?") is a fine answer when nothing is planned yet.
        if (!city && msg.content && turn === 0 && !readRequest(message).place) {
          emit({ type: 'say', text: msg.content.slice(0, 600) });
          return;
        }
        return alone(null);
      }

      messages.push({ role: 'assistant', content: msg.content || '', tool_calls: msg.tool_calls });
      const results = await Promise.all(msg.tool_calls.map(run));
      for (let i = 0; i < results.length; i += 1) {
        const r = results[i];
        if (r.plan) {
          emit({ type: 'plan', plan: { ...r.plan, prompt } });
          return;
        }
        messages.push({ role: 'tool', tool_call_id: msg.tool_calls[i].id, content: JSON.stringify(r).slice(0, 6000) });
      }
    }
    return alone('Finishing the plan');
  } catch (e) {
    console.error('Agent fell back:', e.message);
    return alone(e.noModel ? 'Planning with Tripnest\'s own engine' : null);
  }
}


/* ---------- two-step mode: Tripnest gathers, the visitor's browser asks the AI, Tripnest finishes ---------- */

/** True when the server has its own AI key, so it can run the full tool-calling agent itself. */
const serverHasAI = () => Boolean(process.env.OPENROUTER_API_KEY || process.env.AI_GATEWAY_API_KEY);

/** Step 1: understand the request and fetch the real places and weather. */
async function gather({ base, message, current, emit }) {
  const started = Date.now();
  const tools = makeTools(base);
  const pool = new Pool(current?.pool || []);
  const prompt = current?.prompt ? `${current.prompt}\n${message}` : message;
  const want = readRequest(prompt);
  const step = (text, call) => emit({ type: 'step', text, ...(call ? { call } : {}) });
  let city = current?.place || null;

  step('Reading your request');
  if (!city) {
    const query = want.place || message;
    step(`Searching for ${query}`, `search_places("${query}")`);
    let [hit] = await tools.search(query).catch(() => []);
    if (!hit && want.place !== message) [hit] = await tools.search(message).catch(() => []);
    if (!hit) {
      emit({ type: 'say', text: `I couldn't find a place in "${message}". Try something like "3 days in Lisbon, food and history".` });
      return;
    }
    city = hit;
  }
  step(`Checking the 7-day weather in ${city.name}`, `city_guide("${city.name}")`);
  const aboutP = tools.guide(city.name, city.lat, city.lon).catch(() => null);
  const need = ['sights', 'cafes', 'food', 'nature', ...(want.night ? ['nightlife'] : []), ...(want.shop ? ['shopping'] : [])]
    .filter((c) => pool.of(c).length < 4);
  await Promise.all(need.map(async (c) => {
    try {
      const found = await tools.nearby(city.lat, city.lon, c, 6, Math.max(5000, 50000 - (Date.now() - started)));
      const n = found.slice(0, 18).filter((p) => pool.add(p)).length;
      step(`Found ${n} ${LABEL[c]}`, `find_nearby(category: "${c}")`);
    } catch { /* a category may be empty */ }
  }));
  const about = await aboutP;
  const saysDays = /(\d+|one|two|three|four|five|six|seven)\s*-?\s*(days?|nights?|jours?|يوم|أيام|ايام)|week-?end|\bweek\b/i.test(message);
  let days = want.days;
  if (saysDays) days = readRequest(message).days;
  else if (current?.days?.length) {
    days = current.days.length
      + (/(one|1|another|an?) (more|extra) day|add (a|one|another) day/i.test(message) ? 1 : 0)
      - (/(one|1|a) (less|fewer) day|remove (a|one) day|shorter/i.test(message) ? 1 : 0);
  }
  days = Math.min(Math.max(days, 1), 7);
  emit({
    type: 'context',
    context: {
      prompt,
      want,
      days: Math.max(1, days),
      place: { name: city.name, area: city.area || '', country: city.country || '', lat: city.lat, lon: city.lon },
      about: about ? { summary: about.summary ? { extract: about.summary.extract || '', image: about.summary.image || '' } : null, weather: about.weather ? { days: about.weather.days } : null } : null,
      pool: pool.list(),
    },
  });
}

/** Step 2: build the plan from the AI's picks, or alone when there are none. */
function finish({ context, picks, title, summary, emit }) {
  const pool = new Pool(context.pool || []);
  const city = context.place;
  const valid = Array.isArray(picks) ? picks.slice(0, 7).map((d) => ({
    theme: String(d?.theme || '').slice(0, 80),
    tip: String(d?.tip || '').slice(0, 220),
    stops: Array.isArray(d?.stops) ? d.stops.map(String).filter((id) => pool.get(id)) : [],
  })).filter((d) => d.stops.length >= 2) : [];
  // Each place once, and the AI's answer only counts if it planned most of the days.
  const seen = new Set();
  for (const d of valid) d.stops = d.stops.filter((id) => !seen.has(id) && seen.add(id));
  const useAI = valid.length >= Math.ceil((context.days || 1) / 2);
  emit({ type: 'step', text: useAI ? 'Ordering each day into a walking route' : `Building your ${context.days}-day plan, grouped by area`, call: 'build_itinerary(...)' });
  const plan = finishPlan({
    pool, city, about: context.about,
    engine: useAI ? 'ai' : 'tripnest',
    picks: useAI ? valid : pickAlone(pool, city, context.want || readRequest(context.prompt || ''), context.days || 3),
    title: useAI ? String(title || '').slice(0, 90) : '',
    summary: useAI ? String(summary || '').slice(0, 300) : 'Real places from OpenStreetMap, grouped by area so you walk less, with the weather for each day.',
  });
  if (!plan.days.length) {
    emit({ type: 'say', text: `Tripnest found too few places around ${city.name} to plan days. Try a bigger town nearby.` });
    return;
  }
  emit({ type: 'plan', plan: { ...plan, prompt: context.prompt } });
}

module.exports = { runAgent, gather, finish, serverHasAI, readRequest };
