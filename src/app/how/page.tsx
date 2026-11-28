import Link from 'next/link';
import React from 'react';
import { AI_MODELS } from '@/lib/models';

export default function HowItWorksPage() {
  const toc = [
    ['#launch', '1. Launch a coin'],
    ['#game', '2. The coin gets its game'],
    ['#trading', '3. Trading funds the next update'],
    ['#suggestions', 'Suggestions'],
    ['#voting', 'Voting']
  ];

  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <h1 className="display page__title">How it works</h1>
          <p className="lede">
            Launch a coin on pump.fun. An AI builds its game, then keeps adding to it as the coin trades.
          </p>
        </div>
      </header>

      <div className="wrap doc">
        <article className="prose">
          <h2 id="launch" className="numbered">
            <span className="step__n">1</span> Launch a coin
          </h2>
          <p>
            You connect a Solana wallet and enter a name, a ticker, a picture and a short description. We check them for content we do not publish. Then your wallet signs once: that creates the coin on pump.fun, with you as its creator, and locks where its creator fees go. pump.fun&apos;s creation cost and the network fee are paid by your wallet.
          </p>
          <p>
            We do not run an exchange or a bonding curve, and we never hold your coins or your money. The coin trades on pump.fun.
          </p>

          <h2 id="game" className="numbered">
            <span className="step__n">2</span> The coin gets its game
          </h2>
          <p>There are three ways. In the first two an AI builds for the coin; in the third the game is already yours.</p>

          <h3 className="priced">Quick template <span className="tag">FREE</span></h3>
          <p>
            You pick one of 3 ready-made games (Coin Survivors, Flip Runner Racing, SkySprout). Your coin goes into it: its picture becomes the hero or the coins you collect, and its ticker is on the screen. It is playable before you launch, and no AI is involved until the game earns its first update.
          </p>

          <h3 className="priced">Custom game <span className="tag tag--plain">FROM 0.2 SOL</span></h3>
          <p>
            You choose the AI model that builds your game. The model you choose writes the first version and your 2 pre-launch revisions, and stays the game&apos;s AI for every fee-funded update that comes later.
          </p>

          <div className="framed table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Made by</th>
                  <th>Model</th>
                  <th className="table__end">Custom Fee</th>
                  <th className="table__end">Update Cap</th>
                </tr>
              </thead>
              <tbody>
                {AI_MODELS.map((m) => (
                  <tr key={m.id}>
                    <td>{m.provider}</td>
                    <td><b>{m.name}</b></td>
                    <td className="table__end num">{m.customSolFee} SOL</td>
                    <td className="table__end num">up to ${m.updateCapUsd.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="priced">Your own game <span className="tag tag--plain">FREE</span></h3>
          <p>
            Upload one self-contained HTML file (up to 900 KB). It is scanned with the same rules as an AI game and hosted in a sealed frame. You ship updates yourself; creator fees go 100% to the platform. See <Link href="/docs#own-game">what a game file needs</Link>.
          </p>

          <h2 id="trading" className="numbered">
            <span className="step__n">3</span> Trading funds the next update
          </h2>
          <ul>
            <li>Each trade of the coin on pump.fun pays a creator fee.</li>
            <li>Until a coin has earned its first $100, the platform takes nothing: 100% goes to the game budget.</li>
            <li>Above $100, 85% credits the coin&apos;s game budget and 15% runs the platform.</li>
            <li>The AI wakes up once the coin has earned $20 in total fees.</li>
            <li>Each time the budget holds $5+, the AI proposes 3 concrete updates and holders vote (6 hours for 1 update, scaling down to 1 hour for deep budgets).</li>
            <li>If nobody votes, the AI builds its own pre-marked pick so the game never stalls.</li>
          </ul>

          <h2 id="suggestions">Suggestions</h2>
          <p>
            Every game&apos;s page lets players submit and back ideas (wallet sign-in only, no coins or fees needed). The most backed ideas are shown to the AI when it proposes the next update.
          </p>

          <h2 id="voting">Voting</h2>
          <p>
            To vote you sign in with a wallet holding at least 1,000 of the coin. One wallet gets one vote. Votes decide which game update gets built and never decide anything about money.
          </p>
        </article>

        <nav className="doc__toc" aria-label="On this page">
          <details className="doc__fold">
            <summary>On this page</summary>
            <ol>
              {toc.map(([href, label]) => (
                <li key={href}><a href={href}>{label}</a></li>
              ))}
            </ol>
          </details>
          <div className="doc__wide">
            <p className="doc__title">On this page</p>
            <ol>
              {toc.map(([href, label]) => (
                <li key={href}><a href={href}>{label}</a></li>
              ))}
            </ol>
          </div>
        </nav>
      </div>
    </>
  );
}
