import React from 'react';

export default function RiskPage() {
  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <h1 className="display page__title">Risk notice</h1>
          <p className="lede">Read this before spending SOL on a coin or a custom game.</p>
        </div>
      </header>
      <div className="wrap doc doc--single">
        <article className="prose">
          <h2>Meme coins can go to zero</h2>
          <p>
            Coins launched through this site trade on pump.fun. Most tokens like these lose most or all of their value quickly. Having a playable AI game does not make a coin valuable, and nothing on PixelSite is financial advice.
          </p>
          <h2>Smart-contract &amp; third-party risks</h2>
          <p>
            Token trading and fee distribution rely on Solana and pump.fun smart contracts outside our control. pump.fun&apos;s admin authority or community-takeover processes can modify fee routing; if a coin&apos;s routing changes, automated updates pause.
          </p>
          <h2>No prizes or gambling</h2>
          <p>
            Playing games on PixelSite is free and never requires a wallet. Leaderboards can be spoofed in the browser and never pay out SOL, tokens, raffles, or prizes.
          </p>
        </article>
      </div>
    </>
  );
}
