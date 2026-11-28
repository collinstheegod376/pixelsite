import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { createCrew, getOrCreatePlayer, joinCrewByCode } from '@/lib/store';

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const { player, cookieKey, isNew } = getOrCreatePlayer(cookieStore.get('ps_player')?.value);
  const body = (await req.json().catch(() => ({}))) as { action?: 'create' | 'join'; name?: string; code?: string };

  const result =
    body.action === 'join'
      ? joinCrewByCode(player.id, String(body.code || ''))
      : createCrew(player.id, String(body.name || ''));

  if (!result.ok || !result.crew) {
    return NextResponse.json({ error: result.error || 'Crew action failed.' }, { status: 400 });
  }

  const res = NextResponse.json({ crew: result.crew });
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
