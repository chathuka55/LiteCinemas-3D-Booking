import type { Movie } from '@/lib/types';
// Original SVG poster art (placeholder until real posters come from the CMS/database).
export function Poster({ movie, className }: { movie: Movie; className?: string }) {
  const [a, b, c] = movie.palette, id = `g-${movie.id}`;
  const words = movie.title.toUpperCase().split(' ');
  const half = Math.ceil(words.length / 2);
  return (
    <svg viewBox="0 0 96 144" className={className} role="img" aria-label={`${movie.title} poster`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient></defs>
      <rect width="96" height="144" fill={`url(#${id})`} />
      <circle cx="66" cy="46" r="13" fill="#fff" opacity=".55" />
      <path d="M0 98 Q30 80 56 94 T96 88 V144 H0Z" fill={b} opacity=".85" />
      <path d="M0 114 Q40 98 70 112 T96 108 V144 H0Z" fill={c} opacity=".9" />
      <rect x="46" y="86" width="2.2" height="8" fill="#140a05" />
      <text x="48" y="20" textAnchor="middle" fontFamily="Oswald, Impact, sans-serif" fontSize="10.5" fill="#1a0c06" letterSpacing=".6">{words.slice(0, half).join(' ')}</text>
      <text x="48" y="32" textAnchor="middle" fontFamily="Oswald, Impact, sans-serif" fontSize="10.5" fill="#1a0c06" letterSpacing=".6">{words.slice(half).join(' ')}</text>
    </svg>
  );
}
