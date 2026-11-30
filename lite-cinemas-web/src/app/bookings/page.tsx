import type { Metadata } from 'next';
import MyBookings from '@/components/booking/MyBookings';

export const metadata: Metadata = { title: 'My bookings' };
export default function BookingsPage() {
  return <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10"><MyBookings /></main>;
}
