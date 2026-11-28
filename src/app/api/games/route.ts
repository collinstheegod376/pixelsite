import { NextResponse } from 'next/server';
import { listAllGames } from '@/lib/store';

export async function GET() {
  const games = listAllGames();
  return NextResponse.json({ games, total: games.length });
}
