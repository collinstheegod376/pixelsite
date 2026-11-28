import { NextRequest, NextResponse } from 'next/server';
import { creditCoinCreatorFeeUsdMicro } from '@/lib/store';

export async function POST(req: NextRequest) {
  const secret = process.env.HELIUS_WEBHOOK_SECRET;
  const authHeader = req.headers.get('authorization') || '';
  if (secret && secret !== 'replace-with-random-secret' && authHeader !== secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
  }

  const payload = (await req.json().catch(() => [])) as Array<{
    coinMint?: string;
    usdMicro?: number;
    solAmount?: number;
    solPriceUsd?: number;
  }>;

  const items = Array.isArray(payload) ? payload : [payload];
  let credited = 0;
  for (const item of items) {
    if (!item?.coinMint) continue;
    const usdMicro =
      typeof item.usdMicro === 'number'
        ? item.usdMicro
        : Math.round((Number(item.solAmount) || 0) * (Number(item.solPriceUsd) || 140) * 1_000_000);
    if (usdMicro > 0) {
      await creditCoinCreatorFeeUsdMicro(item.coinMint, usdMicro);
      credited++;
    }
  }

  return NextResponse.json({ ok: true, credited });
}
