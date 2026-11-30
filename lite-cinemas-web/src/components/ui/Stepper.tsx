'use client';
// Animated step indicator (GSAP slides the red underline between steps).
import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { cn } from './cn';

gsap.registerPlugin(useGSAP);
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  const bar = useRef<HTMLSpanElement>(null), wrap = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    gsap.to(bar.current, { xPercent: current * 100, duration: 0.5, ease: 'power3.out' });
  }, { dependencies: [current], scope: wrap });
  return (
    <div ref={wrap} className="relative grid border-b border-white/10" style={{ gridTemplateColumns: `repeat(${steps.length},minmax(0,1fr))` }}>
      {steps.map((s, i) => (
        <span key={s} className={cn('py-2.5 text-center text-xs font-medium transition-colors', i === current ? 'text-white' : i < current ? 'text-[var(--ok)]' : 'text-white/40')}>
          {i + 1} {s}
        </span>
      ))}
      <span ref={bar} className="absolute bottom-[-1px] left-0 h-0.5 bg-[var(--red)]" style={{ width: `${100 / steps.length}%` }} />
    </div>
  );
}
