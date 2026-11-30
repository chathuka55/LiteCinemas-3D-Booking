'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';

export function Dialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open && card.current) gsap.fromTo(card.current, { y: 16, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' }); }, [open]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); if (open) addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose} role="presentation">
      <div ref={card} role="dialog" aria-modal className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#15151c] p-5" onClick={e => e.stopPropagation()}>{children}</div>
    </div>
  );
}
