'use client';
import { useMemo } from 'react';
import { useBooking } from '@/lib/client/store';
import type { SeatDef } from '@/lib/types';
import { cn } from '@/components/ui/cn';

/** 2D seat map, same layout as the real booking page (screen at the bottom). */
export function SeatMap() {
  const hall = useBooking(s => s.hall), selection = useBooking(s => s.selection), status = useBooking(s => s.status), toggle = useBooking(s => s.toggleSeat), look = useBooking(s => s.look);
  const rows = useMemo(() => {
    if (!hall) return [];
    const byRow: Record<string, SeatDef[]> = {};
    hall.seats.forEach(s => (byRow[s.row] ??= []).push(s));
    return hall.rowOrderBackToFront.map(r => ({ row: r, seats: byRow[r].slice().sort((a, b) => a.number - b.number) }));
  }, [hall]);
  if (!hall) return <div className="py-10 text-center text-sm text-white/50">Loading seat map…</div>;
  const booked = new Set(status.booked), held = new Set(status.held), mine = new Set(status.heldByYou);

  const seatBtn = (s: SeatDef) => {
    const taken = (booked.has(s.id) || held.has(s.id)) && !mine.has(s.id), sel = !!selection[s.id];
    return (
      <button key={s.id} type="button" data-seat={s.id} title={s.id} aria-label={`Seat ${s.id}${taken ? ', taken' : sel ? ', selected' : ''}`} aria-pressed={sel}
        disabled={taken}
        onClick={() => toggle(s.id)}
        onDoubleClick={() => look({ kind: 'seat', seatId: s.id })}
        className={cn('h-3.5 w-3.5 flex-none rounded-[4px] border transition',
          taken ? 'cursor-not-allowed border-white/10 bg-white/15 opacity-50' : sel ? 'border-[var(--ok)] bg-[var(--ok)]' : 'border-white/25 bg-white/[.05] hover:scale-125 hover:border-white')} />
    );
  };
  return (
    <div className="select-none">
      {rows.map(({ row, seats }, ri) => {
        const type = seats[0].type, header = ri === 0 || rows[ri - 1].seats[0].type !== type;
        const left = seats.filter(s => s.mapSide === 'left'), right = seats.filter(s => s.mapSide === 'right');
        const pairs = (list: SeatDef[]) => { const out: SeatDef[][] = []; for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2)); return out; };
        return (
          <div key={row}>
            {header && <div className="mb-1.5 mt-3 text-[11px] text-white/50">{type === 'BOX' ? 'Couple boxes · LKR 900 a seat' : 'ODC · LKR 800 full · LKR 400 half'}</div>}
            <div className="my-1 flex items-center gap-1">
              <span className="w-3.5 flex-none text-center text-[10px] text-white/40">{row}</span>
              {type === 'BOX' ? (
                <>
                  <div className="flex flex-1 justify-end gap-0.5">{pairs(left).map((p, i) => <div key={i} className="flex gap-0.5 rounded-md border border-white/15 p-0.5">{p.map(seatBtn)}</div>)}</div>
                  <span className="w-3.5 flex-none" />
                  <div className="flex flex-1 gap-0.5">{pairs(right).map((p, i) => <div key={i} className="flex gap-0.5 rounded-md border border-white/15 p-0.5">{p.map(seatBtn)}</div>)}</div>
                </>
              ) : (
                <>
                  <div className="flex flex-1 justify-end gap-0.5">{left.map(seatBtn)}</div>
                  <span className="w-3.5 flex-none" />
                  <div className="flex flex-1 gap-0.5">{right.map(seatBtn)}</div>
                </>
              )}
              <span className="w-3.5 flex-none text-center text-[10px] text-white/40">{row}</span>
            </div>
          </div>
        );
      })}
      <div className="mx-auto mt-4 h-3.5 w-3/4 rounded-[50%_50%_0_0/100%_100%_0_0] border-t-[3px] border-[var(--glow)] shadow-[0_-8px_18px_-8px_#7d9cff]" />
      <div className="text-center text-[10px] tracking-[.2em] text-white/45">SCREEN</div>
      <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs text-white/55">
        <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm border border-white/25 bg-white/5 align-[-1px]" />Free</span>
        <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-white/15 align-[-1px]" />Taken</span>
        <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-[var(--ok)] align-[-1px]" />Selected</span>
      </div>
    </div>
  );
}
