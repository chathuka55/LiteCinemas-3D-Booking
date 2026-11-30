'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { useBooking } from '@/lib/client/store';
import { api } from '@/lib/client/api';
import HallViewer from '@/components/three/HallViewer';

export function HallTeaser() {
  const hall = useBooking(s => s.hall), setHall = useBooking(s => s.setHall);
  useEffect(() => { if (!hall) api.hall().then(setHall).catch(() => {}); }, [hall, setHall]);
  return (
    <section id="hall" className="mx-auto max-w-6xl px-5 py-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="font-display text-4xl">Walk into Hall 1</h2><p className="text-white/60">Modelled from photos of the real hall: stadium rows, couple boxes at the back, entrance and projector booth.</p></div>
        <Link href="/book" className="rounded-xl bg-[var(--red)] px-5 py-3 text-sm font-semibold">Choose a seat</Link>
      </div>
      <div className="relative h-[62vh] min-h-[380px] overflow-hidden rounded-3xl border border-white/10"><HallViewer compact /></div>
    </section>
  );
}
