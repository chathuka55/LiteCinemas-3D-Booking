'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export function Chip({ active, sub, children, className, tone = 'light', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; sub?: ReactNode; tone?: 'light' | 'red' }) {
  return (
    <button type="button" {...p}
      className={cn('min-h-11 rounded-xl border px-3.5 py-2 text-left text-sm leading-tight transition',
        active ? (tone === 'red' ? 'border-[var(--red)] bg-[var(--red)] text-white' : 'border-white bg-white text-black') : 'border-white/10 bg-white/[.04] hover:border-white/30',
        className)}>
      <span className="block font-semibold">{children}</span>
      {sub && <span className={cn('block text-[11px]', active ? 'opacity-70' : 'text-white/50')}>{sub}</span>}
    </button>
  );
}
