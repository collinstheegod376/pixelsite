import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react';
import { PixelText } from '@/components/PixelText';
import { ProfileActionsClient } from '@/components/ProfileActionsClient';
import { formatTimeAgo } from '@/lib/format';
import { getOrCreatePlayer, getPlayerProfile } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function PlayerProfilePage({
  params
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const cookieStore = await cookies();
  const viewerCookie = cookieStore.get('ps_player')?.value || null;
  const viewer = viewerCookie ? getOrCreatePlayer(viewerCookie).player : null;

  const profile = getPlayerProfile(decodeURIComponent(handle), viewer?.id || null);
  if (!profile) notFound();

  return (
    <div className="page">
      <div className="wrap player">
        <div className="player__head">
          <div className="player__plate">
            <PixelText text={profile.player.name} />
          </div>
          <p className="small soft">
            On the boards since {formatTimeAgo(profile.player.joinedAt)}. {profile.player.scoresCount}{' '}
            {profile.player.scoresCount === 1 ? 'score' : 'scores'} saved.
          </p>
          {profile.player.isMine ? <ProfileActionsClient /> : null}
        </div>

        {profile.badges.length > 0 ? (
          <ul className="badges">
            {profile.badges.map((b) => (
              <li key={b.id} className="badge">
                <PixelText text={b.label} className="badge__label" />
                <span className="small">{b.description}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <section className="card">
          <h2>Best in each game</h2>
          {profile.bests.length === 0 ? (
            <p className="small soft">No runs saved yet. Jump into any game in the arcade!</p>
          ) : (
            <div className="table-wrap">
              <table className="bests">
                <thead>
                  <tr>
                    <th>Game</th>
                    <th>Best</th>
                    <th>Today</th>
                    <th>Week</th>
                    <th>Month</th>
                    <th>All time</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.bests.map((b) => (
                    <tr key={b.coinMint}>
                      <th>
                        <Link href={`/coin/${b.coinSlug}`} className="bests__game">
                          <img className="thumb" src={b.posterUrl} alt="" />
                          <span>{b.gameName}</span>
                        </Link>
                      </th>
                      <td className="num">
                        <Link href={`/s/${b.scoreId}`}>{b.bestScore.toLocaleString()}</Link>
                      </td>
                      {(['day', 'week', 'month', 'all'] as const).map((p) => (
                        <td key={p} className={`num ${b.ranks[p] === 1 ? 'bests__first' : ''}`}>
                          {b.ranks[p] ? `#${b.ranks[p]}` : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="player__cols">
          <section className="card">
            <h2>Latest runs</h2>
            {profile.recentRuns.length === 0 ? (
              <p className="small soft">No runs yet.</p>
            ) : (
              <ul className="recent small">
                {profile.recentRuns.map((r) => (
                  <li key={r.scoreId}>
                    <Link href={`/s/${r.scoreId}`} className="num">{r.score.toLocaleString()}</Link> in{' '}
                    <Link href={`/coin/${r.coinSlug}`}>{r.gameName}</Link>{' '}
                    <span className="soft">{formatTimeAgo(r.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>Crews</h2>
            {profile.crews.length === 0 ? (
              <p className="small soft">
                Not in a crew. <Link href="/leaderboards">Start one</Link>
              </p>
            ) : (
              <ul className="recent small">
                {profile.crews.map((c) => (
                  <li key={c.id}>
                    <b>{c.name}</b> · code <code className="mono">{c.code}</code>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <p className="small soft">
          For fun only. Scores come from players&apos; browsers, can be faked, and are never tied to a reward. Nothing here pays a prize.
        </p>
      </div>
    </div>
  );
}
