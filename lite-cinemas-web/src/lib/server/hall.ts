import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { HallLayout } from '../types';

let cache: HallLayout | null = null;
/** The hall layout exported from Blender (public/models/seats.json). */
export async function getHall(): Promise<HallLayout> {
  if (!cache) cache = JSON.parse(await readFile(path.join(process.cwd(), 'public', 'models', 'seats.json'), 'utf8')) as HallLayout;
  return cache;
}
