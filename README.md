# Lite Cinemas – 3D Seat-View Booking

A cinema booking site for **Lite Cinemas, Hall 1** with a 3D seat-view preview. The customer picks a show and taps
a seat on the map. The camera then flies into a 3D model of the real hall and shows the screen from that exact seat,
before they book.

The hall was modelled in Blender from photos of the real hall and the online seat map.

## Status

| Phase | What | State |
|---|---|---|
| 1 | Reference analysis (photos, seat map, reference video) | Done |
| 2 | Blender model of Hall 1 (procedural, re-buildable from scripts) | Done |
| 3 | Web assets (GLB models + `seats.json`) and a single-file three.js prototype | Done |
| 4 | Detail pass: velvet seats with cup holders, entrance with 5 steps, projector booth, textures | Done |
| 5 | Next.js booking app: home, booking flow, my bookings, 3D viewer | Done |
| 6 | Mock backend (route handlers + JSON file) with seat holds and conflict checks | Done |
| 7 | Real database (Supabase/Postgres) and auth | Next |
| 8 | Payments, admin, real trailer and posters, model accuracy pass | Later |

## Repository layout

```
01_reference/        original hall photos and reference video (not tracked)
02_blender/
  cinema_hall.blend  full 3D scene
  scripts/           01_build_shell.py, 02_build_seats.py, 03_lights_cameras.py, 04_export_web.py
  textures/          generated tile / carpet / fabric textures
03_exports/          cinema_shell.glb, seat.glb, cinema_full.glb, seats.json
04_renders/          Blender renders from the photo-matching cameras
05_web/              first single-file three.js prototype
docs/                original project phase notes
lite-cinemas-web/    the Next.js booking site (see below)
```

To rebuild the 3D assets: open `cinema_hall.blend` in Blender, then run scripts `01` to `04` from the Scripting tab
in order. The exports are copied into `lite-cinemas-web/public/models/`.

## The hall model

- 210 seats. Rows **A-B** are 14 couple boxes (7 pairs per row, LKR 900 a seat). Rows **C-K** are ODC seats
  (LKR 800 full / LKR 400 half).
- Rows C and G have 21 seats, the other ODC rows 20. Row K is the front row.
- Seats are exported with id, row, number, type, price, position, eye point, look-at target and `pairId`
  (couple boxes are always booked together).
- Sizes are assumed until the hall is measured: 14.6 m wide, about 17-19 m deep, 7.5 m high, curved screen
  12.6 x 5.3 m. They are set in the `H` dict in `01_build_shell.py`.

## The booking site (`lite-cinemas-web/`)

Next.js 16, React 19, TypeScript, Tailwind CSS 4, React Three Fiber, GSAP and React Bits components.

```bash
cd lite-cinemas-web
npm install
npm run dev        # http://localhost:3000
```

- `/` home page, `/book` booking flow, `/bookings` my bookings.
- Booking flow: pick film, day and time, then pick seats on the map (max 8) with a 3D fly-in view,
  then enter details (seats are held server-side for 5 minutes), then get the ticket.
- The server re-checks seats, pairs and prices on every booking and returns 409 with the conflicting seats if
  someone else took them.
- Put a trailer at `public/media/trailer.mp4` and it plays on the 3D screen.
- The mock backend stores bookings in `.data/db.json` (delete it to reset). It also simulates sold seats so the
  demo hall is never empty. Both go away when Supabase replaces it.

More detail is in [`lite-cinemas-web/docs/`](lite-cinemas-web/docs): overview, architecture, 3D pipeline, booking flow,
backend plan, UI components and roadmap.

## Next steps

- Supabase backend (`book_seats` RPC, realtime seat updates) and phone OTP auth
- Films, shows and prices from the database, plus an admin page
- Payments (PayHere or a card gateway), ticket QR code, SMS/email confirmation
- Real trailer and posters, tape measurements of the hall, mobile polish, model compression
