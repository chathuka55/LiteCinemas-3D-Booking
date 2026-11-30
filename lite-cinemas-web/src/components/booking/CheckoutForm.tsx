'use client';
import { useEffect, useState } from 'react';
import { useBooking, showIdOf } from '@/lib/client/store';
import { api } from '@/lib/client/api';
import { formatLKR, priceOf, MOVIES } from '@/lib/catalog';
import { ShimmerButton } from '@/components/ui/ShimmerButton';
import { totalOf } from './SelectionSummary';

const phoneOk = (v: string) => /^(?:0|\+?94)7\d{8}$/.test(v.replace(/[\s-]/g, ''));

export function CheckoutForm({ onBack, onDone, onExpired }: { onBack: () => void; onDone: () => void; onExpired: () => void }) {
  const st = useBooking();
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [email, setEmail] = useState('');
  const [pay, setPay] = useState<'counter' | 'card-simulated'>('counter');
  const [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(300);

  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.max(0, Math.round(((st.holdExpiresAt ?? Date.now()) - Date.now()) / 1000));
      setLeft(s); if (!s) { clearInterval(t); onExpired(); }
    }, 1000);
    return () => clearInterval(t);
  }, [st.holdExpiresAt, onExpired]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError('Please enter your name.');
    if (!phoneOk(phone)) return setError('Please enter a Sri Lankan mobile number, like 077 123 4567.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('That email address does not look right.');
    setError(null); setBusy(true);
    try {
      const { booking } = await api.book({ showId: showIdOf(st), seats: Object.entries(st.selection).map(([id, kind]) => ({ id, kind })), customer: { name, phone, email }, payment: pay });
      st.setLastBooking(booking); st.clearSelection(); st.setHold(null); onDone();
    } catch (err) {
      const e2 = err as Error & { status?: number; body?: { conflicts?: string[] } };
      setError(e2.status === 409 ? `Sorry, ${e2.body?.conflicts?.join(', ')} was just taken. Go back and pick another seat.` : e2.message || 'Booking failed. Please try again.');
    } finally { setBusy(false); }
  }
  const movie = MOVIES.find(m => m.id === st.movieId)!;
  const input = 'w-full rounded-xl border border-white/10 bg-[#101017] px-3 py-2.5 text-base outline-none focus:border-white/40';
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div className="flex items-baseline justify-between"><h2 className="font-display text-2xl">Your details</h2>
        <span className="font-display text-amber-300 tabular-nums" aria-live="polite">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></div>
      <p className="text-xs text-white/50">Your seats are held for you while the timer runs.</p>
      <label className="block text-sm text-white/60">Full name<input className={input} value={name} onChange={e => setName(e.target.value)} autoComplete="name" required /></label>
      <label className="block text-sm text-white/60">Mobile number<input className={input} value={phone} onChange={e => setPhone(e.target.value)} type="tel" autoComplete="tel" placeholder="07X XXX XXXX" required /></label>
      <label className="block text-sm text-white/60">Email (optional)<input className={input} value={email} onChange={e => setEmail(e.target.value)} type="email" autoComplete="email" /></label>
      <fieldset className="space-y-2"><legend className="mb-1 text-xs font-semibold text-white/50">Payment</legend>
        {([['counter', 'Pay at the counter before the show'], ['card-simulated', 'Card (simulated - no card details asked)']] as const).map(([v, l]) => (
          <label key={v} className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101017] px-3 py-2.5 text-sm"><input type="radio" name="pay" checked={pay === v} onChange={() => setPay(v)} />{l}</label>
        ))}
      </fieldset>
      <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4 text-sm">
        <div className="text-white/55">{movie.title} · {st.date} · {st.time}</div>
        {Object.entries(st.selection).map(([id, k]) => <div key={id} className="flex justify-between border-t border-white/10 py-1.5 first:border-t-0"><span>{id} <span className="text-white/50">{k === 'box' ? 'Couple box' : k === 'half' ? 'Half' : 'Full'}</span></span><span className="tabular-nums">{formatLKR(priceOf(k))}</span></div>)}
        <div className="mt-2 flex justify-between font-display text-xl"><span>Total</span><span>{formatLKR(totalOf(st.selection))}</span></div>
      </div>
      {error && <div role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</div>}
      <div className="flex gap-2"><ShimmerButton type="button" variant="ghost" className="flex-1" onClick={onBack}>Back</ShimmerButton><ShimmerButton type="submit" className="flex-1" disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</ShimmerButton></div>
    </form>
  );
}
