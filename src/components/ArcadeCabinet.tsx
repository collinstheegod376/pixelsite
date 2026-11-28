'use client';

import Link from 'next/link';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { BoardPeriod } from '@/lib/types';
import { PixelText } from './PixelText';
import { usePixelSite } from './WalletProvider';

interface RunResultState {
  scoreId: string;
  score: number;
  ranks: Record<BoardPeriod, number>;
  error?: string;
}

export function ArcadeCabinet({
  coinMint,
  slug,
  name,
  ticker,
  imageUrl,
  posterUrl,
  gameUrl,
  todayChamp,
  vsScoreId,
  fullScreen = false,
  autoStart = false,
  previewOnly = false,
  footerSlot
}: {
  coinMint: string;
  slug: string;
  name: string;
  ticker: string;
  imageUrl: string;
  posterUrl: string;
  gameUrl: string;
  todayChamp?: { name: string; score: number } | null;
  vsScoreId?: string | null;
  fullScreen?: boolean;
  autoStart?: boolean;
  previewOnly?: boolean;
  footerSlot?: React.ReactNode;
}) {
  const { player, openNameModal, openShareModal } = usePixelSite();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const runIdRef = useRef<string | null>(null);

  const [playing, setPlaying] = useState(autoStart);
  const [liveScore, setLiveScore] = useState(0);
  const [result, setResult] = useState<RunResultState | null>(null);
  const [frameKey, setFrameKey] = useState(0);

  const sendInit = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        source: 'pixelpad-host',
        type: 'init',
        coin: { name, ticker, imageUrl },
        muted: false,
        start: true,
        full: fullScreen
      },
      '*'
    );
  }, [name, ticker, imageUrl, fullScreen]);

  const beginRun = useCallback(async () => {
    setResult(null);
    setLiveScore(0);
    setPlaying(true);
    setFrameKey((k) => k + 1);
    if (previewOnly) return;

    try {
      const res = await fetch('/api/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coinMint: slug || coinMint, vsScoreId: vsScoreId || undefined })
      });
      if (res.ok) {
        const data = await res.json();
        runIdRef.current = data.runId;
      }
    } catch {
      runIdRef.current = null;
    }
  }, [coinMint, slug, vsScoreId, previewOnly]);

  useEffect(() => {
    if (autoStart && !previewOnly && !runIdRef.current) {
      fetch('/api/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coinMint: slug || coinMint, vsScoreId: vsScoreId || undefined })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.runId) runIdRef.current = d.runId;
        })
        .catch(() => {});
    }
  }, [autoStart, previewOnly, coinMint, slug, vsScoreId]);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      const d = ev.data;
      if (!d || d.source !== 'pixelpad-game') return;

      if (d.type === 'ready') {
        sendInit();
        return;
      }

      if (d.type === 'score') {
        const n = Number(d.score);
        if (!Number.isInteger(n) || n < 0 || n > 999_999_999) return;
        setLiveScore(n);

        if (d.final === true && !previewOnly && runIdRef.current) {
          const rid = runIdRef.current;
          runIdRef.current = null;
          fetch('/api/scores', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ runId: rid, score: n })
          })
            .then(async (r) => {
              const data = await r.json();
              if (r.ok) {
                setResult({ scoreId: data.scoreId, score: data.score, ranks: data.ranks });
              } else {
                setResult({
                  scoreId: '',
                  score: n,
                  ranks: { day: 1, week: 1, month: 1, all: 1 },
                  error: data.error
                });
              }
            })
            .catch(() => {});
        }
      }
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sendInit, previewOnly]);

  const screenBlock = (
    <div className={`screen ${playing ? 'screen--power' : ''}`}>
      {!playing ? (
        <>
          <img src={posterUrl || imageUrl} alt={`${name} game screen`} />
          <div className="screen__lines" aria-hidden="true" />
          <button
            type="button"
            className="screen__start"
            onClick={beginRun}
            aria-label={`Play ${name}`}
          >
            <span>
              <PixelText text="PRESS START" />
              <span className="btn btn--gold btn--small">Play {name}</span>
            </span>
          </button>
        </>
      ) : (
        <div className="screen__frame">
          <iframe
            key={frameKey}
            ref={iframeRef}
            title={`${name} (game)`}
            src={gameUrl}
            sandbox="allow-scripts allow-pointer-lock"
            onLoad={sendInit}
          />
          <div className="screen__lines" aria-hidden="true" />
        </div>
      )}

      {result ? (
        <div className="result" role="dialog" aria-label={`Run over: ${result.score}`}>
          <div className="result__panel">
            <button
              type="button"
              className="result__close"
              aria-label="Back to the game"
              onClick={() => setResult(null)}
            >
              ×
            </button>
            <PixelText
              text={result.ranks.day === 1 && !result.error ? 'HIGH SCORE!' : 'RUN OVER'}
              className="result__title blink-once"
            />
            <PixelText text={result.score.toLocaleString()} className="result__score" />
            <p className="result__unit">points</p>

            {result.error ? (
              <p className="result__note result__note--bad">{result.error}</p>
            ) : (
              <ul className="result__ranks">
                <li className={result.ranks.day === 1 ? 'is-first' : ''}>#{result.ranks.day} today</li>
                <li className={result.ranks.week === 1 ? 'is-first' : ''}>#{result.ranks.week} this week</li>
                <li className={result.ranks.month === 1 ? 'is-first' : ''}>#{result.ranks.month} this month</li>
                <li className={result.ranks.all === 1 ? 'is-first' : ''}>#{result.ranks.all} all time</li>
              </ul>
            )}

            <div className="result__actions">
              {result.scoreId ? (
                <>
                  <button
                    type="button"
                    className="btn btn--small btn--gold"
                    onClick={() =>
                      openShareModal({
                        scoreId: result.scoreId,
                        score: result.score,
                        gameName: name,
                        ticker,
                        challenge: false
                      })
                    }
                  >
                    Share the card
                  </button>
                  <button
                    type="button"
                    className="btn btn--small btn--blue"
                    onClick={() =>
                      openShareModal({
                        scoreId: result.scoreId,
                        score: result.score,
                        gameName: name,
                        ticker,
                        challenge: true
                      })
                    }
                  >
                    Challenge a friend
                  </button>
                </>
              ) : null}
              <button type="button" className="btn btn--small btn--primary" onClick={beginRun}>
                Play again
              </button>
            </div>

            {player ? (
              <p className="small result__who">
                Playing as <Link href={`/p/${player.name}`}>{player.name}</Link> ·{' '}
                <button type="button" className="link-btn" onClick={openNameModal}>
                  Pick your own name
                </button>
              </p>
            ) : null}
            <p className="result__fine">Scores are for fun only and are never tied to a reward.</p>
          </div>
        </div>
      ) : null}
    </div>
  );

  const arenaLine = (
    <div className="arenaline">
      {playing ? (
        <>
          <div className="arenaline__cell arenaline__cell--hot">
            <span className="arenaline__label">SCORE</span>
            <span className="arenaline__value num">{liveScore.toLocaleString()}</span>
          </div>
          <div className="arenaline__cell">
            <span className="arenaline__label">TODAY</span>
            <span className="arenaline__value">
              {!todayChamp || liveScore >= todayChamp.score ? '#1 SO FAR' : `BEAT ${todayChamp.score.toLocaleString()}`}
            </span>
          </div>
        </>
      ) : todayChamp ? (
        <>
          <div className="arenaline__cell">
            <span className="arenaline__label">#1 TODAY</span>
            <span className="arenaline__value">
              {todayChamp.name} · {todayChamp.score.toLocaleString()}
            </span>
          </div>
          <div className="arenaline__note">Every finished run lands on today&apos;s board.</div>
        </>
      ) : (
        <>
          <div className="arenaline__cell">
            <span className="arenaline__label">TODAY&apos;S BOARD</span>
            <span className="arenaline__value">EMPTY</span>
          </div>
          <div className="arenaline__note">No score today yet. The first run takes first place.</div>
        </>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <>
        <div className="playpage__stage">{screenBlock}</div>
        {arenaLine}
      </>
    );
  }

  return (
    <div className="cab">
      <div className="cab__marquee">
        <PixelText text={playing ? 'NOW PLAYING' : 'READY TO PLAY'} />
        <PixelText text={`$${ticker}`} />
      </div>
      <div className="cab__bezel">
        {screenBlock}
        {arenaLine}
      </div>
      {footerSlot ? <div className="cab__panel">{footerSlot}</div> : null}
    </div>
  );
}
