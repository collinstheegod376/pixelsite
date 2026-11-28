import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreatePlayer, submitGameScore } from '@/lib/store';

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const { player, cookieKey, isNew } = getOrCreatePlayer(cookieStore.get('ps_player')?.value);
  const body = (await req.json().catch(() => ({}))) as { runId?: string; score?: number };

  const result = submitGameScore({
    runId: String(body.runId || ''),
    playerId: player.id,
    score: Number(body.score || 0)
  });

  if (!result.ok || !result.scoreRecord) {
    return NextResponse.json({ error: result.error || 'Unable to save score.' }, { status: 400 });
  }

  const res = NextResponse.json({
    scoreId: result.scoreRecord.id,
    score: result.scoreRecord.score,
    playerName: result.scoreRecord.playerName,
    ranks: result.ranks
  });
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
