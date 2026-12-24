import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { MAX_SEATS, parseShowId, priceOf } from '@/lib/catalog';
import { getHall } from '@/lib/server/hall';
import { repo } from '@/lib/server/repo';
import type { Booking } from '@/lib/types';

const Body = z.object({
  showId: z.string(),
  deviceId: z.string().min(8).max(64),
  seats: z.array(z.object({ id: z.string().regex(/^[A-K]\d{1,2}$/), kind: z.enum(['box', 'full', 'half']) })).min(1).max(MAX_SEATS)
    .refine(seats => new Set(seats.map(s => s.id)).size === seats.length, 'Each seat can only be booked once'),
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().regex(/^(?:0|\+?94)7\d{8}$/, 'Sri Lankan mobile number'),
    email: z.string().trim().email().max(120).optional().or(z.literal('')),
  }),
  payment: z.enum(['counter', 'card-simulated']),
});

// GET /api/bookings?deviceId=...  ->  this device's bookings
export async function GET(req: NextRequest) {
  const deviceId = req.nextUrl.searchParams.get('deviceId');
  if (!deviceId) return Response.json({ error: 'deviceId required' }, { status: 400 });
  return Response.json({ bookings: await repo.listByDevice(deviceId) }, { headers: { 'Cache-Control': 'no-store' } });
}

// POST /api/bookings  ->  201 { booking } | 409 { conflicts } | 400 { error }
export async function POST(req: NextRequest) {
  const raw = await req.json().catch(() => null);
  if (raw?.customer?.phone) raw.customer.phone = String(raw.customer.phone).replace(/[\s-]/g, '');
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  const b = parsed.data;
  const show = parseShowId(b.showId);
  if (!show) return Response.json({ error: 'Unknown show' }, { status: 404 });
  const hall = await getHall();
  const byId = new Map(hall.seats.map(s => [s.id, s]));
  const ids = new Set(b.seats.map(s => s.id));
  for (const s of b.seats) {
    const def = byId.get(s.id);
    if (!def) return Response.json({ error: `Seat ${s.id} does not exist` }, { status: 400 });
    if ((def.type === 'BOX') !== (s.kind === 'box')) return Response.json({ error: `Wrong ticket type for ${s.id}` }, { status: 400 });
    if (def.pairId && !def.pairId.split('-').every(p => ids.has(p))) return Response.json({ error: `Couple box ${def.pairId} must be booked together` }, { status: 400 });
  }
  const seats = b.seats.map(s => ({ ...s, price: priceOf(s.kind) }));
  const booking: Booking = {
    ref: 'LC-' + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 4).toUpperCase(),
    showId: b.showId, movieId: show.movieId, seats, total: seats.reduce((t, s) => t + s.price, 0),
    customer: { name: b.customer.name, phone: b.customer.phone, email: b.customer.email || undefined },
    payment: b.payment, deviceId: b.deviceId, createdAt: new Date().toISOString(), status: 'confirmed',
  };
  const r = await repo.create(booking);
  if (!r.ok) return Response.json({ error: 'Some seats were just taken', conflicts: r.conflicts }, { status: 409 });
  return Response.json({ booking: r.booking }, { status: 201 });
}
