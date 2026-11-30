'use client';
// 21st.dev-style shimmer button (written for this project; swap for a 21st.dev component if you prefer).
import type { ButtonHTMLAttributes } from 'react';
import { cn } from './cn';

export function ShimmerButton({ className, children, variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }) {
  return (
    <button
      {...props}
      className={cn(
        'group relative inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden rounded-xl px-5 text-[15px] font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40',
        variant === 'primary' ? 'bg-[var(--red)] text-white shadow-[0_8px_30px_-8px_rgba(211,32,47,.8)] hover:bg-[#e12a3a]' : 'border border-white/15 bg-white/[.03] text-white hover:bg-white/10',
        className,
      )}
    >
      {variant === 'primary' && (
        <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:animate-[shimmer_1.1s_ease]" />
      )}
      <span className="relative">{children}</span>
    </button>
  );
}
