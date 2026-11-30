# 03 · Booking flow and rules

1. **Show** — film, day (next 7 days), time (10:30, 14:00, 18:30, 21:15). Hall 1 only for now.
2. **Seats** — seat map mirrors the real booking page (screen at the bottom). Tapping a seat selects it and flies the
   camera to it. Seat status polls `GET /api/shows/:id/seats` every 5 s.
   - Max 8 seats. Couple boxes select/deselect as a pair. ODC seats: Full or Half ticket.
3. **Details** — `POST /hold` holds the seats for **5 minutes** (server-side). Timer shown; on expiry → back to seats.
   Name, Sri Lankan mobile (`0 7X XXX XXXX` / `+94 7X…`), optional email. Payment: pay at counter / simulated card
   (no card details collected).
4. **Ticket** — `POST /api/bookings` re-checks everything on the server (seat exists, pair complete, kind matches seat
   type, not booked/held by someone else) and prices it server-side. 409 with `conflicts` if a seat was taken.

## Prices
`PRICES` in `src/lib/catalog.ts`: box 900, full 800, half 400 (LKR). Also mirrored in `seats.json.categories`.

## Simulated customers
`isWalkInTaken()` in `repo.ts` marks ~18% of seats per show as sold (couple boxes as whole pairs) so the demo
hall is never empty. **Delete it when the real database is in.**

## Cancelling
`DELETE /api/bookings/:ref?deviceId=` marks the booking `cancelled`; the seats are free again.
