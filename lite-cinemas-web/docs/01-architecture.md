# 01 · Architecture

```
Browser                                   Next.js server (Route Handlers)            Storage
────────────────────────────────          ─────────────────────────────────          ─────────────────
/book  BookingFlow (client)               GET  /api/shows?movieId=                    catalog.ts (static)
  ├─ ShowPicker                           GET  /api/shows/:showId/seats?deviceId=     repo.ts → .data/db.json
  ├─ SeatMap  ── zustand store ──┐        POST /api/shows/:showId/hold                (mock; swap for Supabase)
  ├─ SelectionSummary            │        DELETE /api/shows/:showId/hold?deviceId=
  ├─ CheckoutForm ── api.ts ─────┼──────▶ POST /api/bookings
  └─ TicketStub                  │        GET  /api/bookings?deviceId=
HallViewer → HallScene (R3F) ◀───┘        DELETE /api/bookings/:ref?deviceId=
  reads public/models/*.glb + seats.json
```

## State (src/lib/client/store.ts, zustand)
`hall` (seats.json) · `movieId/date/time` → `showId` · `step` · `selection {seatId: 'box'|'full'|'half'}` ·
`status {booked, held, heldByYou}` · `holdExpiresAt` · `view` (overview | entrance | seat) + `viewNonce` · `trailerUrl`.
The seat map and the 3D scene both read the same store, so selecting a seat recolours it in 3D and flies the camera.

## Identity (for now)
No accounts yet. `getDeviceId()` stores a random UUID in localStorage; the API uses it for holds and "my bookings".
Replace with Supabase Auth `user.id` (docs/04-backend-plan.md).

## Show ids
`<movieId>_<YYYY-MM-DD>_<HHMM>`, e.g. `sands-of-tomorrow_2026-11-30_1830` (`makeShowId` / `parseShowId` in catalog.ts).
When shows move to the database, keep the API shape and look the show up by id instead of parsing it.

## Rendering notes
- Pages `/`, `/book`, `/bookings` are static shells; all data is fetched on the client.
- API routes are dynamic (they read the request / file system).
- `HallScene` is client-only (`next/dynamic`, `ssr: false`). Seats are `InstancedMesh`es (one draw call per material);
  per-seat colours via `setColorAt` (taken = dark, selected = green, held by you = amber).
