import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getDeviceSyncKeyForPlayer, getOrCreatePlayer } from '@/lib/store';

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const existing = cookieStore.get('ps_player')?.value || null;
  const { player, cookieKey } = getOrCreatePlayer(existing);
  const key = getDeviceSyncKeyForPlayer(player.id) || cookieKey;
  const origin = req.nextUrl.origin;

  const res = NextResponse.json({
    key,
    syncUrl: `${origin}/leaderboards?sync=${encodeURIComponent(key)}`
  });
  res.cookies.set('ps_player', cookieKey, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365
  });
  return res;
}
