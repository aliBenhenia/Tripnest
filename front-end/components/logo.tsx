'use client';

import Link from 'next/link';

/** The Tripnest mark: a map pin that holds a sun over a nest. */
export function TripnestMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 4C19.3 4 9 14.1 9 26.6 9 43.4 32 60 32 60s23-16.6 23-33.4C55 14.1 44.7 4 32 4Z" fill="#DC5F33" />
      <circle cx="32" cy="22" r="7" fill="#F4B942" />
      <path d="M17.5 30.5c4.6 6.2 9.4 9.3 14.5 9.3s9.9-3.1 14.5-9.3" fill="none" stroke="#FBF7F0" strokeWidth="4" strokeLinecap="round" />
      <path d="M22.5 37.5c3.1 2.9 6.3 4.3 9.5 4.3s6.4-1.4 9.5-4.3" fill="none" stroke="#FBF7F0" strokeWidth="3" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

export default function TripnestLogo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Tripnest home">
      <TripnestMark />
      <span className="font-display text-[1.45rem] font-semibold leading-none tracking-tight text-ink">
        trip<span className="text-blue-500">nest</span>
      </span>
    </Link>
  );
}
