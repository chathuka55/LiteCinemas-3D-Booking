'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { useBooking } from '@/lib/client/store';
import { getScreenVideo } from '@/lib/client/screenVideo';

const TOOL = 'min-h-10 rounded-xl border border-white/15 bg-black/60 px-3 text-[13px] backdrop-blur transition hover:bg-white/10';
const HallScene = dynamic(() => import('./HallScene'), { ssr: false, loading: () => <Loader label="Starting 3D…" /> });

function Loader({ label }: { label: string }) {
  return <div className="absolute inset-0 grid place-items-center bg-[#05060a] text-sm text-white/60">{label}</div>;
}
function Progress() {
  const { active, progress } = useProgress();
  if (!active && progress >= 100) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/5">
      <div className="h-full bg-[var(--red)] transition-[width]" style={{ width: `${progress}%` }} />
    </div>
  );
}

/** 3D hall with HUD + tools. Fills its parent. */
export default function HallViewer({ compact = false }: { compact?: boolean }) {
  const view = useBooking(s => s.view), look = useBooking(s => s.look), setTrailer = useBooking(s => s.setTrailer), trailer = useBooking(s => s.trailerUrl);
  const fileRef = useRef<HTMLInputElement>(null);
  const [muted, setMuted] = useState(true);
  const label = view.kind === 'seat' ? `View from ${view.seatId}` : view.kind === 'entrance' ? 'Entrance · 5 steps up to the back row' : 'Hall overview';

  // auto-play /media/trailer.mp4 if the file exists
  useEffect(() => {
    fetch('/media/trailer.mp4', { method: 'HEAD' }).then(r => { if (r.ok && (r.headers.get('content-type') || '').startsWith('video')) setTrailer('/media/trailer.mp4'); }).catch(() => {});
  }, [setTrailer]);
  useEffect(() => {
    const v = getScreenVideo(); v.muted = muted;
    if (!muted) v.play().catch(() => {});
  }, [muted]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#05060a]"
      onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type.startsWith('video')) setTrailer(URL.createObjectURL(f)); }}>
      <HallScene />
      <Progress />
      <div className="pointer-events-none absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-black/60 px-3.5 py-1.5 text-[13px] backdrop-blur">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />{label}
      </div>
      {!compact && <div className="pointer-events-none absolute left-1/2 top-12 hidden -translate-x-1/2 rounded-md bg-black/50 px-2.5 py-1 text-xs text-white/70 md:block">Drag to look around · drop a trailer video here</div>}
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => look({ kind: 'entrance' })} className={TOOL}>Entrance</button>
        <button type="button" onClick={() => look({ kind: 'overview' })} className={TOOL}>Overview</button>
        <button type="button" onClick={() => fileRef.current?.click()} className={TOOL}>Load trailer</button>
        {trailer && <button type="button" onClick={() => setMuted(m => !m)} className="min-h-10 rounded-xl border border-white/15 bg-black/60 px-3 text-[13px] backdrop-blur">{muted ? 'Sound on' : 'Sound off'}</button>}
        <input ref={fileRef} type="file" accept="video/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) setTrailer(URL.createObjectURL(f)); }} />
      </div>
    </div>
  );
}
