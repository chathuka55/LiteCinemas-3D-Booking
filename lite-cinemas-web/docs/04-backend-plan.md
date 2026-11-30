# 04 · Backend plan — Supabase (Postgres)

Chosen direction: **Supabase** (Postgres + Auth + Row Level Security). MongoDB would also work, but seat booking needs
a hard "one booking per seat per show" guarantee, which a Postgres unique constraint gives for free.

## Steps
1. Create a Supabase project. Copy `.env.example` → `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only).
2. Run `supabase/migrations/0001_init.sql` (SQL editor or `supabase db push`).
3. `npm i @supabase/supabase-js @supabase/ssr`
4. Write `src/lib/server/supabaseRepo.ts` implementing the `BookingRepo` interface from `repo.ts`, then change the last
   line of `repo.ts` to `export const repo = supabaseRepo`. The API routes do not need to change.
5. Booking must be atomic: call the `book_seats` SQL function (in the migration) with `supabase.rpc(...)`.
6. Replace `deviceId` with the signed-in user id (Supabase Auth: phone OTP fits Sri Lankan customers well).
7. Move films/shows from `catalog.ts` to the `movies` / `shows` tables; keep `parseShowId` only as a fallback.

## Schema (summary — full SQL in supabase/migrations/0001_init.sql)
- `movies(id, title, tagline, runtime_min, rating, genre, format, poster_url, trailer_url)`
- `halls(id, name)` and `seats(hall_id, seat_id, row, number, type, pair_id)` — seeded from `public/models/seats.json`
- `shows(id, movie_id, hall_id, starts_at, format, price_full, price_half, price_box)`
- `bookings(ref, show_id, user_id, customer_name, phone, email, payment, total, status, created_at)`
- `booking_seats(booking_ref, show_id, seat_id, kind, price)` + **unique (show_id, seat_id) where active**
- `seat_holds(show_id, seat_id, user_id, expires_at)` + unique (show_id, seat_id)

## Realtime
Subscribe to `booking_seats` and `seat_holds` changes for the open show (Supabase Realtime) instead of 5-second polling.
