# Lite Cinemas — booking site with 3D seat view

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · React Three Fiber · GSAP · React Bits

Customers pick a show, tap a seat on the map and the camera flies into a 3D model of **Lite Cinemas Hall 1**
(built in Blender from photos of the real hall) to show the view from that exact seat. Then they book.

## Run it
```bash
npm install
npm run dev        # http://localhost:3000
```
- `/` home · `/book` booking flow · `/bookings` my bookings
- Put a trailer at `public/media/trailer.mp4` and it plays on the 3D screen (or use **Load trailer**).
- Bookings are saved by a mock backend in `.data/db.json` (delete the file to reset).

## Docs
Start with [`docs/`](docs):
overview · architecture · 3D pipeline · booking flow · backend plan (Supabase) · UI components · roadmap · design prompts.
