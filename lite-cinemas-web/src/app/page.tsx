import { Hero } from '@/components/home/Hero';
import { NowShowing } from '@/components/home/NowShowing';
import { HowItWorks } from '@/components/home/HowItWorks';
import { HallTeaser } from '@/components/home/HallTeaser';
import { Footer } from '@/components/layout/Footer';

export default function Home() {
  return (
    <main className="flex-1">
      <Hero />
      <NowShowing />
      <HowItWorks />
      <HallTeaser />
      <Footer />
    </main>
  );
}
