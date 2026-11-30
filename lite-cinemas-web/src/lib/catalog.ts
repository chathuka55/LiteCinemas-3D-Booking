// Sample catalogue. Films are fictional placeholders - replace with real data from the database later.
import type { Movie, Show, TicketKind } from './types';

export const MOVIES: Movie[] = [
  { id: 'sands-of-tomorrow', title: 'Sands of Tomorrow', tagline: 'One map. One desert. No way back.', runtime: '2h 14m', rating: 'PG-13', genre: 'Adventure · Sci-fi', format: '3D', palette: ['#f6d7a8', '#e59a5b', '#7a3420'] },
  { id: 'monsoon-signal', title: 'Monsoon Signal', tagline: 'The storm is listening.', runtime: '1h 58m', rating: 'PG-13', genre: 'Thriller', format: '2D', palette: ['#9fd3e6', '#2f6f8f', '#0e2433'] },
  { id: 'last-lighthouse', title: 'The Last Lighthouse', tagline: 'Keep the light on.', runtime: '1h 46m', rating: 'PG', genre: 'Family · Drama', format: '2D', palette: ['#ffe8a3', '#e08a3c', '#2d1f3d'] },
];
export const TIMES = ['10:30', '14:00', '18:30', '21:15'] as const;
export const DAYS_AHEAD = 7;
export const MAX_SEATS = 8;
export const HOLD_MINUTES = 5;
export const PRICES: Record<TicketKind, number> = { box: 900, full: 800, half: 400 };

const pad = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Show ids look like `sands-of-tomorrow_2026-11-30_1830` - safe for URLs and database keys. */
export const makeShowId = (movieId: string, date: string, time: string) => `${movieId}_${date}_${time.replace(':', '')}`;
export function parseShowId(id: string): Show | null {
  const m = /^([a-z0-9-]+)_(\d{4}-\d{2}-\d{2})_(\d{4})$/.exec(id);
  if (!m) return null;
  const movie = MOVIES.find(x => x.id === m[1]);
  const time = `${m[3].slice(0, 2)}:${m[3].slice(2)}`;
  if (!movie || !TIMES.includes(time as (typeof TIMES)[number])) return null;
  return { id, movieId: movie.id, hallId: 'hall-1', date: m[2], time, format: movie.format };
}
export function upcomingDates(from = new Date()): string[] {
  const d0 = new Date(from); d0.setHours(0, 0, 0, 0);
  return Array.from({ length: DAYS_AHEAD }, (_, i) => { const d = new Date(d0); d.setDate(d.getDate() + i); return dateKey(d); });
}
export const priceOf = (kind: TicketKind) => PRICES[kind];
export const formatLKR = (n: number) => `LKR ${n.toLocaleString('en-US')}`;
