import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getOrCreatePlayer, resetOtherDevicesForPlayer } from '@/lib/store';

export async function POST() {
  const cookieStore = await cookies();
  const existing = cookieStore.get('ps_player')?.value || null;
  const { player } = getOrCreatePlayer(existing);
  const rotated = resetOtherDevicesForPlayer(player.id);
  if (!rotated) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  const res = NextResponse.json({
    player: {
      name: rotated.player.name,
      generated: rotated.player.generated,
      joinedAt: rotated.player.joinedAt,
      streak: rotated.player.streak,
      crews: rotated.player.crews
    }
  });
  res.cookies.set('ps_player', rotated.cookieKey, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365
  });
  return res;
}
