# Lite Cinemas - 3D Seat-View Booking (work sample)

Goal: a booking site where tapping a seat flies the camera into a 3D copy of the real hall and
shows the screen from that exact seat (like the reference "View from B4" video).

## Folder layout
01_reference/          put the hall photos + reference video here (keep originals)
02_blender/
  cinema_hall.blend    full 3D scene (collections: HALL_SHELL, SEATS, BOXES, VIEWPOINTS, LIGHTS, CAMERAS)
  scripts/01_build_shell.py   walls, pillars, red LED band, acoustic panels, ceiling, stage, curved SCREEN, tiers
  scripts/02_build_seats.py   seat model, 182 ODC seats (C-K), 14 couple boxes (A-B), VIEW_<seat> empties, seats.json
  scripts/03_lights_cameras.py  lights, comparison cameras (match photos 1/2/4/6), render settings
  scripts/04_export_web.py    GLB exports + seats.json
  textures/            generated tile / carpet / fabric textures
03_exports/
  cinema_shell.glb     hall + screen + box partitions (no seats)   ~590 KB raw, ~120 KB gzipped
  seat.glb             one seat (node SEAT) + end armrest (node SEAT_END), use THREE.InstancedMesh
  cinema_full.glb      everything, for quick previews (drag into https://gltf-viewer.donmccurdy.com)
  seats.json           210 seats: id, row, number, type, price, position, eye, lookAt, mapSide, pairId
04_renders/            Blender renders from the photo-matching cameras
05_web/
  seat-preview-prototype.html   single-file working prototype (needs internet for three.js CDN)
  prototype_template.html       same page with __SHELL__/__SEAT__/__LAYOUT__ placeholders

Rebuild: open Blender > Scripting > run scripts 01, 02, 03, 04 in order.

## Hall model (from the photos + online seat map)
- Seat map: A-B = 3D BOX couple boxes (7 pairs/row, LKR 900); C-K = 3D ODC (LKR 800 / 400 half).
- C and G have 21 seats, other ODC rows 20. Seats 1-8 = right-hand block when seated
  (seat 8 on the aisle), 9-20/21 = left-hand block (seat 9 on the aisle). K is the front row.
- Assumed sizes (CHANGE in 01_build_shell.py -> H dict once measured):
  hall 14.6 m wide x 17 m deep x 7.5 m high, screen 12.6 x 5.3 m (curved, 0.45 m sag),
  row pitch 1.0 m, rise 0.14 m per row, seat pitch 0.56 m, front row 4.5 m from the front wall.
- Coordinates in seats.json are three.js (Y-up, metres). A seated viewer looks towards +Z.

## Phases
1. DONE  Reference analysis, seat-map logic, project structure
2. DONE  Blender hall v1 (procedural, re-buildable), photo-matching renders
3. DONE  Web assets + single-file prototype: seat map -> fly-in -> drag-to-look, moving screen
4. NEXT  Accuracy pass (needs: tape measurements, seat close-ups, entrance/back-wall photos)
5. NEXT  Look pass: baked lighting (Cycles lightmap bake) or HDR-ish emissive tuning, seat number labels
6. LATER (Claude Code) Booking app: Next.js + React Three Fiber (or vanilla three),
         showtimes, seat locking/holds, checkout, admin; trailer as THREE.VideoTexture on mesh "SCREEN"
7. LATER Performance: gltf-transform (meshopt + KTX2/WebP), lazy-load 3D after the seat map, mobile tests

## Notes for the Claude Code phase
- Seats: one InstancedMesh per seat primitive; positions from seats.json; seatEnds for row-end armrests.
- Screen mesh "SCREEN" has UV 0..1 (u=0 = viewer's left). Use texture.flipY = false (glTF convention).
- Couple boxes: seats share pairId (e.g. "B3-B4") -> book both together.
- Booked/available state must come from the backend; the prototype fakes it.

## v2 (detail pass)
- Seats: rounded velvet backrest with stitched V-panel + magenta piping, padded cushion with number plaque,
  black armrests with round cup holders (from the seat reference photo). Velvet uses glTF sheen.
- Entrance: door at the top of the centre aisle behind the box rows, 5 lit steps down, steel handrails,
  padded doors opened into a dim corridor, green EXIT sign. Every aisle riser has amber step lights.
- Projector: booth port above/beside the entrance (lens glow) + soft projector beam in the web view.
- Textures: generated tileable PBR maps (colour + normal) for plaster, acoustic fabric, carpets,
  ceiling tiles, LED diffuser, AC units, padded doors, partitions, velvet.
- Web prototype: "Load trailer" button (or drag a video onto the page) plays it on the curved screen;
  served over http, a file named trailer.mp4 next to the page plays automatically.
- Assumption: entrance landing is ~0.9 m above the back box row (5 x 0.18 m steps). Change H["stair"] in 01_build_shell.py.
# LiteCinemas-3D-Booking
