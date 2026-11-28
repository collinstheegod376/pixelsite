import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react';
import { ArcadeCabinet } from '@/components/ArcadeCabinet';
import { getCoinHubDetail } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function FullScreenPlayPage({
  params,
  searchParams
}: {
  params: Promise<{ mint: string }>;
  searchParams: Promise<{ v?: string }>;
}) {
  const { mint } = await params;
  const { v } = await searchParams;
  const detail = getCoinHubDetail(mint);
  if (!detail) notFound();

  const { card } = detail;
  const versionNum = v ? Number(v) : null;
  const versionedGameUrl = versionNum ? `${card.gameUrl}${card.gameUrl.includes('?') ? '&' : '?'}v=${versionNum}` : card.gameUrl;

  return (
    <div className="playpage on-dark">
      <header className="playpage__bar">
        <Link href={`/coin/${card.slug}`} className="playpage__back">
          <span>←</span>
          <img className="avatar avatar--small" src={card.imageUrl} alt={card.name} />
          <span>
            {card.name} <span className="ticker">${card.ticker}</span>
          </span>
        </Link>
        {versionNum && versionNum !== card.version ? (
          <span className="small playpage__old">
            Playing older v{versionNum} · <Link href={`/play/${card.slug}`}>Latest (v{card.version})</Link>
          </span>
        ) : (
          <span className="small playpage__hint">The full game. Its page has its updates, its vote and its coin.</span>
        )}
      </header>

      <ArcadeCabinet
        coinMint={card.mint}
        slug={card.slug}
        name={card.name}
        ticker={card.ticker}
        imageUrl={card.imageUrl}
        posterUrl={card.posterUrl}
        gameUrl={versionedGameUrl}
        todayChamp={card.champion}
        fullScreen
        autoStart
      />
    </div>
  );
}
