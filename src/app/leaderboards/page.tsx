'use client';

import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';
import { PixelText } from '@/components/PixelText';
import { usePixelSite } from '@/components/WalletProvider';
import type { BoardPeriod, CoinSummary, CrewRecord } from '@/lib/types';

interface ArenaPayload {
  period: BoardPeriod;
  champions: Array<{ playerName: string; points: number; firsts: number; gamesCount: number }>;
  hallOfFame: Array<{
    coinMint: string;
    coinSlug: string;
    gameName: string;
    posterUrl: string;
    playerName: string;
    score: number;
    scoreId: string;
  }>;
  gameBoards: Array<{
    game: CoinSummary;
    rows: Array<{ rank: number; scoreId: string; playerName: string; score: number }>;
  }>;
  viewerCrews: CrewRecord[];
}

export default function LeaderboardsPage() {
  const { player, openNameModal } = usePixelSite();
  const [period, setPeriod] = useState<BoardPeriod>('week');
  const [data, setData] = useState<ArenaPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [crewName, setCrewName] = useState('');
  const [crewCode, setCrewCode] = useState('');
  const [crewMsg, setCrewMsg] = useState<string | null>(null);
  const [crewBusy, setCrewBusy] = useState(false);

  const loadArena = useCallback(async (p: BoardPeriod) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/arena?period=${p}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArena(period);
  }, [period, loadArena]);

  const handleCreateCrew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crewName.trim()) return;
    setCrewBusy(true);
    setCrewMsg(null);
    try {
      const res = await fetch('/api/crews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', name: crewName })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not create crew.');
      setCrewName('');
      setCrewMsg(`Crew "${json.crew.name}" created! Invite code: ${json.crew.code}`);
      await loadArena(period);
    } catch (err) {
      setCrewMsg(err instanceof Error ? err.message : 'Crew creation failed.');
    } finally {
      setCrewBusy(false);
    }
  };

  const handleJoinCrew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (crewCode.trim().length < 6) return;
    setCrewBusy(true);
    setCrewMsg(null);
    try {
      const res = await fetch('/api/crews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', code: crewCode })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not join crew.');
      setCrewCode('');
      setCrewMsg(`Joined crew "${json.crew.name}"!`);
      await loadArena(period);
    } catch (err) {
      setCrewMsg(err instanceof Error ? err.message : 'Join failed.');
    } finally {
      setCrewBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="wrap stack" style={{ '--gap': '1.5rem' } as React.CSSProperties}>
        <div className="arena__head">
          <div className="arena__eyebrow">
            <PixelText text="HIGH SCORES" />
          </div>
          <h1 className="display page__title">Leaderboards</h1>
          <p className="lede">
            Every game here keeps a board for today, this week, this month and all time. Finish a run and your score lands on it. Then send your card to a friend and make them beat it.
          </p>
        </div>

        {/* You + Crews Panel */}
        <section className="card you">
          <div className="you__who">
            <h2 className="h3">You</h2>
            <div className="you__name">
              <PixelText text={player?.name || 'LOADING...'} />
            </div>
            <p className="small">
              {player ? <Link href={`/p/${player.name}`}>Your page</Link> : null} ·{' '}
              <button type="button" className="link-btn" style={{ minHeight: 0, padding: 0 }} onClick={openNameModal}>
                Pick your own name
              </button>
            </p>
          </div>

          <div className="you__crews">
            <h2 className="h3">Crews</h2>
            <p className="small soft">A board of your own for you and your friends, across every game (up to 50 players).</p>
            {data?.viewerCrews && data.viewerCrews.length > 0 ? (
              <ul className="you__crewlist small">
                {data.viewerCrews.map((c) => (
                  <li key={c.id}>
                    <b>{c.name}</b> · invite code <code className="mono">{c.code}</code> ({c.members.length} member{c.members.length === 1 ? '' : 's'})
                  </li>
                ))}
              </ul>
            ) : null}
            <form className="you__form" onSubmit={handleCreateCrew}>
              <input
                aria-label="A new crew's name"
                className="input"
                placeholder="New crew name"
                value={crewName}
                onChange={(e) => setCrewName(e.target.value)}
              />
              <button type="submit" className="btn btn--small" disabled={!crewName.trim() || crewBusy}>
                Start a crew
              </button>
            </form>
            <form className="you__form" onSubmit={handleJoinCrew}>
              <input
                aria-label="A crew's code"
                className="input mono"
                placeholder="6-char invite code"
                maxLength={6}
                value={crewCode}
                onChange={(e) => setCrewCode(e.target.value.toUpperCase())}
              />
              <button type="submit" className="btn btn--small" disabled={crewCode.trim().length < 6 || crewBusy}>
                Join with a code
              </button>
            </form>
            {crewMsg ? <p className="small">{crewMsg}</p> : null}
          </div>
        </section>

        {/* Period Filter Bar */}
        <div className="arena__bar">
          <div className="ptabs" role="group" aria-label="Which boards">
            {(
              [
                ['day', 'Today'],
                ['week', 'This week'],
                ['month', 'This month'],
                ['all', 'All time']
              ] as const
            ).map(([p, label]) => (
              <button
                key={p}
                type="button"
                className="ptabs__tab"
                aria-pressed={period === p}
                onClick={() => setPeriod(p)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="small soft">Ten points for first place, down to one for tenth, added up over every game.</span>
        </div>

        {loading || !data ? (
          <div className="skeleton" />
        ) : (
          <>
            {/* Arcade Champions */}
            <section className="arena__champs">
              <h2 className="h2">Arcade champions</h2>
              {data.champions.length === 0 ? (
                <p className="board__empty small soft">No scores recorded in this period yet. Play any game to take #1!</p>
              ) : (
                <ol className="champs">
                  {data.champions.map((c, idx) => (
                    <li key={c.playerName} className={`champs__row ${idx === 0 ? 'champs__row--1' : ''}`}>
                      <span className="champs__rank num">#{idx + 1}</span>
                      <Link href={`/p/${c.playerName}`} className="champs__name">{c.playerName}</Link>
                      <span className="champs__points num">{c.points} pts</span>
                      <span className="champs__more small">
                        {c.firsts} first place, {c.gamesCount} {c.gamesCount === 1 ? 'game' : 'games'}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* Hall of Fame */}
            {data.hallOfFame.length > 0 ? (
              <section className="arena__fame">
                <h2 className="h2">Hall of fame</h2>
                <ul className="fame">
                  {data.hallOfFame.map((item) => (
                    <li key={item.coinMint}>
                      <Link href={`/s/${item.scoreId}`} className="fame__item">
                        <img className="thumb" src={item.posterUrl} alt={item.gameName} />
                        <span>
                          <span className="small soft">First place in {item.gameName}</span>
                          <b>{item.playerName} · {item.score.toLocaleString()}</b>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* Every Game's Board */}
            <section>
              <h2 className="h2 arena__games-title">Every game&apos;s board</h2>
              <ul className="arena__games">
                {data.gameBoards.map(({ game, rows }) => (
                  <li key={game.mint} className="card arena__game">
                    <Link href={`/coin/${game.slug}`} className="arena__gamehead">
                      <img className="thumb" src={game.posterUrl} alt={game.name} />
                      <span>
                        <b>
                          {game.name} <span className="ticker">${game.ticker}</span>
                        </b>
                        <span className="small soft">
                          {rows.length > 0 ? `${rows.length} player${rows.length === 1 ? '' : 's'}` : 'No scores yet'}
                        </span>
                      </span>
                    </Link>

                    {rows.length === 0 ? (
                      <p className="board__empty small soft">Nobody yet. Be the first.</p>
                    ) : (
                      <ol className="lb lb--compact">
                        {rows.slice(0, 5).map((r) => (
                          <li key={r.scoreId} className={`lb__row lb__row--${r.rank}`}>
                            <span className="lb__rank num">#{r.rank}</span>
                            <Link href={`/p/${r.playerName}`} className="lb__name">{r.playerName}</Link>
                            <Link href={`/s/${r.scoreId}`} className="lb__score num">{r.score.toLocaleString()}</Link>
                          </li>
                        ))}
                      </ol>
                    )}

                    <Link href={`/play/${game.slug}`} className="btn btn--small arena__play">
                      Play
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        <p className="small soft arena__fine">
          For fun only. Scores come from players&apos; browsers, can be faked, and are never tied to a reward. Nothing here pays a prize.
        </p>
      </div>
    </div>
  );
}
