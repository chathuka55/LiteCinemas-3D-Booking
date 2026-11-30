'use client';
import { MOVIES, formatLKR, parseShowId } from '@/lib/catalog';
import type { Booking } from '@/lib/types';

export function TicketStub({ booking }: { booking: Booking }) {
  const show = parseShowId(booking.showId), movie = MOVIES.find(m => m.id === booking.movieId);
  const when = show ? `${new Date(show.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${show.time}` : '';
  return (
    <div className="relative rounded-2xl border border-[#4a2830] bg-gradient-to-br from-[#2a1216] to-[#17141d] p-5 before:absolute before:-left-2.5 before:top-[62%] before:h-5 before:w-5 before:rounded-full before:bg-[var(--panel)] after:absolute after:-right-2.5 after:top-[62%] after:h-5 after:w-5 after:rounded-full after:bg-[var(--panel)]">
      <div className="text-xs text-white/55">Booking reference</div>
      <div className="font-display text-3xl tracking-wider" data-testid="ticket-ref">{booking.ref}</div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-white/55">
        {[['Film', movie?.title], ['Hall', 'Hall 1'], ['When', when], ['Seats', booking.seats.map(s => s.id).join(', ')], ['Name', booking.customer.name], ['Total', formatLKR(booking.total)]].map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd className="text-[15px] font-semibold text-white">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-4 border-t border-dashed border-[#5a3a40] pt-3 text-xs text-[#d9a3ab]">
        Demo ticket · {booking.payment === 'card-simulated' ? 'card payment simulated' : 'pay at the counter'} · {booking.status === 'cancelled' ? 'CANCELLED' : 'confirmed'}
      </div>
    </div>
  );
}
