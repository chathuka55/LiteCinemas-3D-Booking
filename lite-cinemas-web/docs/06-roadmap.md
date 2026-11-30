# 06 · Roadmap / next tasks

## Now
- [ ] Real backend: Supabase per docs/04-backend-plan.md (repo swap, `book_seats` RPC, realtime seat updates)
- [ ] Auth: Supabase phone OTP; replace `deviceId`
- [ ] Films/shows/prices from the database; admin page to add shows
- [ ] Real trailer (`public/media/trailer.mp4`) and poster images

## Soon
- [ ] Payments (PayHere / card gateway) behind the `payment` field
- [ ] Ticket QR code + email/SMS confirmation
- [ ] Hold extension / release on tab close (`navigator.sendBeacon` to `DELETE /hold`)
- [ ] Mobile polish: bottom-sheet seat map on phones, lower-poly seat LOD
- [ ] Compress models (meshopt + WebP), bake lighting
- [ ] Tests: Playwright booking flow, API route tests

## Model accuracy (Blender)
- [ ] Tape measurements of the real hall → update `H` in `01_build_shell.py`
- [ ] Seat-number labels on seat backs; real poster frames; accurate projector booth
