import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react';
import { ShareChallengeButton } from '@/components/ShareChallengeClient';
import { formatTimeAgo } from '@/lib/format';
import { getScoreCardDetail } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function SharedScorePage({
  params
}: {
  params: Promise<{ scoreId: string }>;
}) {
  const { scoreId } = await params;
  const detail = getScoreCardDetail(scoreId);
  if (!detail) notFound();

  const { score, coin, ranks, challengers } = detail;

  return (
    <div className="page">
      <div className="wrap sharepage">
        <div className="sharepage__card">
          <img
            src={`/card/${score.id}.png`}
            alt={`${score.playerName} scored ${score.score} points in ${coin.name}`}
          />
        </div>

        <div className="sharepage__body">
          <h1 className="display sharepage__title">
            {score.playerName} scored {score.score.toLocaleString()} points in {coin.name}
          </h1>
          <p className="lede">
            Can you beat it? The game is free and runs in your browser, on a phone too. No download, no sign-up, no wallet.
          </p>

          <ul className="chips">
            <li className={`chip ${ranks.day === 1 ? 'chip--red' : ''}`}>#{ranks.day} TODAY</li>
            <li className={`chip ${ranks.week === 1 ? 'chip--red' : ''}`}>#{ranks.week} THIS WEEK</li>
            <li className="chip">#{ranks.month} THIS MONTH</li>
            <li className="chip">#{ranks.all} ALL TIME</li>
          </ul>

          <div className="sharepage__actions">
            <Link href={`/coin/${coin.slug}?vs=${score.id}`} className="btn btn--primary btn--big">
              Beat {score.score.toLocaleString()}
            </Link>
            <ShareChallengeButton
              scoreId={score.id}
              score={score.score}
              gameName={coin.name}
              ticker={coin.ticker}
            />
          </div>

          <p className="small soft">
            Set {formatTimeAgo(score.createdAt)} by{' '}
            <Link href={`/p/${score.playerName}`}>{score.playerName}</Link>.
          </p>

          <section className="takers">
            <h2>Challengers</h2>
            {challengers.length === 0 ? (
              <p className="small soft">Nobody has taken it on yet</p>
            ) : (
              <ul className="takers__list small">
                {challengers.map((c, i) => (
                  <li key={i} className={c.won ? 'is-won' : ''}>
                    <Link href={`/p/${c.playerName}`}>{c.playerName}</Link>
                    <span className="num">{c.score.toLocaleString()}</span>
                    <span className={`tag ${c.won ? 'tag--teal' : 'tag--plain'}`}>{c.won ? 'BEAT IT' : 'TRIED'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="small soft">
            For fun only. Scores come from players&apos; browsers, can be faked, and are never tied to a reward. Nothing here pays a prize.
          </p>
        </div>
      </div>
    </div>
  );
}
