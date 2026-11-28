import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import React from 'react';
import { CoinHubClient } from '@/components/CoinHubClient';
import { verifySignedWalletToken } from '@/lib/solana-server';
import { getCoinHubDetail, getScoreCardDetail } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function CoinPage({
  params,
  searchParams
}: {
  params: Promise<{ mint: string }>;
  searchParams: Promise<{ vs?: string }>;
}) {
  const { mint } = await params;
  const { vs } = await searchParams;
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get('ps_wallet')?.value);

  const detail = getCoinHubDetail(mint, wallet);
  if (!detail) notFound();

  const vsDetail = vs ? getScoreCardDetail(vs) : null;

  return (
    <CoinHubClient
      initialDetail={detail}
      vsChallenge={
        vsDetail
          ? {
              scoreId: vsDetail.score.id,
              playerName: vsDetail.score.playerName,
              score: vsDetail.score.score
            }
          : null
      }
    />
  );
}
