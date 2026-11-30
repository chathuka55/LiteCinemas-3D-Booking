'use client';
import type { Booking, Customer, HallLayout, SeatStatus, TicketKind } from '../types';
import { getDeviceId } from './device';

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || res.statusText), { status: res.status, body });
  return body as T;
}
export const api = {
  hall: () => fetch('/models/seats.json').then(r => json<HallLayout>(r)),
  seatStatus: (showId: string) => fetch(`/api/shows/${showId}/seats?deviceId=${getDeviceId()}`, { cache: 'no-store' }).then(r => json<SeatStatus>(r)),
  hold: (showId: string, seatIds: string[]) =>
    fetch(`/api/shows/${showId}/hold`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ deviceId: getDeviceId(), seatIds }) })
      .then(r => json<{ ok: boolean; conflicts: string[]; expiresAt: number }>(r)),
  release: (showId: string) => fetch(`/api/shows/${showId}/hold?deviceId=${getDeviceId()}`, { method: 'DELETE' }),
  book: (input: { showId: string; seats: { id: string; kind: TicketKind }[]; customer: Customer; payment: 'counter' | 'card-simulated' }) =>
    fetch('/api/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...input, deviceId: getDeviceId() }) })
      .then(r => json<{ booking: Booking }>(r)),
  myBookings: () => fetch(`/api/bookings?deviceId=${getDeviceId()}`, { cache: 'no-store' }).then(r => json<{ bookings: Booking[] }>(r)),
  cancel: (ref: string) => fetch(`/api/bookings/${ref}?deviceId=${getDeviceId()}`, { method: 'DELETE' }).then(r => { if (!r.ok) throw new Error('Could not cancel'); }),
};
