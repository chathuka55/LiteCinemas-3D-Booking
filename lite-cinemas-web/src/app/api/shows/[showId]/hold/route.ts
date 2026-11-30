import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { MAX_SEATS, parseShowId } from '@/lib/catalog';
import { repo } from '@/lib/server/repo';

const Body = z.object({ deviceId: z.string().min(8).max(64), seatIds: z.array(z.string().regex(/^[A-K]\d{1,2}$/)).min(1).max(MAX_SEATS) });

// POST /api/shows/:showId/hold  { deviceId, seatIds }  ->  hold seats for 5 minutes while the customer checks out
export async function POST(req: NextRequest, ctx: RouteContext<'/api/shows/[showId]/hold'>) {
  const { showId } = await ctx.params;
  if (!parseShowId(showId)) return Response.json({ error: 'Unknown show' }, { status: 404 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400 });
  const r = await repo.hold(showId, parsed.data.seatIds, parsed.data.deviceId);
  return Response.json(r, { status: r.ok ? 200 : 409 });
}
// DELETE /api/shows/:showId/hold?deviceId=...  ->  release this device's hold
export async function DELETE(req: NextRequest, ctx: RouteContext<'/api/shows/[showId]/hold'>) {
  const { showId } = await ctx.params;
  const deviceId = req.nextUrl.searchParams.get('deviceId');
  if (!deviceId) return Response.json({ error: 'deviceId required' }, { status: 400 });
  await repo.release(showId, deviceId);
  return new Response(null, { status: 204 });
}
