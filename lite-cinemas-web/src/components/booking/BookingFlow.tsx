'use client';
import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useBooking, showIdOf } from '@/lib/client/store';
import { api } from '@/lib/client/api';
import { MOVIES } from '@/lib/catalog';
import HallViewer from '@/components/three/HallViewer';
import { Stepper } from '@/components/ui/Stepper';
import { ShimmerButton } from '@/components/ui/ShimmerButton';
import { ShowPicker } from './ShowPicker';
import { SeatMap } from './SeatMap';
import { SelectionSummary } from './SelectionSummary';
import { CheckoutForm } from './CheckoutForm';
import { TicketStub } from './TicketStub';

const STEPS = ['Show', 'Seats', 'Details', 'Ticket'] as const;
const IDX = { show: 0, seats: 1, details: 2, ticket: 3 } as const;

export default function BookingFlow() {
  const st = useBooking();
  const params = useSearchParams();
  const showId = showIdOf(st);

  // load the hall layout once; honour ?movie=
  const { hall, setHall, setNotice, pickShow, setStatus, setHold, setStep } = st;
  useEffect(() => { if (!hall) api.hall().then(setHall).catch(() => setNotice('Could not load the hall layout.')); }, [hall, setHall, setNotice]);
  useEffect(() => { const m = params.get('movie'); if (m && MOVIES.some(x => x.id === m)) pickShow({ movieId: m }); }, [params, pickShow]);

  // live seat availability while choosing / checking out (polls the mock API every 5 s)
  const refresh = useCallback(() => api.seatStatus(showId).then(setStatus).catch(() => {}), [showId, setStatus]);
  useEffect(() => {
    if (st.step !== 'seats' && st.step !== 'details') return;
    refresh(); const t = setInterval(refresh, 5000); return () => clearInterval(t);
  }, [st.step, refresh]);

  const toSeats = () => { st.setStep('seats'); st.look({ kind: 'overview' }); };
  const toDetails = async () => {
    const ids = Object.keys(st.selection); if (!ids.length) return;
    try {
      const r = await api.hold(showId, ids);
      st.setHold(r.expiresAt); st.setStep('details');
    } catch (e) {
      const err = e as Error & { body?: { conflicts?: string[] } };
      st.setNotice(`Sorry, ${err.body?.conflicts?.join(', ') ?? 'a seat'} was just taken.`); refresh();
    }
  };
  const back = () => { api.release(showId); st.setHold(null); st.setStep('seats'); refresh(); };
  const expired = useCallback(() => { setHold(null); setStep('seats'); setNotice('Your hold ran out - pick your seats again.'); }, [setHold, setStep, setNotice]);
  const done = () => { st.setStep('ticket'); const first = st.lastBooking?.seats[0]?.id; if (first) st.look({ kind: 'seat', seatId: first }); };

  const movie = MOVIES.find(m => m.id === st.movieId)!;
  return (
    <div className="grid h-[calc(100dvh-64px)] grid-cols-1 grid-rows-[44vh_1fr] lg:grid-cols-[480px_minmax(0,1fr)] lg:grid-rows-1">
      <aside className="order-2 overflow-y-auto border-white/10 bg-[var(--panel)] lg:order-1 lg:border-r">
        <div className="sticky top-0 z-10 bg-[var(--panel)]"><Stepper steps={[...STEPS]} current={IDX[st.step]} /></div>
        <div className="p-4">
          {st.step === 'show' && <ShowPicker onNext={toSeats} />}
          {st.step === 'seats' && (
            <div className="space-y-4">
              <div><h2 className="font-display text-2xl">{movie.title}</h2><p className="text-xs text-white/55">{st.date} · {st.time} · Hall 1 · {movie.format}</p></div>
              <SeatMap />
              <SelectionSummary />
              <div className="flex gap-2">
                <ShimmerButton variant="ghost" className="flex-1" onClick={() => st.setStep('show')}>Back</ShimmerButton>
                <ShimmerButton className="flex-1" disabled={!Object.keys(st.selection).length} onClick={toDetails} data-testid="continue">Continue</ShimmerButton>
              </div>
            </div>
          )}
          {st.step === 'details' && <CheckoutForm onBack={back} onDone={done} onExpired={expired} />}
          {st.step === 'ticket' && st.lastBooking && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl">You&apos;re booked</h2>
              <TicketStub booking={st.lastBooking} />
              <div className="flex gap-2">
                <ShimmerButton variant="ghost" className="flex-1" onClick={() => st.look({ kind: 'seat', seatId: st.lastBooking!.seats[0].id })}>See my view</ShimmerButton>
                <ShimmerButton className="flex-1" onClick={toSeats}>Book another</ShimmerButton>
              </div>
              <Link href="/bookings" className="block text-center text-sm text-white/60 underline-offset-4 hover:underline">All my bookings</Link>
            </div>
          )}
        </div>
      </aside>
      <section className="relative order-1 lg:order-2"><HallViewer /></section>
    </div>
  );
}
