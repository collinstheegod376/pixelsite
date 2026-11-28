import React from 'react';
import { GAME_TEMPLATES } from '@/lib/templates';

export default function DocsPage() {
  const toc = [
    ['#sandbox', 'What a game is allowed to do'],
    ['#own-game', 'Bringing your own game'],
    ['#authors', 'The games and their authors'],
    ['#moderation', 'What is not published'],
    ['#limits', 'Limits']
  ];

  return (
    <>
      <header className="pagehead">
        <div className="wrap">
          <h1 className="display page__title">Docs</h1>
          <p className="lede">
            What a game may do here, what a game file needs, whose games these are, and where the limits are.
          </p>
        </div>
      </header>

      <div className="wrap doc">
        <article className="prose">
          <h2 id="sandbox">What a game is allowed to do</h2>
          <p>Games are written by an AI or uploaded by strangers, so they are treated as untrusted. Four separate layers keep them safe:</p>
          <ul>
            <li><b>A separate origin.</b> Production games are served from a dedicated Cloudflare Worker domain, never from the main site origin.</li>
            <li><b>A sealed frame.</b> Embedded with <code>sandbox=&quot;allow-scripts allow-pointer-lock&quot;</code> (no same-origin access, no popups, no forms, no wallet access).</li>
            <li><b>No network.</b> Strict Content-Security-Policy headers block every outbound fetch, WebSocket, worker, and external script.</li>
            <li><b>Code scan &amp; browser check.</b> Every version is statically scanned for forbidden APIs and syntax-checked before publishing.</li>
          </ul>
          <p>
            A game and this page exchange exactly three <code>postMessage</code> events: the game announces <code>ready</code>, the host sends <code>init</code> (coin name, ticker, picture, mute flag), and the game reports scores via <code>PIXELPAD.score(points, isFinal)</code>.
          </p>

          <h2 id="own-game">Bringing your own game: what the file needs</h2>
          <ul>
            <li>One self-contained <code>.html</code> file up to <b>900 KB</b> (inline JS/CSS and <code>data:</code> URLs or procedural graphics/audio).</li>
            <li>Draws on a 2D or WebGL <code>&lt;canvas&gt;</code>, works with keyboard and touch, and holds at least ~24 FPS on a phone.</li>
            <li>No <code>fetch</code>, <code>XMLHttpRequest</code>, <code>WebSocket</code>, <code>eval</code>, <code>new Function</code>, or <code>WebAssembly</code>.</li>
            <li><code>localStorage</code> and <code>sessionStorage</code> are shimmed in memory for the visit.</li>
            <li>Nothing about wallets, addresses, keys, payments, or external links.</li>
            <li>Optional leaderboard integration: call <code>PIXELPAD.score(points, false)</code> during play and <code>PIXELPAD.score(points, true)</code> when the run ends.</li>
          </ul>

          <h2 id="authors">The games and their authors</h2>
          <div className="framed table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Author</th>
                  <th>Licence</th>
                  <th>Used as</th>
                </tr>
              </thead>
              <tbody>
                {GAME_TEMPLATES.map((t) => (
                  <tr key={t.id}>
                    <td><b>{t.name}</b></td>
                    <td>{t.author}</td>
                    <td>{t.license}</td>
                    <td>A starting point for coins</td>
                  </tr>
                ))}
                <tr>
                  <td><b>PIXEL FROG</b></td>
                  <td>PixelSite (adapted from MIT survivors)</td>
                  <td>MIT</td>
                  <td>The showcase on the homepage</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2 id="moderation">What is not published</h2>
          <p>
            Names, descriptions, pictures, prompts, and suggestions are screened before generation and publishing. We refuse sexual content, anything inappropriate involving minors, hate speech, harassment, gambling/betting mechanics, and impersonation of existing projects.
          </p>

          <h2 id="limits">Limits</h2>
          <ul>
            <li>Coin name up to 32 characters; ticker 2–10 alphanumeric; picture up to 977 KB (PNG, JPEG, WebP, GIF).</li>
            <li>Up to 3 free template launches per wallet per day.</li>
            <li>Player names: 3 to 14 capital letters, digits, and dashes. Crews: up to 50 players.</li>
            <li>Scores come from the browser, can be faked, and are strictly for fun with zero prizes.</li>
          </ul>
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
