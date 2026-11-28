import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreatePlayer, renamePlayer } from '@/lib/store';

const PLAYER_COOKIE = 'ps_player';

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const syncKey = req.nextUrl.searchParams.get('sync');
  const existing = syncKey || cookieStore.get(PLAYER_COOKIE)?.value || null;

  const { player, cookieKey, isNew } = getOrCreatePlayer(existing);
  const res = NextResponse.json({
    player: {
      name: player.name,
      generated: player.generated,
      joinedAt: player.joinedAt,
      streak: player.streak,
      crews: player.crews
    }
  });

  if (isNew || syncKey) {
    res.cookies.set(PLAYER_COOKIE, cookieKey, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365
    });
  }
  return res;
}

export async function PATCH(req: NextRequest) {
  const cookieStore = await cookies();
  const existing = cookieStore.get(PLAYER_COOKIE)?.value || null;
  const { player, cookieKey } = getOrCreatePlayer(existing);

  const body = (await req.json().catch(() => ({}))) as { name?: string };
  const result = renamePlayer(player.id, String(body.name || ''));
  if (!result.ok || !result.player) {
    return NextResponse.json({ error: result.error || 'Invalid name.' }, { status: 400 });
  }

  const res = NextResponse.json({
    player: {
      name: result.player.name,
      generated: result.player.generated,
      joinedAt: result.player.joinedAt,
      streak: result.player.streak,
      crews: result.player.crews
    }
  });
  res.cookies.set(PLAYER_COOKIE, cookieKey, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365
  });
  return res;
}
