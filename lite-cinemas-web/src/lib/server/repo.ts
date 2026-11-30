import 'server-only';
// Mock booking repository: a JSON file in .data/db.json, so bookings survive `npm run dev` restarts.
// Swap this file for a Supabase/Postgres implementation later (see docs/04-backend-plan.md) -
// the API routes only use the BookingRepo interface below.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Booking, SeatStatus } from '../types';
import { HOLD_MINUTES } from '../catalog';

export interface Hold { showId: string; seatId: string; deviceId: string; expiresAt: number }
interface DB { bookings: Booking[]; holds: Hold[] }
export interface BookingRepo {
  seatStatus(showId: string, deviceId: string): Promise<SeatStatus>;
  hold(showId: string, seatIds: string[], deviceId: string): Promise<{ ok: boolean; conflicts: string[]; expiresAt: number }>;
  release(showId: string, deviceId: string): Promise<void>;
  create(b: Booking): Promise<{ ok: true; booking: Booking } | { ok: false; conflicts: string[] }>;
  listByDevice(deviceId: string): Promise<Booking[]>;
  cancel(ref: string, deviceId: string): Promise<boolean>;
}

const FILE = path.join(process.cwd(), '.data', 'db.json');
let lock: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> { const run = lock.then(fn, fn); lock = run.catch(() => undefined); return run; }
async function load(): Promise<DB> {
  try { return JSON.parse(await readFile(FILE, 'utf8')) as DB; } catch { return { bookings: [], holds: [] }; }
}
async function save(db: DB) { await mkdir(path.dirname(FILE), { recursive: true }); await writeFile(FILE, JSON.stringify(db, null, 1)); }
const live = (db: DB) => { const now = Date.now(); db.holds = db.holds.filter(h => h.expiresAt > now); return db; };

// Pretend other customers already bought ~18% of every show, so the demo hall is never empty.
// Remove when real data exists.
function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const isWalkInTaken = (showId: string, seatId: string) => {
  // couple boxes (rows A, B: pairs 1-2, 3-4, ...) are always taken together
  const m = /^([AB])(\d+)$/.exec(seatId);
  const key = m ? `${m[1]}box${Math.ceil(Number(m[2]) / 2)}` : seatId;
  return hash(`${key}|${showId}`) % 100 < 18;
};

export const jsonRepo: BookingRepo = {
  async seatStatus(showId, deviceId) {
    const db = live(await load());
    const booked = db.bookings.filter(b => b.showId === showId && b.status === 'confirmed').flatMap(b => b.seats.map(s => s.id));
    const holds = db.holds.filter(h => h.showId === showId);
    return { booked, held: holds.filter(h => h.deviceId !== deviceId).map(h => h.seatId), heldByYou: holds.filter(h => h.deviceId === deviceId).map(h => h.seatId) };
  },
  hold: (showId, seatIds, deviceId) => withLock(async () => {
    const db = live(await load());
    const taken = new Set([
      ...db.bookings.filter(b => b.showId === showId && b.status === 'confirmed').flatMap(b => b.seats.map(s => s.id)),
      ...db.holds.filter(h => h.showId === showId && h.deviceId !== deviceId).map(h => h.seatId),
    ]);
    const conflicts = seatIds.filter(id => taken.has(id) || isWalkInTaken(showId, id));
    const expiresAt = Date.now() + HOLD_MINUTES * 60_000;
    if (conflicts.length) return { ok: false, conflicts, expiresAt };
    db.holds = db.holds.filter(h => !(h.showId === showId && h.deviceId === deviceId));
    db.holds.push(...seatIds.map(seatId => ({ showId, seatId, deviceId, expiresAt })));
    await save(db);
    return { ok: true, conflicts: [], expiresAt };
  }),
  release: (showId, deviceId) => withLock(async () => {
    const db = live(await load()); db.holds = db.holds.filter(h => !(h.showId === showId && h.deviceId === deviceId)); await save(db);
  }),
  create: (b) => withLock(async () => {
    const db = live(await load());
    const taken = new Set([
      ...db.bookings.filter(x => x.showId === b.showId && x.status === 'confirmed').flatMap(x => x.seats.map(s => s.id)),
      ...db.holds.filter(h => h.showId === b.showId && h.deviceId !== b.deviceId).map(h => h.seatId),
    ]);
    const conflicts = b.seats.map(s => s.id).filter(id => taken.has(id) || isWalkInTaken(b.showId, id));
    if (conflicts.length) return { ok: false as const, conflicts };
    db.holds = db.holds.filter(h => !(h.showId === b.showId && h.deviceId === b.deviceId));
    db.bookings.push(b); await save(db);
    return { ok: true as const, booking: b };
  }),
  async listByDevice(deviceId) { return (await load()).bookings.filter(b => b.deviceId === deviceId).sort((a, c) => c.createdAt.localeCompare(a.createdAt)); },
  cancel: (ref, deviceId) => withLock(async () => {
    const db = await load(); const b = db.bookings.find(x => x.ref === ref && x.deviceId === deviceId);
    if (!b || b.status === 'cancelled') return false; b.status = 'cancelled'; await save(db); return true;
  }),
};
export const repo: BookingRepo = jsonRepo;
