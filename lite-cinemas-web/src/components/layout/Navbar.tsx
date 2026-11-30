'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/components/ui/cn';

const LINKS = [['/', 'Home'], ['/book', 'Book'], ['/bookings', 'My bookings']] as const;
export function Navbar() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#0c0c11]/80 backdrop-blur">
      <div className="mx-auto flex h-full max-w-[1600px] items-center gap-3 px-4 sm:gap-6">
        <Link href="/" className="whitespace-nowrap font-display text-xl tracking-wide sm:text-2xl"><span className="text-[var(--red2)]">LITE</span> CINEMAS</Link>
        <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/60 sm:inline">Demo</span>
        <nav className="ml-auto flex gap-1">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className={cn('whitespace-nowrap rounded-lg px-2 py-2 text-sm transition sm:px-3', path === href ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white')}>{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
