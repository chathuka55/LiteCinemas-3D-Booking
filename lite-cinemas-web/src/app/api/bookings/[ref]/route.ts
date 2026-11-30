import type { NextRequest } from 'next/server';
import { repo } from '@/lib/server/repo';

// DELETE /api/bookings/:ref?deviceId=...  ->  cancel (seats go back on sale)
export async function DELETE(req: NextRequest, ctx: RouteContext<'/api/bookings/[ref]'>) {
  const { ref } = await ctx.params;
  const deviceId = req.nextUrl.searchParams.get('deviceId');
  if (!deviceId) return Response.json({ error: 'deviceId required' }, { status: 400 });
  const ok = await repo.cancel(ref, deviceId);
  return ok ? new Response(null, { status: 204 }) : Response.json({ error: 'Booking not found' }, { status: 404 });
}
