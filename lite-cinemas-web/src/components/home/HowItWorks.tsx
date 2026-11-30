'use client';
import FadeContent from '@/components/reactbits/FadeContent';
import CountUp from '@/components/reactbits/CountUp';

const STEPS = [
  ['Pick a show', 'Choose the film, the day and the time.'],
  ['Preview your seat', 'Tap a seat and the camera flies to it. Drag to look around the hall.'],
  ['Book in seconds', 'Your seats are held for 5 minutes while you add your details.'],
];
export function HowItWorks() {
  return (
    <section className="border-y border-white/10 bg-white/[.02]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 className="font-display text-4xl">Hall 1 in numbers</h2>
          <div className="mt-6 grid grid-cols-3 gap-4">
            {[[210, 'seats'], [14, 'couple boxes'], [11, 'rows']].map(([n, l]) => (
              <div key={l as string} className="rounded-2xl border border-white/10 p-4">
                <CountUp to={n as number} duration={1.6} className="font-display text-4xl" />
                <div className="text-xs text-white/55">{l}</div>
              </div>
            ))}
          </div>
        </div>
        <FadeContent blur duration={900} className="grid gap-3">
          {STEPS.map(([t, d], i) => (
            <div key={t} className="flex gap-4 rounded-2xl border border-white/10 bg-[var(--panel)] p-4">
              <span className="font-display text-3xl text-[var(--red2)]">{i + 1}</span>
              <div><div className="font-semibold">{t}</div><div className="text-sm text-white/60">{d}</div></div>
            </div>
          ))}
        </FadeContent>
      </div>
    </section>
  );
}
