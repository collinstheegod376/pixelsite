import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import {
  createSignedWalletToken,
  verifySignedWalletToken,
  verifySolanaWalletSignature
} from '@/lib/solana-server';

const WALLET_COOKIE = 'ps_wallet';

export async function GET() {
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get(WALLET_COOKIE)?.value);
  return NextResponse.json({ wallet });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    wallet?: string;
    message?: string;
    signature?: string;
  };
  const wallet = String(body.wallet || '').trim();
  const message = String(body.message || '');
  const signature = String(body.signature || '');

  if (!wallet || !message.includes('PixelSite') || !signature) {
    return NextResponse.json({ error: 'Missing Solana signature payload.' }, { status: 400 });
  }

  const valid = verifySolanaWalletSignature({
    wallet,
    message,
    signatureBase58: signature
  });
  if (!valid) {
    return NextResponse.json({ error: 'Invalid Solana wallet signature.' }, { status: 401 });
  }

  const token = createSignedWalletToken(wallet);
  const res = NextResponse.json({ wallet });
  res.cookies.set(WALLET_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 14
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ wallet: null });
  res.cookies.delete(WALLET_COOKIE);
  return res;
}
