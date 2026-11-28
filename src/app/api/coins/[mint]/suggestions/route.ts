import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { moderateSubmissionText } from '@/lib/security-scanner';
import { verifySignedWalletToken } from '@/lib/solana-server';
import { addSuggestion } from '@/lib/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ mint: string }> }
) {
  const { mint } = await context.params;
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get('ps_wallet')?.value);
  if (!wallet) {
    return NextResponse.json({ error: 'Connect a Solana wallet to leave a suggestion.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { text?: string };
  const text = String(body.text || '').trim();
  if (text.length < 4 || text.length > 240) {
    return NextResponse.json({ error: 'Suggestions must be 4 to 240 characters.' }, { status: 400 });
  }

  const moderationErr = moderateSubmissionText(text, { disallowLinksAndAddresses: true });
  if (moderationErr) {
    return NextResponse.json({ error: moderationErr }, { status: 400 });
  }

  const created = addSuggestion({ coinMint: mint, wallet, text });
  if (!created) {
    return NextResponse.json({ error: 'Coin not found.' }, { status: 404 });
  }
  return NextResponse.json({ suggestion: { ...created, backed: true, mine: true } });
}
