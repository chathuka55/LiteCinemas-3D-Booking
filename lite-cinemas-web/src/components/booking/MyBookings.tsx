'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client/api';
import type { Booking } from '@/lib/types';
import { TicketStub } from './TicketStub';
import { Dialog } from '@/components/ui/Dialog';
import { ShimmerButton } from '@/components/ui/ShimmerButton';

export default function MyBookings() {
  const [list, setList] = useState<Booking[] | null>(null), [cancelRef, setCancelRef] = useState<string | null>(null), [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => api.myBookings().then(r => setList(r.bookings)).catch(() => setErr('Could not load your bookings.')), []);
  useEffect(() => { load(); }, [load]);
  return (
    <div>
      <h1 className="font-display text-4xl">My bookings</h1>
      <p className="mt-1 text-sm text-white/55">Bookings made on this device.</p>
      {err && <div className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">{err}</div>}
      {list === null && !err && <p className="mt-8 text-white/50">Loading…</p>}
      {list?.length === 0 && <div className="mt-10 rounded-2xl border border-white/10 p-8 text-center text-white/60">No bookings yet. <Link href="/book" className="text-white underline">Book a seat</Link></div>}
      <div className="mt-6 grid gap-5">
        {list?.map(b => (
          <div key={b.ref} className={b.status === 'cancelled' ? 'opacity-50' : ''}>
            <TicketStub booking={b} />
            {b.status === 'confirmed' && <div className="mt-2 flex justify-end"><button type="button" onClick={() => setCancelRef(b.ref)} className="rounded-lg px-3 py-2 text-sm text-red-300 hover:bg-red-500/10">Cancel booking</button></div>}
          </div>
        ))}
      </div>
      <Dialog open={!!cancelRef} onClose={() => setCancelRef(null)}>
        <p>Cancel booking <b>{cancelRef}</b>? The seats go back on sale.</p>
        <div className="mt-4 flex gap-2">
          <ShimmerButton variant="ghost" className="flex-1" onClick={() => setCancelRef(null)}>Keep it</ShimmerButton>
          <ShimmerButton className="flex-1" onClick={async () => { const r = cancelRef!; setCancelRef(null); await api.cancel(r).catch(() => setErr('Could not cancel.')); load(); }}>Cancel booking</ShimmerButton>
        </div>
      </Dialog>
    </div>
  );
}
