import { NextRequest, NextResponse } from 'next/server';
import { processExpiredPolls } from '@/lib/store';

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization') || '';
  if (secret && secret !== 'replace-with-cron-secret' && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const result = await processExpiredPolls();
  return NextResponse.json({ ok: true, ...result });
}
