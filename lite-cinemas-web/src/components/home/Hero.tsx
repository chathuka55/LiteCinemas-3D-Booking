'use client';
import Link from 'next/link';
import LightRays from '@/components/reactbits/LightRays';
import SplitText from '@/components/reactbits/SplitText';
import ShinyText from '@/components/reactbits/ShinyText';
import Magnet from '@/components/reactbits/Magnet';
import StarBorder from '@/components/reactbits/StarBorder';

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-white/10">
      <div className="absolute inset-0 -z-10 opacity-80">
        <LightRays raysOrigin="top-center" raysColor="#ffb3ba" raysSpeed={0.8} lightSpread={0.9} rayLength={1.6} followMouse mouseInfluence={0.08} noiseAmount={0.05} />
      </div>
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[var(--bg)] to-transparent" />
      <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col items-center justify-center px-5 py-20 text-center">
        <ShinyText text="Hall 1 · now with 3D seat view" className="mb-5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs" speed={3} />
        <SplitText text="See your seat before you book it" tag="h1" splitType="words, chars" effect="rise" delay={25} duration={0.8}
          className="font-display text-[clamp(40px,7vw,84px)] leading-[1.02] tracking-tight" />
        <p className="mt-5 max-w-xl text-[17px] text-white/65">Pick a seat on the map and fly into Lite Cinemas Hall 1 to see the screen from exactly where you&apos;ll sit. Couple boxes, half tickets and the hall&apos;s real layout included.</p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Magnet padding={60} magnetStrength={3}>
            <Link href="/book"><StarBorder as="span" color="#ff4757" className="font-semibold" backgroundColor="#d3202f" textColor="#fff">Book tickets</StarBorder></Link>
          </Magnet>
          <Link href="#hall" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold hover:bg-white/10">Explore the hall</Link>
        </div>
      </div>
    </section>
  );
}
