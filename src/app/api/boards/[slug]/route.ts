import { NextRequest, NextResponse } from 'next/server';
import { getBoardForCoin, getCoinHubDetail } from '@/lib/store';
import type { BoardPeriod } from '@/lib/types';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const rawPeriod = req.nextUrl.searchParams.get('period') || 'day';
  const period: BoardPeriod = ['day', 'week', 'month', 'all'].includes(rawPeriod)
    ? (rawPeriod as BoardPeriod)
    : 'day';
  const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('limit')) || 10));

  const detail = getCoinHubDetail(slug);
  if (!detail) {
    return NextResponse.json({ error: 'Board not found.' }, { status: 404 });
  }
  const rows = getBoardForCoin(detail.card.mint, period, limit);
  return NextResponse.json({ period, rows });
}
