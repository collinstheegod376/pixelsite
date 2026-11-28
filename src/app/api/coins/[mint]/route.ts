import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { verifySignedWalletToken } from '@/lib/solana-server';
import { getCoinHubDetail } from '@/lib/store';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ mint: string }> }
) {
  const { mint } = await context.params;
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get('ps_wallet')?.value);
  const detail = getCoinHubDetail(mint, wallet);
  if (!detail) {
    return NextResponse.json({ error: 'Coin not found.' }, { status: 404 });
  }
  return NextResponse.json(detail);
}
