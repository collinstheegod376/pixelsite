import React from 'react';

export default function TermsPage() {
  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <h1 className="display page__title">Terms</h1>
          <p className="lede">Plain-language rules for playing games, launching coins, and ordering custom AI builds on PixelSite.</p>
        </div>
      </header>
      <div className="wrap doc doc--single">
        <article className="prose">
          <h2>1. What PixelSite is</h2>
          <p>
            PixelSite provides a web arcade and automated game-generation tools paired with Solana tokens created by users on pump.fun. PixelSite is not affiliated with pump.fun, is not a broker or exchange, and never custodies user coins.
          </p>
          <h2>2. Custom game fees &amp; refunds</h2>
          <p>
            Custom game orders are paid in SOL to the published treasury wallet before AI generation starts. If a build hits its internal spend cap or fails automated verification twice, generation stops and a manual refund request is recorded.
          </p>
          <h2>3. Creator responsibility</h2>
          <p>
            You are solely responsible for the names, tickers, images, descriptions, and game files you submit. Do not upload malware, wallet-draining code, or illegal content.
          </p>
          <h2>4. Leaderboards</h2>
          <p>
            High scores are reported by your browser for entertainment only and carry no monetary value or reward.
          </p>
        </article>
      </div>
    </>
  );
}
