import React from 'react';
import { CopyAddressButton, PIXELSITE_MINT } from '@/components/SiteChrome';
import { formatUsd } from '@/lib/format';
import { getPlatformStats } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function FeesPage() {
  const { stats } = getPlatformStats();
  const treasury = process.env.NEXT_PUBLIC_TREASURY_WALLET || '21NBwnFQwff79QMWv7JDbPyR9pR37UvoZjnK3xreSnKb';

  const toc = [
    ['#split', 'How the split is enforced'],
    ['#changes', 'What can change the split'],
    ['#buyback', 'Buyback and burn']
  ];

  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <h1 className="display page__title">Where the fees go</h1>
          <p className="lede">
            pump.fun pays a creator fee on every trade of a coin. For coins launched here, where that fee goes is locked on chain when the coin is created. The platform takes nothing until a coin has earned its first $100.
          </p>
        </div>
      </header>

      <div className="wrap doc">
        <article className="prose">
          <div className="split">
            <div className="split__bar" role="img" aria-label="85% Game budget, 15% Platform">
              <div className="split__seg split__seg--game" style={{ flex: '85' }}>85%</div>
              <div className="split__seg split__seg--platform" style={{ flex: '15' }}>15%</div>
            </div>
            <ul className="split__legend">
              <li>
                <span className="swatch" style={{ background: 'var(--gold)' }} />
                <div>
                  <b>Game budget</b>
                  <span className="small soft">Pays for the AI that builds that coin&apos;s game. Can only be spent on that coin&apos;s game.</span>
                  <div className="num">{formatUsd(stats.gameBudgetFeesUsdMicro)} so far</div>
                </div>
              </li>
              <li>
                <span className="swatch" style={{ background: 'var(--ink)' }} />
                <div>
                  <b>Platform</b>
                  <span className="small soft">Runs the service: servers, testing, moderation and hosting.</span>
                  <div className="num">{formatUsd(stats.platformFeesUsdMicro)} so far</div>
                </div>
              </li>
            </ul>
            <p className="small soft">
              <b className="num">{formatUsd(stats.feesUsdMicro)}</b> in creator fees has been tracked across all coins.
            </p>
          </div>

          <h2 id="split">How the split is enforced</h2>
          <p>
            When a coin is created here, its creator signs pump.fun&apos;s fee-sharing instructions locking 100% of creator fee distributions to our cold treasury wallet. Out of that treasury share, 100% of a coin&apos;s first $100 (and 85% thereafter) is credited to that coin&apos;s USD game budget in our ledger.
          </p>

          <div className="card">
            <dl className="kv">
              <dt>Treasury wallet</dt>
              <dd className="kv__copy">
                <a href={`https://solscan.io/account/${treasury}`} target="_blank" rel="noreferrer" className="mono">
                  {treasury}
                </a>
                <CopyAddressButton address={treasury} label="Copy" />
              </dd>
              <dt>The site&apos;s coin, $PIXELSITE</dt>
              <dd className="kv__copy">
                <a href={`https://pump.fun/coin/${PIXELSITE_MINT}`} target="_blank" rel="noreferrer" className="mono">
                  {PIXELSITE_MINT}
                </a>
                <CopyAddressButton address={PIXELSITE_MINT} label="Copy" />
              </dd>
            </dl>
          </div>

          <p>
            The treasury wallet&apos;s private key is never stored on this server. This system only reads incoming chain transactions and cannot move funds out of the treasury.
          </p>

          <h2 id="changes">What can change the split</h2>
          <p>
            Neither the creator nor PixelSite can alter a locked split, though pump.fun&apos;s own admin authority or community-takeover process can rewrite a coin&apos;s fee recipients. We re-verify fee routing on chain; any coin whose routing stops matching is marked unverified and stops receiving AI updates.
          </p>

          <h2 id="buyback">Buyback and burn</h2>
          <p>
            No part of the fees is set aside for buyback or burn at the moment. You do not need $PIXELSITE to play, suggest, or launch here.
          </p>
        </article>

        <nav className="doc__toc" aria-label="On this page">
          <details className="doc__fold">
            <summary>On this page</summary>
            <ol>{toc.map(([h, l]) => <li key={h}><a href={h}>{l}</a></li>)}</ol>
          </details>
          <div className="doc__wide">
            <p className="doc__title">On this page</p>
            <ol>{toc.map(([h, l]) => <li key={h}><a href={h}>{l}</a></li>)}</ol>
          </div>
        </nav>
      </div>
    </>
  );
}
