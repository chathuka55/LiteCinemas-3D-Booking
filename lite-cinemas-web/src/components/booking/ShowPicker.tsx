'use client';
import { MOVIES, TIMES, upcomingDates } from '@/lib/catalog';
import { useBooking } from '@/lib/client/store';
import { Chip } from '@/components/ui/Chip';
import { ShimmerButton } from '@/components/ui/ShimmerButton';
import { Poster } from '@/components/home/Poster';
import SpotlightCard from '@/components/reactbits/SpotlightCard';

const dayLabel = (d: string, i: number) => {
  const dt = new Date(d + 'T00:00:00');
  return { main: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dt.toLocaleDateString('en-GB', { weekday: 'short' }), sub: dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
};

export function ShowPicker({ onNext }: { onNext: () => void }) {
  const { movieId, date, time, pickShow } = useBooking();
  const movie = MOVIES.find(m => m.id === movieId)!;
  const dates = upcomingDates();
  return (
    <div className="space-y-5">
      <div className="grid gap-3">
        {MOVIES.map(m => (
          <button key={m.id} type="button" onClick={() => pickShow({ movieId: m.id })} className="text-left" aria-pressed={m.id === movieId}>
            <SpotlightCard className={`!rounded-2xl !p-3 transition ${m.id === movieId ? 'ring-2 ring-[var(--red)]' : 'opacity-80 hover:opacity-100'}`} spotlightColor="rgba(255, 90, 100, 0.25)">
              <div className="grid grid-cols-[64px_1fr] items-center gap-3">
                <Poster movie={m} className="aspect-[2/3] w-16 rounded-lg" />
                <div>
                  <div className="font-display text-xl leading-tight">{m.title}</div>
                  <div className="text-xs text-white/55">{m.format} · {m.runtime} · {m.rating} · {m.genre}</div>
                  <div className="mt-1 text-xs italic text-white/45">{m.tagline}</div>
                </div>
              </div>
            </SpotlightCard>
          </button>
        ))}
      </div>
      <div>
        <h3 className="mb-2 text-xs font-semibold text-white/50">Day</h3>
        <div className="flex flex-wrap gap-2">
          {dates.map((d, i) => { const l = dayLabel(d, i); return <Chip key={d} active={d === date} sub={l.sub} onClick={() => pickShow({ date: d })}>{l.main}</Chip>; })}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-xs font-semibold text-white/50">Time · Hall 1</h3>
        <div className="flex flex-wrap gap-2">
          {TIMES.map(t => <Chip key={t} tone="red" active={t === time} sub={movie.format} onClick={() => pickShow({ time: t })}>{t}</Chip>)}
        </div>
      </div>
      <ShimmerButton className="w-full" onClick={onNext}>Choose seats</ShimmerButton>
    </div>
  );
}
