'use client';

import Link from 'next/link';
import React, { useMemo, useState } from 'react';
import { formatCompact, formatShortDate, formatTimeAgo, formatUsd } from '@/lib/format';
import type { ArcadeEvent, CoinSummary } from '@/lib/types';
import { ArcadeCabinet } from './ArcadeCabinet';
import { PixelText } from './PixelText';
import { CopyAddressButton, PIXELSITE_MINT } from './SiteChrome';

type SortKey = 'trending' | 'newest' | 'played' | 'updated';

const FAQS: Array<{ q: string; a: string[] }> = [
  {
    q: 'Can I lose money?',
    a: [
      'Yes. Coins launched here trade on pump.fun, and most coins like these lose most or all of their value, often quickly. A game does not make a coin worth anything, and nothing on this site is a reason to expect a profit.',
      'Only use money you can afford to lose completely. Playing the games is free and never needs a wallet.'
    ]
  },
  {
    q: 'What does the wallet that launches a coin get?',
    a: [
      "No share of the coin's creator fees. Those go to the coin's game (85%) and to the platform, and until the coin has earned $100, all of them go to its game.",
      'What a launcher can do is buy first: the launch page lets you buy your own coin in the transaction that creates it, before anyone else can. That is your SOL and your coin; this site takes none of it.'
    ]
  },
  {
    q: 'Who controls the fees?',
    a: [
      "When a coin is created here, the creator's wallet signs pump.fun's fee-sharing instructions. They send the coin's creator fees 100% to the platform's wallet, and pump.fun then locks that. The creator cannot change it afterwards and neither can we.",
      "One thing can: pump.fun's own admin authority and its community-takeover process. If a coin's split ever stops matching, we mark the coin as unverified and its game stops getting updates. We re-check every coin regularly."
    ]
  },
  {
    q: 'What happens if a coin stops trading?',
    a: ['Updates stop, because trading fees are what pay for them. The game stays online and playable.']
  },
  {
    q: 'What can the AI not build?',
    a: [
      "Multiplayer, anything that needs a server or an account, anything built around betting or chance-based rewards, and games that claim to be someone's official game when they are not. Each update is also capped in cost, so updates are small: a new enemy, a weapon, a boss, a map.",
      'It builds single-player games, 2D or 3D, that run in a browser with keyboard and touch, each small enough to be one file: a 3D game is one small world of simple shapes, not an open world. If your idea is bigger than that, it is made smaller and you are shown the smaller game before you pay.'
    ]
  },
  {
    q: 'Do I need a wallet to play?',
    a: [
      'No. Browsing and playing never ask for a wallet. You need one to launch a coin or to vote on an update. Games run in a sealed frame on a separate address and cannot see or reach a wallet.'
    ]
  },
  {
    q: 'Are high scores worth anything?',
    a: [
      'No. Scores are sent by your browser and can be faked, so they are for fun only. Nothing here pays prizes, and there are no raffles, jackpots or rewards tied to playing.'
    ]
  }
];

