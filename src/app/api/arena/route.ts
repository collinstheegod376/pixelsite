import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getArenaData, getOrCreatePlayer } from '@/lib/store';
import type { BoardPeriod } from '@/lib/types';

export async function GET(req: NextRequest) {
  const rawPeriod = req.nextUrl.searchParams.get('period') || 'week';
  const period: BoardPeriod = ['day', 'week', 'month', 'all'].includes(rawPeriod)
    ? (rawPeriod as BoardPeriod)
    : 'week';

  const cookieStore = await cookies();
  const { player, cookieKey, isNew } = getOrCreatePlayer(cookieStore.get('ps_player')?.value);
  const data = getArenaData(period, player.id);

  const res = NextResponse.json(data);
  if (isNew) {
    res.cookies.set('ps_player', cookieKey, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365
    });
  }
  return res;
}
