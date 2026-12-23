/** Tripnest's AI trip agent: streams its steps, then a plan. */
import type { CategoryId } from '@/lib/places';

export interface PlanStop {
  id: string;
  name: string;
  category: CategoryId;
  kind: string;
  cuisine: string;
  hours: string;
  image: string;
  address: string;
  website: string;
  wheelchair: boolean;
  lat: number;
  lon: number;
  osmUrl: string;
  time?: string;
  walkFromPrevKm?: number | null;
}

export interface PlanDay {
  day: number;
  theme: string;
  tip: string;
  weather: { date: string; code: number; max: number; min: number; rain: number | null; label: string } | null;
  stops: PlanStop[];
  walkKm: number;
  mapsUrl: string;
}

export interface TripPlan {
  title: string;
  summary: string;
  prompt: string;
  place: { name: string; area: string; country: string; lat: number; lon: number; url: string };
  about: string;
  photo: string;
  days: PlanDay[];
  notes: string[];
  packing: string[];
  pool: PlanStop[];
  engine: string;
  createdAt: string;
}

export type AgentEvent =
  | { type: 'step'; text: string; call?: string }
  | { type: 'plan'; plan: TripPlan }
  | { type: 'say'; text: string }
  | { type: 'done' };

const API = `${process.env.NEXT_PUBLIC_API_URL || ''}/api/agent`;
const AI_URL = 'https://text.pollinations.ai/openai';

interface PlanContext {
  prompt: string;
  days: number;
  place: TripPlan['place'];
  about: { summary: { extract: string; image: string } | null; weather: { days: { date: string; code: number; max: number; min: number; rain: number | null }[] } | null } | null;
  pool: PlanStop[];
  want: Record<string, unknown> | null;
}

/** Reads a stream of JSON lines from Tripnest. */
async function stream(body: unknown, onEvent: (e: AgentEvent | { type: 'context'; context: PlanContext }) => void, signal?: AbortSignal) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || 'Tripnest could not be reached. Please try again.');
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try { onEvent(JSON.parse(line)); } catch { /* ignore a broken line */ }
    }
    if (done) break;
  }
}

const SYSTEM = `You are Tripnest's trip planner. You get a trip request, the weather and a list of REAL places with ids.
Answer with JSON only: {"title": string, "summary": string, "days": [{"theme": string, "tip": string, "stops": [ids]}]}
Rules:
- Use ONLY ids from the list. Each id at most once. Exactly the number of days asked.
- Each day: 2-3 visits (sights, nature, shopping), 1 cafe, 1 dinner (2 food stops if they love food), a bar only if they want nightlife. Relaxed or with kids: 2 visits.
- Keep each day in one area: choose places whose coordinates are close together.
- Rain 60% or more that day: indoor visits (museums, markets); keep parks and beaches for dry days.
- Respect budget, pace, interests and who travels.
- If a current plan is given, change only what the person asks and keep everything else.
- title: short and specific. summary: one or two warm sentences on why this fits them. theme: few words about the area or idea of the day. tip: one practical tip. Write these in the language the person used. Never invent prices, hours or facts.`;

/** One AI call from the visitor's browser: picks real places by id. Returns null if the AI is busy. */
async function choose(ctx: PlanContext, message: string, current: TripPlan | null, signal?: AbortSignal) {
  const w = ctx.about?.weather?.days || [];
  const line = (s: PlanStop) => `${s.id} | ${s.category} | ${s.name}${s.cuisine ? ` | ${s.cuisine}` : s.kind ? ` | ${s.kind}` : ''} | ${s.lat.toFixed(3)},${s.lon.toFixed(3)}`;
  const user = [
    `Trip request: ${current ? current.prompt : ctx.prompt}`,
    current ? `Change asked now: ${message}` : '',
    `Destination: ${ctx.place.name}${ctx.place.country ? `, ${ctx.place.country}` : ''} (centre ${ctx.place.lat.toFixed(3)},${ctx.place.lon.toFixed(3)})`,
    `Number of days: ${ctx.days}`,
    w.length ? `Weather: ${w.slice(0, ctx.days).map((d, i) => `day ${i + 1} ${Math.round(d.max)}°, rain ${d.rain ?? 0}%`).join('; ')}` : '',
    current ? `Current plan:\n${current.days.map((d) => `Day ${d.day} (${d.theme}): ${d.stops.map((s) => s.id).join(', ')}`).join('\n')}` : '',
    `Places (id | category | name | detail | lat,lon):\n${ctx.pool.slice(0, 110).map(line).join('\n')}`,
  ].filter(Boolean).join('\n\n');
  try {
    const res = await fetch(AI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }], response_format: { type: 'json_object' }, temperature: 0.5 }),
      signal: signal && typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, AbortSignal.timeout(35000)]) : signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text: string = data.choices?.[0]?.message?.content || '';
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return Array.isArray(json.days) ? json : null;
  } catch (e) {
    if ((e as Error).name === 'AbortError' && signal?.aborted) throw e;
    return null;
  }
}

/**
 * Plans a trip: Tripnest gathers real places and weather, an AI chooses from
 * them (called from this browser, so each visitor has their own free quota),
 * then Tripnest checks the choice and turns it into walkable days. If the AI
 * is busy, Tripnest plans alone, so a plan always comes back.
 */
export async function askAgent(message: string, plan: TripPlan | null, onEvent: (e: AgentEvent) => void, signal?: AbortSignal) {
  let ctx: PlanContext | null = null;
  let done = false;
  await stream({ message, plan }, (e) => {
    if (e.type === 'context') ctx = e.context;
    else {
      if (e.type === 'plan' || e.type === 'say') done = true;
      if (e.type !== 'done') onEvent(e);
    }
  }, signal);
  if (done || !ctx) {
    onEvent({ type: 'done' });
    return;
  }
  const context: PlanContext = ctx;
  onEvent({ type: 'step', text: `AI is choosing the best of ${context.pool.length} real places for you`, call: 'ai.choose(places, weather, request)' });
  const picked = await choose(context, message, plan, signal);
  if (!picked) onEvent({ type: 'step', text: "The free AI is busy, so Tripnest's own planner takes over" });
  await stream({ mode: 'finish', context, picks: picked?.days, title: picked?.title, summary: picked?.summary }, (e) => onEvent(e as AgentEvent), signal);
}

/** The plan as plain text, to paste in a chat or a note. */
export function planAsText(p: TripPlan) {
  const lines = [p.title, p.summary, ''];
  for (const d of p.days) {
    lines.push(`Day ${d.day}${d.theme ? ` · ${d.theme}` : ''}${d.weather ? ` (${d.weather.label}, ${Math.round(d.weather.max)}°)` : ''}`);
    for (const s of d.stops) lines.push(`  ${s.time || ''}  ${s.name}`);
    if (d.mapsUrl) lines.push(`  Route: ${d.mapsUrl}`);
    lines.push('');
  }
  lines.push('Planned with Tripnest: https://tripnest-app-tawny.vercel.app/plan');
  return lines.join('\n');
}