export function HomeClient({
  initialGames,
  stats,
  events
}: {
  initialGames: CoinSummary[];
  stats: { games: number; builds: number; plays: number; feesUsdMicro: number; roundsOpen: number };
  events: ArcadeEvent[];
}) {
  const [sort, setSort] = useState<SortKey>('trending');
  const showcase = initialGames.find((g) => g.isShowcase) || initialGames[0];

  const sortedGames = useMemo(() => {
    const arr = [...initialGames];
    if (sort === 'newest') return arr.sort((a, b) => b.createdAt - a.createdAt);
    if (sort === 'played') return arr.sort((a, b) => b.plays - a.plays);
    if (sort === 'updated') return arr.sort((a, b) => (b.lastUpdate?.at || b.createdAt) - (a.lastUpdate?.at || a.createdAt));
    return arr.sort((a, b) => b.marketCapUsdMicro - a.marketCapUsdMicro || b.plays - a.plays);
  }, [initialGames, sort]);

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="wrap hero__grid">
          <div className="hero__copy">
            <Link href="/how" className="labtag hero__lab">
              <span className="labtag__mark" aria-hidden="true">★</span>
              <span className="labtag__text"><b>PixelSite</b> Live Arcade</span>
              <span className="labtag__n">SOLANA</span>
            </Link>
            <h1 className="display hero__title">Every coin gets a game.</h1>
            <p className="lede">
              Launch a coin on pump.fun. An AI builds its game, then keeps adding to it as the coin trades.
            </p>
            <div className="hero__actions">
              <Link href="/launch" className="btn btn--primary btn--big">Launch a coin</Link>
              <a href="#arcade" className="btn btn--big">Play a game</a>
            </div>
            <p className="small soft hero__free">Playing is free and never needs a wallet.</p>
          </div>

          <div className="hero__stats">
            <div className="console">
              <div className="door">
                <div className="door__head">
                  <div className="door__name">
                    <b>$PIXELSITE</b>
                    <span>The site&apos;s own coin</span>
                  </div>
                  <CopyAddressButton
                    address={PIXELSITE_MINT}
                    label="Copy address"
                    ariaLabel="Copy the address of $PIXELSITE"
                  />
                </div>
                <a
                  className="door__slot"
                  href={`https://pump.fun/coin/${PIXELSITE_MINT}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>{PIXELSITE_MINT}</span>
                </a>
              </div>
              <dl className="score">
                <div className="score__cell">
                  <dt>Games live</dt>
                  <dd className="num">{stats.games}</dd>
                </div>
                <div className="score__cell">
                  <dt>Builds shipped</dt>
                  <dd className="num">{stats.builds}</dd>
                </div>
                <div className="score__cell">
                  <dt>Games played</dt>
                  <dd className="num">{formatCompact(stats.plays)}</dd>
                </div>
                <div className="score__cell">
                  <dt>Fees earned</dt>
                  <dd className="num">{formatUsd(stats.feesUsdMicro)}</dd>
                </div>
              </dl>
            </div>
          </div>

          {showcase ? (
            <ArcadeCabinet
              coinMint={showcase.mint}
              slug={showcase.slug}
              name={showcase.name}
              ticker={showcase.ticker}
              imageUrl={showcase.imageUrl}
              posterUrl={showcase.posterUrl}
              gameUrl={showcase.gameUrl}
              todayChamp={showcase.champion}
              footerSlot={
                <>
                  <div className="cab__who">
                    <img className="avatar" src={showcase.imageUrl} alt={showcase.name} />
                    <div>
                      <Link href={`/coin/${showcase.slug}`} className="cab__name">
                        {showcase.name} <span className="ticker">${showcase.ticker}</span>
                      </Link>
                      <p className="small soft">
                        {showcase.lastUpdate ? showcase.lastUpdate.title : `Build ${showcase.version}`}
                      </p>
                    </div>
                    <dl className="cab__cap">
                      <dt>Plays</dt>
                      <dd className="num">{formatCompact(showcase.plays)}</dd>
                    </dl>
                  </div>
                  <div className="meter">
                    <div className="meter__row">
                      <span>Next build</span>
                      <span>Every night</span>
                    </div>
                    <div className="meter__bar">
                      <div className="meter__fill" style={{ '--p': 0.72 } as React.CSSProperties} />
                    </div>
                  </div>
                </>
              }
            />
          ) : null}
        </div>
      </section>

      {/* Latest in the arcade */}
      <section className="now" aria-label="Latest in the arcade">
        <div className="wrap now__row">
          <div className="now__title">
            <span className="now__dot" aria-hidden="true" />
            Latest in the arcade
          </div>
          <div className="now__list">
            {events.map((ev) => (
              <Link key={ev.id} href={`/coin/${ev.coinMint}`} className="event">
                <span className="event__icon" aria-hidden="true">★</span>
                <div>
                  <div className="event__text">{ev.text}</div>
                  <div className="event__time">
                    {ev.coinName} · {formatTimeAgo(ev.createdAt)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* The Arcade Grid */}
      <section id="arcade" className="section">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">The arcade</h2>
              <p className="soft">
                Every game here is live and free to play. Open one to play it and to see its coin, its dev log and its board.
              </p>
            </div>
            <div className="sort" role="group" aria-label="Sort games">
              {(
                [
                  ['trending', 'Trending'],
                  ['newest', 'Newest'],
                  ['played', 'Most played'],
                  ['updated', 'Recently updated']
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={sort === key}
                  onClick={() => setSort(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid">
            {sortedGames.map((g) => (
              <Link key={g.mint} href={`/coin/${g.slug}`} className="tile">
                <div className="tile__screen">
                  <img src={g.posterUrl} alt={g.name} />
                  {g.official ? <span className="tag tile__flag">OUR OWN</span> : null}
                  <span className="tile__play">
                    <PixelText text="PLAY" />
                  </span>
                </div>
                <div className="tile__body">
                  <div className="tile__title">
                    <img className="avatar avatar--small" src={g.imageUrl} alt="" />
                    <span>{g.name}</span>
                    <span className="ticker">${g.ticker}</span>
                  </div>
                  <dl className="tile__stats">
                    <div>
                      <dt>Market cap</dt>
                      <dd className="num">{formatUsd(g.marketCapUsdMicro)}</dd>
                    </div>
                    <div>
                      <dt>Plays</dt>
                      <dd className="num">{formatCompact(g.plays)}</dd>
                    </div>
                    <div>
                      <dt>Version</dt>
                      <dd className="num">v{g.version}</dd>
                    </div>
                  </dl>
                  <p className="tile__note">
                    {g.lastUpdate ? `${g.lastUpdate.title} — ${g.lastUpdate.summary}` : g.description}
                  </p>
                  {g.champion ? (
                    <div className="tile__champ">
                      <span className="tile__crown">
                        <PixelText text="#1" />
                      </span>
                      <span className="tile__champname">{g.champion.name}</span>
                      <span className="num small soft">{g.champion.score.toLocaleString()} today</span>
                    </div>
                  ) : null}
                  <div className={`meter ${g.budget.state === 'asleep' ? 'meter--idle' : ''}`}>
                    <div className="meter__row">
                      <span>
                        {g.isShowcase
                          ? 'Next build'
                          : g.budget.state === 'voting'
                          ? 'Holder vote open'
                          : g.budget.state === 'creator'
                          ? 'Creator updates'
                          : !g.budget.awake
                          ? 'Wakes the AI'
                          : 'Next update'}
                      </span>
                      <span className="num">
                        {g.isShowcase
                          ? 'Every night'
                          : g.budget.state === 'creator'
                          ? 'Manual'
                          : !g.budget.awake
                          ? `${formatUsd(g.budget.lifetimeFeesUsdMicro)} of ${formatUsd(g.budget.wakeThresholdUsdMicro)}`
                          : `${formatUsd(g.budget.budgetUsdMicro)} of ${formatUsd(g.budget.updateThresholdUsdMicro)}`}
                      </span>
                    </div>
                    <div className="meter__bar">
                      <div
                        className="meter__fill"
                        data-empty={g.budget.progress === 0}
                        style={{ '--p': g.isShowcase ? 0.8 : g.budget.progress } as React.CSSProperties}
                      />
                    </div>
                  </div>
                </div>
              </Link>
            ))}

            <Link href="/launch" className="slot">
              <div className="slot__screen">
                <PixelText text="INSERT COIN" />
              </div>
              <div className="slot__body">
                <b>This spot is free</b>
                <p>Launch a coin on pump.fun with a playable game in under a minute.</p>
                <span className="slot__go">Launch a coin</span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Coin Comparison Board */}
      <section className="section section--tight">
        <div className="wrap">
          <div className="board top">
            <div className="board__marquee">
              <h2>
                <PixelText text="ALL COINS IN THE ARCADE" />
              </h2>
              <span className="board__by">LIVE ON SOLANA</span>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="top__rank">#</th>
                    <th>Coin</th>
                    <th className="top__num">Market cap</th>
                    <th className="top__num top__wide">Fees earned</th>
                    <th className="top__num">Builds</th>
                    <th className="top__wide">Built by</th>
                    <th className="top__num top__wide">Launched</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedGames.map((g, idx) => (
                    <tr key={g.mint}>
                      <td className="top__rank num">{idx + 1}</td>
                      <th>
                        <Link href={`/coin/${g.slug}`} className="top__coin">
                          <img className="avatar avatar--small" src={g.imageUrl} alt="" />
                          <span>{g.name}</span>
                          <span className="ticker">${g.ticker}</span>
                        </Link>
                      </th>
                      <td className="top__num top__cap num">{formatUsd(g.marketCapUsdMicro)}</td>
                      <td className="top__num top__wide num">{formatUsd(g.budget.lifetimeFeesUsdMicro)}</td>
                      <td className="top__num num">{g.version}</td>
                      <td className="top__wide">{g.builtBy}</td>
                      <td className="top__num top__wide">{formatShortDate(g.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Summary */}
      <section className="section section--panel">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">How it works</h2>
              <p className="soft">One pump.fun launch locks creator fees into your coin&apos;s autonomous game budget.</p>
            </div>
            <Link href="/how" className="btn btn--small">Read the full guide</Link>
          </div>
          <ol className="steps">
            <li className="step">
              <div className="step__n"><b>1</b></div>
              <h3 className="h3">Launch a coin + game</h3>
              <p>Start free with a template or your own HTML file, or hire an AI model (from 0.2 SOL) to build a custom 2D or 3D game.</p>
            </li>
            <li className="step">
              <div className="step__n"><b>2</b></div>
              <h3 className="h3">Trading fills its budget</h3>
              <p>Every trade on pump.fun pays creator fees. The first $100 goes 100% to the game; after that, 85% funds updates and 15% runs the site.</p>
            </li>
            <li className="step">
              <div className="step__n"><b>3</b></div>
              <h3 className="h3">Holders vote, AI ships</h3>
              <p>At $20 total fees the AI wakes up. Every $5, it proposes 3 updates, holders vote, and the winner is coded, tested, and shipped live.</p>
            </li>
          </ol>

          <div className="flow">
            <p className="flow__title">Where every trade goes</p>
            <div className="flow__row">
              <div className="flow__node">
                <b>pump.fun trade</b>
                <span>Creator fee locked on chain at launch</span>
              </div>
              <div className="flow__arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
              </div>
              <div className="flow__node flow__node--gold">
                <b>Game budget (85%)</b>
                <span>100% of the coin&apos;s first $100 in fees</span>
              </div>
              <div className="flow__arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
              </div>
              <div className="flow__node">
                <b>3-option holder vote</b>
                <span>1–6 hours · AI pick if nobody votes</span>
              </div>
              <div className="flow__arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
              </div>
              <div className="flow__node">
                <b>New build shipped</b>
                <span>Static scan + headless test + Dev log</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Where the Fees Go */}
      <section className="section">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">Where the fees go</h2>
              <p className="soft">Zero platform cut on a coin&apos;s first $100. After $100, every fee is split 85/15.</p>
            </div>
            <Link href="/burn" className="btn btn--small">See the live fee ledger</Link>
          </div>
          <div className="split">
            <div className="split__bar" role="img" aria-label="85% Game budget, 15% Platform">
              <div className="split__seg split__seg--game" style={{ flex: '85' }}>85%</div>
              <div className="split__seg split__seg--platform" style={{ flex: '15' }}>15%</div>
            </div>
            <ul className="split__legend">
              <li>
                <span className="swatch" style={{ background: 'var(--gold)' }} />
                <div>
                  <b>Game budget (85% · 100% for first $100)</b>
                  <span className="soft small">Pays for the AI that proposes, writes, and ships updates for that specific coin&apos;s game.</span>
                </div>
              </li>
              <li>
                <span className="swatch" style={{ background: 'var(--ink)' }} />
                <div>
                  <b>Platform (15%)</b>
                  <span className="soft small">Runs the servers, sealed game hosting, testing, and moderation.</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Three Ways to Launch */}
      <section className="section section--line">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">Three ways to launch</h2>
              <p className="soft">Every path deploys your coin on pump.fun with an instant arcade cabinet.</p>
            </div>
          </div>
          <div className="ways">
            <div className="way way--first">
              <h3 className="h3">Quick template <span className="tag">FREE</span></h3>
              <div className="way__price">Free</div>
              <ul className="small">
                <li>Pick Coin Survivors, Flip Runner Racing, or SkySprout</li>
                <li>Your coin&apos;s picture &amp; ticker injected automatically</li>
                <li>Choose any of 15 AI models to build future updates</li>
              </ul>
              <Link href="/launch?kind=template" className="btn btn--primary">Start with a template</Link>
            </div>
            <div className="way">
              <h3 className="h3">Custom game</h3>
              <div className="way__price">From 0.2 SOL</div>
              <ul className="small">
                <li>Describe any single-player 2D or 3D browser game</li>
                <li>Pick from 15 models across 8 AI providers</li>
                <li>Includes 2 pre-launch revisions &amp; automatic updates</li>
              </ul>
              <Link href="/launch?kind=custom" className="btn">Order a custom game</Link>
            </div>
            <div className="way">
              <h3 className="h3">Your own game <span className="tag tag--plain">FREE</span></h3>
              <div className="way__price">Free</div>
              <ul className="small">
                <li>Upload one self-contained .html game (up to 900 KB)</li>
                <li>Ship updates yourself whenever you like</li>
                <li className="no">No AI budget (100% of creator fees go to the platform)</li>
              </ul>
              <Link href="/launch?kind=own" className="btn">Upload your game</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Questions FAQ */}
      <section className="section section--line">
        <div className="wrap asked">
          <div className="asked__head">
            <h2 className="h2">Questions</h2>
            <p className="soft">Plain answers about risk, fees, wallets, and what the AI can build.</p>
            <div className="asked__links">
              <Link href="/how">How it works</Link>
              <Link href="/docs">Docs</Link>
              <Link href="/risk">Risk notice</Link>
            </div>
          </div>
          <div className="faq">
            {FAQS.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <div>
                  {item.a.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="band on-dark">
        <div className="wrap band__row">
          <div>
            <div className="band__sign">
              <PixelText text="READY PLAYER ONE" />
            </div>
            <h2 className="display band__title">Give your coin a game.</h2>
            <p>A name, a ticker and a picture are enough to start. The quick way is free, and playable right away.</p>
          </div>
          <div className="band__actions">
            <Link href="/launch" className="btn btn--gold btn--big">Launch a coin</Link>
          </div>
        </div>
      </section>
    </>
  );
}
