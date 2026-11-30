import type { Metadata } from 'next';
import { Suspense } from 'react';
import BookingFlow from '@/components/booking/BookingFlow';

export const metadata: Metadata = { title: 'Book tickets' };
export default function BookPage() {
  // BookingFlow reads ?movie= with useSearchParams, so it sits inside Suspense.
  return <main className="flex-1"><Suspense fallback={<div className="p-10 text-white/50">Loading…</div>}><BookingFlow /></Suspense></main>;
}
