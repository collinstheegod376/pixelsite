'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useState } from 'react';
import { shortAddress } from '@/lib/format';
import { PixelSiteLogoMark, PixelText } from './PixelText';
import { usePixelSite } from './WalletProvider';

export const PIXELSITE_MINT =
  process.env.NEXT_PUBLIC_PIXELSITE_MINT || '777xpeCsoV9M3DVwtNgHM7WzxzqEyTGd3JQR7LJapump';

export function CopyAddressButton({
  address,
  label = 'Copy address',
  ariaLabel
}: {
  address: string;
  label?: string;
  ariaLabel?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="copy"
      aria-label={ariaLabel || label}
      onClick={() => {
        navigator.clipboard?.writeText(address);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? 'Copied' : label}
    </button>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { wallet, openWalletModal, disconnectWallet } = usePixelSite();
  const isPlayRoute = pathname?.startsWith('/play/');
  if (isPlayRoute) return null;

  return (
    <header className="header">
      <div className="wrap header__row">
        <Link href="/" className="logo" aria-label="PixelSite home">
          <PixelSiteLogoMark />
          <PixelText text="PIXELSITE" ariaLabel="PixelSite" />
        </Link>

        <nav className="nav" aria-label="Main">
          <Link href="/#arcade" aria-current={pathname === '/' ? 'page' : undefined}>Games</Link>
          <Link href="/leaderboards" aria-current={pathname === '/leaderboards' ? 'page' : undefined}>Leaderboards</Link>
          <Link href="/how" aria-current={pathname === '/how' ? 'page' : undefined}>How it works</Link>
          <Link href="/burn" aria-current={pathname === '/burn' ? 'page' : undefined}>Fees</Link>
          <Link href="/docs" aria-current={pathname === '/docs' ? 'page' : undefined}>Docs</Link>
        </nav>

        <div className="header__actions">
          {wallet ? (
            <button type="button" className="btn btn--small header__wallet" onClick={disconnectWallet} title="Disconnect wallet">
              {shortAddress(wallet)}
            </button>
          ) : (
            <button type="button" className="btn btn--small header__wallet" onClick={openWalletModal}>
              Connect wallet
            </button>
          )}
          <Link href="/launch" className="btn btn--small btn--primary">
            Launch a coin
          </Link>

          <details className="menu">
            <summary className="btn btn--small">Menu</summary>
            <div className="menu__panel">
              <Link href="/#arcade">Games</Link>
              <Link href="/leaderboards">Leaderboards</Link>
              <Link href="/how">How it works</Link>
              <Link href="/burn">Fees</Link>
              <Link href="/docs">Docs</Link>
              {wallet ? (
                <button type="button" onClick={disconnectWallet}>Disconnect {shortAddress(wallet)}</button>
              ) : (
                <button type="button" onClick={openWalletModal}>Connect wallet</button>
              )}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.startsWith('/play/')) return null;

  return (
    <>
      <div className="carpet" aria-hidden="true" />
      <footer className="footer on-dark">
        <div className="wrap">
          <div className="footer__top">
            <div className="footer__brand">
              <Link href="/" className="footer__logo" aria-label="PixelSite home">
                <PixelSiteLogoMark />
                <PixelText text="PIXELSITE" ariaLabel="PixelSite" />
              </Link>
              <p className="small">
                Every coin gets a game. An AI builds it, and keeps building it as the coin trades.
              </p>
              <div className="ca footer__coin">
                <div className="ca__head">
                  <strong className="ca__name">
                    $PIXELSITE <span>the site&apos;s own coin</span>
                  </strong>
                  <CopyAddressButton
                    address={PIXELSITE_MINT}
                    label="Copy address"
                    ariaLabel="Copy the address of $PIXELSITE"
                  />
                </div>
                <a
                  className="mono ca__address"
                  href={`https://pump.fun/coin/${PIXELSITE_MINT}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {PIXELSITE_MINT}
                </a>
                <p className="ca__note">You do not need the coin to play or launch here.</p>
              </div>
            </div>

            <nav className="footer__col">
              <h2>Explore</h2>
              <Link href="/#arcade">Games</Link>
              <Link href="/leaderboards">Leaderboards</Link>
              <Link href="/launch">Launch a coin</Link>
              <Link href="/how">How it works</Link>
              <Link href="/burn">Where the fees go</Link>
            </nav>

            <nav className="footer__col">
              <h2>Read</h2>
              <Link href="/docs">Docs</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/risk">Risk notice</Link>
            </nav>

            <nav className="footer__col">
              <h2>Follow</h2>
              <a href="https://x.com" target="_blank" rel="noreferrer">X (@pixelsitefun)</a>
              <Link href="/how">About</Link>
            </nav>
          </div>

          <div className="footer__fine">
            <p>
              Built on pump.fun. Not affiliated with pump.fun. · Coins are speculative and can go to zero. Nothing here is financial advice. Coins launched here trade on pump.fun and most coins like these lose most or all of their value. · Game scores are for fun. They come from your browser, can be faked, and are never tied to a reward.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
