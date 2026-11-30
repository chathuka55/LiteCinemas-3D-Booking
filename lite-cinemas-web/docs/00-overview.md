# 00 · Overview

## Goal
A booking website for Lite Cinemas where the customer can **see the screen from their seat before booking**, like
the "seat view" apps (reference video in the project brief): seat map → tap seat → animated fly-in to a first-person view.

## What exists (Nov 2026)
| Phase | Status |
|---|---|
| 1. Reference analysis (hall photos, seat map, video) | done |
| 2. Blender model of Hall 1 (procedural, re-buildable) | done — v3 |
| 3. Web assets (GLB + seats.json) | done |
| 4. Detail pass: velvet seats with cup holders, entrance, projector booth, textures | done |
| 5. Next.js app: home, booking flow, my bookings, 3D viewer | done |
| 6. Mock backend (Route Handlers + JSON file) with holds & conflict checks | done |
| 7. Real database (Supabase/Postgres) + auth | next |
| 8. Payments, admin, real content | later |

## Hall 1 facts used by the model
- 210 seats. Rows **A–B**: 14 couple boxes (pairs 1-2 … 13-14), LKR 900 a seat. Rows **C–K**: ODC, LKR 800 full / 400 half.
- C and G have 21 seats, other ODC rows 20. Seats 1–8 are on the right when seated (8 on the aisle), 9–20/21 on the left.
- K is the front row. Rows rise 0.14 m each; box rows sit higher.
- **Entrance**: door in the back wall on the aisle line, behind row A. You climb **5 steps up** to a landing level with row A,
  then walk forward/down the aisle. Projector port high on the back wall above the door.
- Assumed sizes (no tape measurements yet): 14.6 m wide, 19.2 m deep, 7.5 m high; screen 12.6 × 5.3 m, curved.

## Where the other project files are
On Chathuka's PC: `Downloads/LiteCinemas-3D-Booking/`
- `02_blender/` — `cinema_hall.blend` + build scripts `01..04` (re-run to regenerate everything)
- `03_exports/` — the GLB/JSON files copied into `public/models/`
- `04_renders/`, `05_web/` (first prototypes)
