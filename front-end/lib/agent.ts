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

export async function askAgent(message: string, plan: TripPlan | null, onEvent: (e: AgentEvent) => void, signal?: AbortSignal) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, plan }),
    signal,
  });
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
