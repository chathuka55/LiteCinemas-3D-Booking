import type { NextRequest } from 'next/server';
import { parseShowId } from '@/lib/catalog';
import { getHall } from '@/lib/server/hall';
import { isWalkInTaken, repo } from '@/lib/server/repo';

// GET /api/shows/:showId/seats?deviceId=...  ->  { booked, held, heldByYou }
export async function GET(req: NextRequest, ctx: RouteContext<'/api/shows/[showId]/seats'>) {
  const { showId } = await ctx.params;
  if (!parseShowId(showId)) return Response.json({ error: 'Unknown show' }, { status: 404 });
  const deviceId = req.nextUrl.searchParams.get('deviceId') ?? '';
  const [status, hall] = await Promise.all([repo.seatStatus(showId, deviceId), getHall()]);
  const walkIns = hall.seats.filter(s => isWalkInTaken(showId, s.id)).map(s => s.id);
  return Response.json({ ...status, booked: [...new Set([...status.booked, ...walkIns])] }, { headers: { 'Cache-Control': 'no-store' } });
}
