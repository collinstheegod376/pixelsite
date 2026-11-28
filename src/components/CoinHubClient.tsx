'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { formatCompact, formatCountdown, formatShortDate, formatUsd, shortAddress } from '@/lib/format';
import type { AiNote, BoardPeriod, CoinSummary, DevLogEntry, PollData, SuggestionItem } from '@/lib/types';
import { ArcadeCabinet } from './ArcadeCabinet';
import { PixelText } from './PixelText';
import { CopyAddressButton } from './SiteChrome';
import { usePixelSite } from './WalletProvider';

interface BoardRow {
  rank: number;
  scoreId: string;
  playerName: string;
  score: number;
  at: number;
}

interface CoinHubDetailProp {
  card: CoinSummary;
  description: string;
  creator: string;
  feeRoutingVerified: boolean;
  pumpUrl: string;
  devLog: DevLogEntry[];
  poll: (PollData & { myVote: number | null; minBalanceTokens: number }) | null;
  board: BoardRow[];
  builtWith: string;
  startedFrom: string | null;
  suggestions: Array<SuggestionItem & { backed: boolean; mine: boolean }>;
  suggestionsTotal: number;
  viewerIsCreator: boolean;
  notes: AiNote[];
}

export function CoinHubClient({
  initialDetail,
  vsChallenge
}: {
  initialDetail: CoinHubDetailProp;
  vsChallenge: { scoreId: string; playerName: string; score: number } | null;
}) {
  const { wallet, openWalletModal } = usePixelSite();
  const { card } = initialDetail;

  const [suggestions, setSuggestions] = useState(initialDetail.suggestions);
  const [sugText, setSugText] = useState('');
  const [sugError, setSugError] = useState<string | null>(null);
  const [submittingSug, setSubmittingSug] = useState(false);

  const [period, setPeriod] = useState<BoardPeriod>('day');
  const [boardRows, setBoardRows] = useState<BoardRow[]>(initialDetail.board);
  const [loadingBoard, setLoadingBoard] = useState(false);

  const [poll, setPoll] = useState(initialDetail.poll);
  const [votingIdx, setVotingIdx] = useState<number | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);

  const [sharedCoin, setSharedCoin] = useState(false);
  const [newVersionNote, setNewVersionNote] = useState('');
  const [newVersionHtml, setNewVersionHtml] = useState('');
  const [creatorMsg, setCreatorMsg] = useState<string | null>(null);

  const handlePeriodChange = async (p: BoardPeriod) => {
    setPeriod(p);
    setLoadingBoard(true);
    try {
      const res = await fetch(`/api/boards/${encodeURIComponent(card.slug)}?period=${p}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        setBoardRows(data.rows || []);
      }
    } finally {
      setLoadingBoard(false);
    }
  };

  const handleSuggest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet) {
      openWalletModal();
      return;
    }
    if (!sugText.trim()) return;
    setSubmittingSug(true);
    setSugError(null);
    try {
      const res = await fetch(`/api/coins/${encodeURIComponent(card.mint)}/suggestions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sugText })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit suggestion.');
      setSuggestions((prev) => [data.suggestion, ...prev]);
      setSugText('');
    } catch (err) {
      setSugError(err instanceof Error ? err.message : 'Suggestion failed.');
    } finally {
      setSubmittingSug(false);
    }
  };

  const handleBackSuggestion = async (id: string) => {
    if (!wallet) {
      openWalletModal();
      return;
    }
    const res = await fetch(`/api/suggestions/${encodeURIComponent(id)}/back`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setSuggestions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, votes: data.votes, backed: data.backed } : s))
      );
    }
  };

  const handleVote = async (optionIndex: number) => {
    if (!poll) return;
    if (!wallet) {
      openWalletModal();
      return;
    }
    setVotingIdx(optionIndex);
    setVoteError(null);
    try {
      const res = await fetch(`/api/polls/${encodeURIComponent(poll.id)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ option: optionIndex, coinMint: card.mint })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Vote failed.');
      setPoll((prev) => (prev ? { ...prev, ...data.poll } : prev));
    } catch (err) {
      setVoteError(err instanceof Error ? err.message : 'Vote failed.');
    } finally {
      setVotingIdx(null);
    }
  };

  const handleShareCoin = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: `${card.name} ($${card.ticker}) on PixelSite`, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      setSharedCoin(true);
      setTimeout(() => setSharedCoin(false), 2000);
    }
  };

  const handleCreatorUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersionHtml) return;
    setCreatorMsg('Scanning and publishing...');
    const res = await fetch(
      `/api/coins/${encodeURIComponent(card.mint)}/game?note=${encodeURIComponent(newVersionNote)}`,
      { method: 'POST', headers: { 'Content-Type': 'text/html' }, body: newVersionHtml }
    );
    const data = await res.json();
    if (res.ok) {
      setCreatorMsg(`Published version v${data.version}! Reload to play it.`);
    } else {
      setCreatorMsg(data.error || 'Upload rejected.');
    }
  };

  const totalPollVotes = poll ? poll.options.reduce((a, o) => a + o.votes, 0) : 0;
  let extHost = '';
  if (card.gameLink) {
    try {
      extHost = new URL(card.gameLink).hostname;
    } catch {
      extHost = card.gameLink;
    }
  }

  return (
    <div className="page">
      <div className="wrap">
        {vsChallenge ? (
          <div className="vsbanner">
            <PixelText text="CHALLENGE" className="vsbanner__sign" />
            <p className="small">
              Beat <Link href={`/p/${vsChallenge.playerName}`}>{vsChallenge.playerName}</Link>&apos;s score of{' '}
              <b>{vsChallenge.score.toLocaleString()}</b> points in {card.name}!
            </p>
          </div>
        ) : null}

        <div className="coin">
          {/* Main Left Column */}
          <div className="stack" style={{ '--gap': '1.25rem' } as React.CSSProperties}>
            <ArcadeCabinet
              coinMint={card.mint}
              slug={card.slug}
              name={card.name}
              ticker={card.ticker}
              imageUrl={card.imageUrl}
              posterUrl={card.posterUrl}
              gameUrl={card.gameUrl}
              todayChamp={card.champion}
              vsScoreId={vsChallenge?.scoreId || null}
            />

            <div className="coin__head">
              <img className="avatar" src={card.imageUrl} alt={card.name} />
              <div>
                <h1 className="display">
                  {card.name} <span className="ticker">${card.ticker}</span>
                </h1>
                {initialDetail.description ? <p className="small soft">{initialDetail.description}</p> : null}
              </div>
            </div>

            <div className="coin__actions">
              <Link href={`/play/${card.slug}`} className="btn btn--primary">
                Play the full game ↗
              </Link>
              <a href={initialDetail.pumpUrl} target="_blank" rel="noreferrer" className="btn btn--gold">
                Trade on pump.fun
              </a>
              <button type="button" className="btn" onClick={handleShareCoin}>
                {sharedCoin ? 'Link copied' : 'Share'}
              </button>
            </div>

            {card.gameLink ? (
              <div className="card leaving">
                <a
                  href={card.gameLink}
                  target="_blank"
                  rel="noreferrer noopener nofollow ugc"
                  className="btn btn--small"
                >
                  Visit {extHost} ↗
                </a>
                <p className="small soft">
                  That link leaves this site and we have not checked where it goes. A game never needs your wallet, a signature or your recovery phrase.
                </p>
              </div>
            ) : null}

            {/* Facts Strip */}
            <dl className="facts">
              <div>
                <dt>Market cap</dt>
                <dd className="num">{formatUsd(card.marketCapUsdMicro)}</dd>
              </div>
              <div>
                <dt>Plays</dt>
                <dd className="num">{formatCompact(card.plays)}</dd>
              </div>
              <div>
                <dt>{card.isShowcase ? 'Build' : 'Version'}</dt>
                <dd className="num">{card.version}</dd>
              </div>
              <div className="facts__wide">
                <dt>Built by</dt>
                <dd>{card.builtBy}</dd>
              </div>
            </dl>

            {/* Key-Value Chain Metadata */}
            <div className="card">
              <dl className="kv">
                <dt>Game</dt>
                <dd>
                  {card.kind === 'template' ? 'Quick template' : card.kind === 'custom' ? 'Custom game' : "Creator's own game"}, version {card.version}
                </dd>
                {initialDetail.startedFrom ? (
                  <>
                    <dt>Started from</dt>
                    <dd>{initialDetail.startedFrom}</dd>
                  </>
                ) : null}
                <dt>Its AI</dt>
                <dd>{card.kind === 'own' ? 'None (creator ships updates)' : `${initialDetail.builtWith}, chosen at launch: it builds every update`}</dd>
                <dt>Creator</dt>
                <dd>
                  <a href={`https://solscan.io/account/${initialDetail.creator}`} target="_blank" rel="noreferrer">
                    {shortAddress(initialDetail.creator)}
                  </a>
                </dd>
                <dt>Coin address</dt>
                <dd className="kv__copy">
                  <span className="mono">{card.mint}</span>
                  <CopyAddressButton address={card.mint} label="Copy" />
                </dd>
                <dt>Fee routing</dt>
                <dd>
                  {initialDetail.feeRoutingVerified
                    ? 'Verified on chain: locked to the published split'
                    : 'Unverified: updates paused'}
                </dd>
              </dl>
            </div>

            {/* Creator-Only Update Uploader */}
            {initialDetail.viewerIsCreator && card.kind === 'own' ? (
              <form className="card stack" onSubmit={handleCreatorUpload}>
                <h2>Ship a new version</h2>
                <div className="field">
                  <label htmlFor="new-game">Updated .html file</label>
                  <input
                    id="new-game"
                    type="file"
                    accept=".html,.htm"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const r = new FileReader();
                      r.onload = () => setNewVersionHtml(String(r.result || ''));
                      r.readAsText(f);
                    }}
                  />
                </div>
                <div className="field">
                  <label htmlFor="new-note">What changed (max 80 chars)</label>
                  <input
                    id="new-note"
                    className="input"
                    maxLength={80}
                    value={newVersionNote}
                    onChange={(e) => setNewVersionNote(e.target.value)}
                  />
                </div>
                {creatorMsg ? <p className="small">{creatorMsg}</p> : null}
                <button type="submit" className="btn btn--small btn--primary">Check and publish</button>
              </form>
            ) : null}

            {/* Community Suggestions Panel */}
            <section className="card suggest" aria-labelledby="suggest-title">
              <div className="suggest__head">
                <h2 id="suggest-title">What should come next?</h2>
                <span className="tag tag--plain num">{suggestions.length}</span>
              </div>
              <p className="small soft">
                Leave an idea, or back one you like. The most backed are shown to the AI when it proposes the next update, and holders vote on what gets built.
              </p>
              <form className="suggest__form" onSubmit={handleSuggest}>
                <textarea
                  className="textarea"
                  maxLength={240}
                  value={sugText}
                  onChange={(e) => setSugText(e.target.value)}
                  placeholder="Describe a new enemy, weapon, boss, or map..."
                />
                {sugError ? <div className="note note--error small">{sugError}</div> : null}
                <div className="suggest__send">
                  <span className="small soft num">{sugText.length} of 240</span>
                  <button type="submit" className="btn btn--small" disabled={submittingSug}>
                    {wallet ? (submittingSug ? 'Posting...' : 'Suggest') : 'Connect and suggest'}
                  </button>
                </div>
              </form>

              {suggestions.length === 0 ? (
                <p className="suggest__empty small">No suggestions yet. The first one sets the tone.</p>
              ) : (
                <ul className="suggest__list">
                  {suggestions.map((s) => (
                    <li key={s.id} className="suggest__item">
                      <button
                        type="button"
                        className="suggest__back"
                        aria-pressed={s.backed}
                        disabled={s.built}
                        onClick={() => handleBackSuggestion(s.id)}
                      >
                        <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true">
                          <path d="M6 0L12 10H0Z" />
                        </svg>
                        <span className="num small">{s.votes}</span>
                      </button>
                      <div className="suggest__body">
                        <p>
                          {s.built ? <span className="tag tag--teal">Built</span> : null}
                          {s.text}
                        </p>
                        <span className="small soft">
                          {shortAddress(s.wallet)} · {formatShortDate(s.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right / Side Column */}
          <aside className="coin__side">
            {/* Per-Game Leaderboard */}
            <section className="card board" aria-labelledby="coin-lb-title">
              <div className="board__head">
                <h2 id="coin-lb-title">Leaderboard</h2>
                <Link href="/leaderboards" className="small">All games</Link>
              </div>
              <div className="ptabs" role="group" aria-label="Leaderboard period">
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
                    onClick={() => handlePeriodChange(p)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {loadingBoard ? (
                <div className="skeleton" style={{ minHeight: '6rem' }} />
              ) : boardRows.length === 0 ? (
                <p className="board__empty small soft">
                  Nobody has a score yet. Finish a run and first place is yours.
                </p>
              ) : (
                <ol className="lb lb--compact">
                  {boardRows.map((row) => (
                    <li key={row.scoreId} className={`lb__row lb__row--${row.rank}`}>
                      <span className="lb__rank num">#{row.rank}</span>
                      <Link href={`/p/${row.playerName}`} className="lb__name">{row.playerName}</Link>
                      <Link href={`/s/${row.scoreId}`} className="lb__score num">{row.score.toLocaleString()}</Link>
                    </li>
                  ))}
                </ol>
              )}
              <p className="small soft board__foot">
                {card.scoring.how} For fun only — scores are never tied to a reward.
              </p>
            </section>

            {/* Dynamic Lifecycle Card: Poll / Asleep / Retrying / Creator */}
            {poll && (poll.status === 'open' || poll.status === 'building') ? (
              <section className="card" aria-labelledby="poll-title">
                <h2 id="poll-title">
                  {poll.status === 'open' ? 'Vote on the next update' : 'Building the winner'}
                </h2>
                <p className="small soft">
                  {poll.status === 'open'
                    ? `The budget is full, so the AI proposed three updates. Voting closes in ${formatCountdown(poll.closesAt)}.`
                    : 'The winning update is being coded and verified.'}
                </p>
                {voteError ? <div className="note note--error small" style={{ marginTop: '0.6rem' }}>{voteError}</div> : null}

                {poll.options.map((opt) => {
                  const pct = totalPollVotes > 0 ? Math.round((opt.votes / totalPollVotes) * 100) : 0;
                  return (
                    <div key={opt.index} className="poll__option">
                      <div className="poll__top">
                        <div>
                          <b>{opt.title}</b>{' '}
                          {opt.suggested ? <span className="tag tag--teal">FROM A PLAYER</span> : null}{' '}
                          {poll.status === 'open' && opt.aiPick ? <span className="tag tag--plain">THE AI&apos;S PICK</span> : null}{' '}
                          {poll.myVote === opt.index ? <span className="tag tag--plain">YOUR VOTE</span> : null}
                        </div>
                        {poll.status === 'open' && poll.myVote === null ? (
                          <button
                            type="button"
                            className="btn btn--small btn--blue"
                            disabled={votingIdx !== null}
                            onClick={() => handleVote(opt.index)}
                          >
                            {votingIdx === opt.index ? 'Voting...' : 'Vote'}
                          </button>
                        ) : null}
                      </div>
                      <p className="small soft">{opt.description}</p>
                      <div className="poll__bar" role="img" aria-label={`${pct}% of votes`}>
                        <div style={{ '--p': pct / 100 } as React.CSSProperties} />
                      </div>
                      <span className="small soft num">{opt.votes} {opt.votes === 1 ? 'vote' : 'votes'} ({pct}%)</span>
                    </div>
                  );
                })}

                <p className="small soft" style={{ marginTop: '0.6rem' }}>
                  Voting needs a signed-in wallet holding at least {poll.minBalanceTokens.toLocaleString()} of this coin. One wallet, one vote. If nobody votes, the AI builds its own pick, the one marked above.
                </p>
              </section>
            ) : card.kind === 'own' ? (
              <section className="card" aria-labelledby="own-title">
                <h2 id="own-title">Built by its creator</h2>
                <p className="small soft">
                  This game is its creator&apos;s own work, uploaded as it is and run here in a sealed frame. No AI builds for it: its creator ships the updates.
                </p>
              </section>
            ) : card.budget.state === 'retrying' ? (
              <section className="card">
                <h2>Next update · Trying again soon</h2>
                <p className="small soft">
                  The last round did not get an update live (it failed its tests, or the AI could not be reached), so the version before it stays. The AI tries again by itself, a little later each time.
                </p>
              </section>
            ) : !card.budget.awake && !card.isShowcase ? (
              <section className="card stack" style={{ '--gap': '0.5rem' } as React.CSSProperties}>
                <div className="meter">
                  <div className="meter__row">
                    <span>Wakes the AI</span>
                    <span className="num">
                      {formatUsd(card.budget.lifetimeFeesUsdMicro)} of {formatUsd(card.budget.wakeThresholdUsdMicro)}
                    </span>
                  </div>
                  <div className="meter__bar">
                    <div className="meter__fill" style={{ '--p': card.budget.progress } as React.CSSProperties} />
                  </div>
                </div>
                <p className="small soft">
                  The AI starts adding to this game once the coin has earned {formatUsd(card.budget.wakeThresholdUsdMicro)} in creator fees.
                </p>
              </section>
            ) : null}

            {/* AI's Notebook */}
            {initialDetail.notes.length > 0 ? (
              <section className="card" aria-labelledby="notes-title">
                <h2 id="notes-title">The AI&apos;s notebook</h2>
                <p className="small soft">
                  {card.builtBy} builds this game, and writes here what it sees and what it would like to do next.
                </p>
                <ul className="notes">
                  {initialDetail.notes.map((n, i) => (
                    <li key={i}>
                      <span className={`tag ${n.kind === 'SHIPPED' ? 'tag--teal' : n.kind === 'PLANS' ? 'tag--blue' : 'tag--plain'}`}>
                        {n.kind}
                      </span>
                      <p className="small">{n.text}</p>
                      <span className="small soft">{formatShortDate(n.at)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* Dev Log */}
            <section className="card">
              <h2>Dev log</h2>
              <ul className="log">
                {initialDetail.devLog.slice(0, 3).map((entry) => (
                  <li key={entry.version}>
                    <span className="log__v num">v{entry.version}</span>
                    <div className="stack" style={{ '--gap': '0.25rem' } as React.CSSProperties}>
                      <b>{entry.title}</b>
                      <p className="small soft">
                        {entry.summary} · {formatShortDate(entry.at)}
                      </p>
                      <ul className="log__facts small soft">
                        <li>Browser test passed: {entry.fps.toFixed(1)} frames a second</li>
                      </ul>
                      <Link href={`/play/${card.slug}?v=${entry.version}`} className="small log__play">
                        Play this version ↗
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>

              {initialDetail.devLog.length > 3 ? (
                <details className="log__more">
                  <summary>Show the {initialDetail.devLog.length - 3} earlier versions</summary>
                  <ul className="log">
                    {initialDetail.devLog.slice(3).map((entry) => (
                      <li key={entry.version}>
                        <span className="log__v num">v{entry.version}</span>
                        <div className="stack" style={{ '--gap': '0.25rem' } as React.CSSProperties}>
                          <b>{entry.title}</b>
                          <p className="small soft">
                            {entry.summary} · {formatShortDate(entry.at)}
                          </p>
                          <Link href={`/play/${card.slug}?v=${entry.version}`} className="small log__play">
                            Play this version ↗
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
