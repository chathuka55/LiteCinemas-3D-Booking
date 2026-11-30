import { MOVIES, TIMES, makeShowId, upcomingDates } from '@/lib/catalog';

// GET /api/shows?movieId=sands-of-tomorrow  ->  shows for the next 7 days
export async function GET(req: Request) {
  const movieId = new URL(req.url).searchParams.get('movieId');
  const movies = movieId ? MOVIES.filter(m => m.id === movieId) : MOVIES;
  const dates = upcomingDates();
  const shows = movies.flatMap(m => dates.flatMap(date => TIMES.map(time => ({ id: makeShowId(m.id, date, time), movieId: m.id, hallId: 'hall-1', date, time, format: m.format }))));
  return Response.json({ shows });
}
