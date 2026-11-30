'use client';
import { useBooking } from '@/lib/client/store';
import { formatLKR, priceOf } from '@/lib/catalog';
import type { TicketKind } from '@/lib/types';

export const totalOf = (sel: Record<string, TicketKind>) => Object.values(sel).reduce((t, k) => t + priceOf(k), 0);

export function SelectionSummary() {
  const { selection, setKind, hall, look, notice } = useBooking();
  const ids = Object.keys(selection);
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
      {!ids.length && <p className="text-sm text-white/55">Tap seats on the map. Each tap flies the camera to that seat so you can check the view first.</p>}
      {ids.map(id => {
        const seat = hall?.seats.find(s => s.id === id);
        return (
          <div key={id} className="flex items-center justify-between gap-3 border-t border-white/10 py-2 first:border-t-0">
            <button type="button" onClick={() => look({ kind: 'seat', seatId: id })} className="rounded-lg border border-white/10 px-2.5 py-1 text-left text-sm hover:border-white/30">
              <b>{id}</b> <span className="text-xs text-white/50">{seat?.type === 'BOX' ? 'Couple box' : 'ODC'} · view</span>
            </button>
            {seat?.type === 'BOX' ? <span className="tabular-nums">{formatLKR(priceOf('box'))}</span> : (
              <select aria-label={`Ticket for ${id}`} value={selection[id]} onChange={e => setKind(id, e.target.value as TicketKind)}
                className="rounded-lg border border-white/15 bg-[#101017] px-2 py-1.5 text-sm">
                <option value="full">Full {formatLKR(priceOf('full'))}</option>
                <option value="half">Half {formatLKR(priceOf('half'))}</option>
              </select>
            )}
          </div>
        );
      })}
      {!!ids.length && <div className="mt-3 flex justify-between font-display text-xl"><span>Total</span><span className="tabular-nums">{formatLKR(totalOf(selection))}</span></div>}
      {notice && <div role="status" className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-200">{notice}</div>}
    </div>
  );
}
