'use client';
import Link from 'next/link';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { MOVIES } from '@/lib/catalog';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import { Poster } from './Poster';

gsap.registerPlugin(ScrollTrigger, useGSAP);
export function NowShowing() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    gsap.from('.film-card', { y: 40, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: ref.current, start: 'top 80%' } });
  }, { scope: ref });
  return (
    <section className="mx-auto max-w-6xl px-5 py-16" ref={ref}>
      <div className="mb-8 flex items-end justify-between gap-4">
        <h2 className="font-display text-4xl">Now showing</h2>
        <Link href="/book" className="text-sm text-white/60 hover:text-white">All showtimes →</Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MOVIES.map(m => (
          <Link key={m.id} href={`/book?movie=${m.id}`} className="film-card block">
            <SpotlightCard className="!rounded-3xl !p-4" spotlightColor="rgba(255, 90, 100, 0.22)">
              <Poster movie={m} className="aspect-[2/3] w-full rounded-2xl" />
              <div className="mt-4 font-display text-2xl">{m.title}</div>
              <div className="text-sm text-white/55">{m.format} · {m.runtime} · {m.rating}</div>
              <div className="mt-1 text-sm italic text-white/45">{m.tagline}</div>
            </SpotlightCard>
          </Link>
        ))}
      </div>
      <p className="mt-4 text-xs text-white/40">Sample films for the demo.</p>
    </section>
  );
}
