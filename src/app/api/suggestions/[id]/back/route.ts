import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { verifySignedWalletToken } from '@/lib/solana-server';
import { toggleSuggestionBack } from '@/lib/store';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get('ps_wallet')?.value);
  if (!wallet) {
    return NextResponse.json({ error: 'Connect a Solana wallet to back suggestions.' }, { status: 401 });
  }

  const res = toggleSuggestionBack(id, wallet);
  if (!res) {
    return NextResponse.json({ error: 'Suggestion not found or already built.' }, { status: 400 });
  }
  return NextResponse.json(res);
}
