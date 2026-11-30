// Shared types (client + server). Keep these in sync with docs/04-backend-plan.md.
export type SeatType = 'BOX' | 'ODC';
export type TicketKind = 'box' | 'full' | 'half';

/** One seat from public/models/seats.json (exported by Blender, three.js coordinates). */
export interface SeatDef {
  id: string; row: string; number: number; type: SeatType;
  position: [number, number, number]; eye: [number, number, number]; lookAt: [number, number, number];
  mapSide: 'left' | 'right'; pairId?: string;
}
export interface HallLayout {
  hall: string;
  screen: { center: [number, number, number]; width: number; height: number; meshName: string };
  projectorLens?: [number, number, number];
  entrance?: { door: [number, number, number]; steps: number };
  categories: Record<SeatType, { label: string; price: number; halfPrice?: number; currency: string }>;
  rowOrderBackToFront: string[];
  seats: SeatDef[];
  seatEnds: [number, number, number][];
}

export interface Movie { id: string; title: string; tagline: string; runtime: string; rating: string; genre: string; format: '2D' | '3D'; palette: [string, string, string] }
export interface Show { id: string; movieId: string; hallId: string; date: string; time: string; format: '2D' | '3D' }

export interface BookingSeat { id: string; kind: TicketKind; price: number }
export interface Customer { name: string; phone: string; email?: string }
export interface Booking {
  ref: string; showId: string; movieId: string; seats: BookingSeat[]; total: number;
  customer: Customer; payment: 'counter' | 'card-simulated'; deviceId: string; createdAt: string; status: 'confirmed' | 'cancelled';
}
export interface SeatStatus { booked: string[]; held: string[]; heldByYou: string[] }
