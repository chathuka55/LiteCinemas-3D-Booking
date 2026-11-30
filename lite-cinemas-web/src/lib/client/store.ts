'use client';
import { create } from 'zustand';
import type { Booking, HallLayout, SeatStatus, TicketKind } from '../types';
import { MOVIES, TIMES, makeShowId, upcomingDates, MAX_SEATS } from '../catalog';

export type Step = 'show' | 'seats' | 'details' | 'ticket';
export type CameraView = { kind: 'overview' } | { kind: 'entrance' } | { kind: 'seat'; seatId: string };

interface BookingState {
  hall: HallLayout | null;
  movieId: string; date: string; time: string;
  step: Step;
  selection: Record<string, TicketKind>;
  status: SeatStatus;
  holdExpiresAt: number | null;
  lastBooking: Booking | null;
  view: CameraView; viewNonce: number;
  trailerUrl: string | null;
  notice: string | null;
  setHall: (h: HallLayout) => void;
  pickShow: (p: Partial<Pick<BookingState, 'movieId' | 'date' | 'time'>>) => void;
  setStep: (s: Step) => void;
  toggleSeat: (seatId: string) => void;
  setKind: (seatId: string, kind: TicketKind) => void;
  clearSelection: () => void;
  setStatus: (s: SeatStatus) => void;
  setHold: (t: number | null) => void;
  setLastBooking: (b: Booking | null) => void;
  look: (v: CameraView) => void;
  setTrailer: (url: string | null) => void;
  setNotice: (n: string | null) => void;
}
export const showIdOf = (s: Pick<BookingState, 'movieId' | 'date' | 'time'>) => makeShowId(s.movieId, s.date, s.time);

export const useBooking = create<BookingState>((set, get) => ({
  hall: null,
  movieId: MOVIES[0].id, date: upcomingDates()[0], time: TIMES[2],
  step: 'show', selection: {}, status: { booked: [], held: [], heldByYou: [] },
  holdExpiresAt: null, lastBooking: null,
  view: { kind: 'overview' }, viewNonce: 0, trailerUrl: null, notice: null,
  setHall: hall => set({ hall }),
  pickShow: p => set({ ...p, selection: {} }),
  setStep: step => set({ step }),
  toggleSeat: seatId => {
    const { hall, selection, status } = get();
    const seat = hall?.seats.find(s => s.id === seatId); if (!seat) return;
    const ids = seat.pairId ? seat.pairId.split('-') : [seat.id];
    const next = { ...selection };
    if (next[seatId]) { ids.forEach(i => delete next[i]); set({ selection: next, notice: null }); return; }
    const unavailable = new Set([...status.booked, ...status.held]);
    if (ids.some(i => unavailable.has(i))) { set({ notice: 'Part of that couple box is already taken.' }); return; }
    if (Object.keys(next).length + ids.length > MAX_SEATS) { set({ notice: `You can book up to ${MAX_SEATS} seats at a time.` }); return; }
    ids.forEach(i => { next[i] = seat.type === 'BOX' ? 'box' : 'full'; });
    set({ selection: next, notice: null, view: { kind: 'seat', seatId }, viewNonce: get().viewNonce + 1 });
  },
  setKind: (seatId, kind) => set({ selection: { ...get().selection, [seatId]: kind } }),
  clearSelection: () => set({ selection: {} }),
  setStatus: status => set({ status }),
  setHold: holdExpiresAt => set({ holdExpiresAt }),
  setLastBooking: lastBooking => set({ lastBooking }),
  look: view => set({ view, viewNonce: get().viewNonce + 1 }),
  setTrailer: trailerUrl => set({ trailerUrl }),
  setNotice: notice => set({ notice }),
}));
