# 02 · 3D pipeline (Blender → web)

## Source of truth
`Downloads/LiteCinemas-3D-Booking/02_blender/scripts/` — run in Blender (Scripting tab) **in order**:
1. `01_build_shell.py` — resets the scene; builds walls, pillars, red LED band, acoustic panels, ceiling, stage,
   curved SCREEN, stadium tiers, aisle steps + step lights, entrance (door, 5 steps up, landing, rails, EXIT sign),
   projector port. Generates tileable PBR textures (colour + normal) with numpy. All sizes live in the `H` dict at the top.
2. `02_build_seats.py` — the velvet seat (stitched V back panel, piping, cushion plaque, black armrests + cup holders),
   places 182 ODC seats + 14 couple boxes (partitions, yellow tags), writes `VIEW_<seat>` empties and `seats.json`.
3. `03_lights_cameras.py` — Blender lights + cameras matching the reference photos (for renders only).
4. `04_export_web.py` — exports `cinema_shell.glb`, `seat.glb`, `cinema_full.glb`, `seats.json` to `03_exports/`.

Then copy `03_exports/{cinema_shell.glb,seat.glb,seats.json}` into this repo's `public/models/`.

## Files in public/models
| File | Contents |
|---|---|
| `cinema_shell.glb` | hall + `SCREEN` mesh + couple-box partitions. Merged per material (~25 draw calls). Textures embedded (JPEG). |
| `seat.glb` | node `SEAT` (one seat, 6 materials) and `SEAT_END` (row-end armrest). Instanced in the browser. |
| `seats.json` | `seats[]` with `id, row, number, type, position, eye, lookAt, mapSide, pairId`; `seatEnds[]`; `screen`; `projectorLens`; `entrance`; `categories` (prices). |

## Coordinates
three.js / glTF, Y-up, metres. Screen centre ≈ (0, 4.1, −1.1); audience z −4 … −17; seated viewers look towards +Z.
Conversion from Blender: `three = (blender.x, blender.z, −blender.y)`.

## The SCREEN mesh
UV 0..1, u = 0 on the viewer's left. Textures need `flipY = false` (glTF convention). `HallScene` swaps its material for a
`MeshBasicMaterial` with a canvas placeholder film, or a `VideoTexture` when a trailer is loaded.

## Velvet
Seat materials use glTF sheen (pink tint). three.js renders sheen stronger than Blender, so `HallScene` scales
`sheenColor` by 0.35. Tune there, not in Blender, if seats look too pink or too dark.

## Performance ideas (not done yet)
- `gltf-transform optimize public/models/cinema_shell.glb --compress meshopt --texture-compress webp` (~3× smaller)
- Bake lighting (Cycles) into a lightmap for the shell; use `MeshBasicMaterial` + lightMap
- Lower-poly seat for phones (current seat ≈ 4.7k triangles × 210 instances)
