import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreatePlayer, startGameRun } from '@/lib/store';

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const { player, cookieKey, isNew } = getOrCreatePlayer(cookieStore.get('ps_player')?.value);
  const body = (await req.json().catch(() => ({}))) as { coinMint?: string; vsScoreId?: string };

  const run = startGameRun({
    coinMint: String(body.coinMint || 'showcase'),
    playerId: player.id,
    vsScoreId: body.vsScoreId || null
  });
  if (!run) {
    return NextResponse.json({ error: 'Game not found.' }, { status: 404 });
  }

  const res = NextResponse.json({ runId: run.id, playerName: player.name });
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
