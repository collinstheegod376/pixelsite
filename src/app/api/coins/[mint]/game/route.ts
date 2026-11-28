import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { scanGameHtml } from '@/lib/security-scanner';
import { verifySignedWalletToken } from '@/lib/solana-server';
import { publishCreatorNewVersion } from '@/lib/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ mint: string }> }
) {
  const { mint } = await context.params;
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get('ps_wallet')?.value);
  if (!wallet) {
    return NextResponse.json({ error: 'Connect your creator wallet first.' }, { status: 401 });
  }

  const note = req.nextUrl.searchParams.get('note') || '';
  const htmlContent = await req.text();
  const scan = scanGameHtml(htmlContent);
  if (!scan.ok) {
    return NextResponse.json({ error: 'Your game file needs changes before publishing.', problems: scan.problems }, { status: 400 });
  }

  const out = publishCreatorNewVersion({
    mint,
    creatorWallet: wallet,
    htmlContent,
    note
  });
  if (!out.ok) {
    return NextResponse.json({ error: out.error }, { status: 403 });
  }
  return NextResponse.json({ ok: true, version: out.version });
}
