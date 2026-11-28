import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getSplTokenBalance, verifySignedWalletToken } from '@/lib/solana-server';
import { castPollVote, getCoinHubDetail } from '@/lib/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get('ps_wallet')?.value);
  if (!wallet) {
    return NextResponse.json({ error: 'Connect a Solana wallet to vote.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { option?: number; coinMint?: string };
  const optionIndex = Number(body.option);
  const coinMint = String(body.coinMint || '');
  const minTokens = Number(process.env.MIN_VOTE_TOKEN_BALANCE) || 1000;

  if (coinMint && coinMint !== 'showcase') {
    const detail = getCoinHubDetail(coinMint);
    if (detail) {
      const balance = await getSplTokenBalance(wallet, detail.card.mint);
      if (balance < minTokens) {
        return NextResponse.json(
          { error: `Voting requires holding at least ${minTokens.toLocaleString()} $${detail.card.ticker} in your wallet (found ${Math.floor(balance).toLocaleString()}).` },
          { status: 403 }
        );
      }
    }
  }

  const voted = castPollVote({ pollId: id, wallet, optionIndex });
  if (!voted.ok || !voted.poll) {
    return NextResponse.json({ error: voted.error || 'Could not cast vote.' }, { status: 400 });
  }
  return NextResponse.json({ poll: { ...voted.poll, myVote: optionIndex } });
}
