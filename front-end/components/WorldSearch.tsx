'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, MapPin, Loader2, X } from 'lucide-react';
import { searchPlaces, placeHref, flagUrl, type PlaceHit } from '@/lib/places';

const IDEAS = ['Kyoto', 'Lisbon', 'Chefchaouen', 'Cusco', 'Cape Town', 'Istanbul'];

/** Search any city, town or place in the world. */
export default function WorldSearch({ size = 'lg', autoFocus = false }: { size?: 'lg' | 'md'; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setHits([]); setLoading(false); setError(''); return; }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(() => {
      searchPlaces(term, ctrl.signal)
        .then((r) => { setHits(r); setActive(0); setError(r.length ? '' : `Nothing found for “${term}”. Check the spelling or try a nearby city.`); })
        .catch((e) => { if (e.name !== 'AbortError') setError('Search is slow right now. Try again in a moment.'); })
        .finally(() => setLoading(false));
    }, 280);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (h: PlaceHit) => { setOpen(false); router.push(placeHref(h)); };

  const big = size === 'lg';
  return (
    <div ref={box} className="relative w-full">
      <form
        onSubmit={(e) => { e.preventDefault(); if (hits[active]) go(hits[active]); }}
        className={`flex items-center gap-3 rounded-2xl border border-ink/10 bg-white shadow-[0_10px_40px_-12px_rgba(27,26,23,0.25)] focus-within:border-blue-400 ${big ? 'px-5 py-4' : 'px-4 py-2.5'}`}
      >
        <Search className={`${big ? 'h-6 w-6' : 'h-5 w-5'} shrink-0 text-blue-500`} />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="Search any city or place in the world"
          aria-label="Search a destination"
          className={`w-full bg-transparent outline-none placeholder:text-ink/40 ${big ? 'text-lg' : 'text-base'}`}
        />
        {loading && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-ink/40" />}
        {q && !loading && (
          <button type="button" onClick={() => { setQ(''); setHits([]); }} aria-label="Clear" className="text-ink/40 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        )}
      </form>

      {open && q.trim().length >= 2 && (hits.length > 0 || error) && (
        <ul className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-ink/10 bg-white py-1 text-left shadow-2xl">
          {hits.map((h, i) => (
            <li key={h.id + i}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(h)}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left ${i === active ? 'bg-blue-50' : ''}`}
              >
                <MapPin className="h-5 w-5 shrink-0 text-blue-500" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{h.name}</span>
                  <span className="block truncate text-sm text-ink/55">{[h.kind.replace(/_/g, ' '), h.area].filter(Boolean).join(' · ')}</span>
                </span>
                {h.countryCode && <img src={flagUrl(h.countryCode)} alt="" className="h-4 w-6 shrink-0 rounded-sm object-cover shadow-sm" />}
              </button>
            </li>
          ))}
          {!hits.length && error && <li className="px-4 py-3 text-sm text-ink/60">{error}</li>}
        </ul>
      )}

      {big && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink/50">Try</span>
          {IDEAS.map((idea) => (
            <button key={idea} type="button" onClick={() => { setQ(idea); setOpen(true); }}
              className="rounded-full border border-ink/10 bg-white/70 px-3 py-1 text-ink/75 hover:border-blue-300 hover:text-blue-600">
              {idea}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
