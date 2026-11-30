import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Sparks } from '@/components/layout/Sparks';

export const metadata: Metadata = {
  title: { default: 'Lite Cinemas · Book with 3D seat view', template: '%s · Lite Cinemas' },
  description: 'Book Lite Cinemas tickets and preview the view from your exact seat in a 3D model of Hall 1.',
};
export const viewport: Viewport = { themeColor: '#0c0c11' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Navbar />
        <Sparks>{children}</Sparks>
      </body>
    </html>
  );
}
