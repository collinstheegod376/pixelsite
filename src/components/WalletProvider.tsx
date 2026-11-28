'use client';

import bs58 from 'bs58';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { PixelText } from './PixelText';

export interface InjectedSolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  isBackpack?: boolean;
  publicKey?: { toBase58(): string };
  connect: () => Promise<{ publicKey: { toBase58(): string } }>;
  disconnect?: () => Promise<void>;
  signMessage: (message: Uint8Array, display?: string) => Promise<{ signature: Uint8Array } | Uint8Array>;
  signAndSendTransaction?: (tx: unknown) => Promise<{ signature: string }>;
  signTransaction?: <T>(tx: T) => Promise<T>;
}

declare global {
  interface Window {
    phantom?: { solana?: InjectedSolanaProvider };
    solflare?: InjectedSolanaProvider;
    backpack?: { solana?: InjectedSolanaProvider } & InjectedSolanaProvider;
    solana?: InjectedSolanaProvider;
  }
}

export interface PlayerSession {
  name: string;
  generated: boolean;
  joinedAt: number;
  streak: number;
  crews: string[];
}

export interface SharePayload {
  scoreId: string;
  score: number;
  gameName: string;
  ticker: string;
  challenge?: boolean;
}

interface AppContextValue {
  wallet: string | null;
  walletProvider: InjectedSolanaProvider | null;
  player: PlayerSession | null;
  openWalletModal: () => void;
  disconnectWallet: () => Promise<void>;
  openNameModal: () => void;
  openShareModal: (payload: SharePayload) => void;
  refreshPlayer: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function usePixelSite() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('usePixelSite must be used inside PixelSiteProvider');
  return ctx;
}

function detectProviders(): Array<{ name: string; provider: InjectedSolanaProvider }> {
  if (typeof window === 'undefined') return [];
  const found: Array<{ name: string; provider: InjectedSolanaProvider }> = [];
  if (window.phantom?.solana) found.push({ name: 'Phantom', provider: window.phantom.solana });
  if (window.solflare) found.push({ name: 'Solflare', provider: window.solflare });
  if (window.backpack?.solana) found.push({ name: 'Backpack', provider: window.backpack.solana });
  else if (window.backpack && typeof window.backpack.connect === 'function') {
    found.push({ name: 'Backpack', provider: window.backpack });
  }
  if (found.length === 0 && window.solana) {
    found.push({ name: window.solana.isPhantom ? 'Phantom' : 'Solana Wallet', provider: window.solana });
  }
  return found;
}

export function PixelSiteProvider({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<string | null>(null);
  const [walletProvider, setWalletProvider] = useState<InjectedSolanaProvider | null>(null);
  const [player, setPlayer] = useState<PlayerSession | null>(null);

  // Dialog refs
  const walletDialogRef = useRef<HTMLDialogElement | null>(null);
  const nameDialogRef = useRef<HTMLDialogElement | null>(null);
  const shareDialogRef = useRef<HTMLDialogElement | null>(null);

  const [detectedWallets, setDetectedWallets] = useState<Array<{ name: string; provider: InjectedSolanaProvider }>>([]);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  // Name editor modal state
  const [draftName, setDraftName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  // Share score modal state
  const [shareData, setShareData] = useState<SharePayload | null>(null);
  const [cardLoaded, setCardLoaded] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const refreshPlayer = useCallback(async () => {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const sync = params?.get('sync');
    const url = sync ? `/api/me?sync=${encodeURIComponent(sync)}` : '/api/me';
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data.player) setPlayer(data.player);
    }
  }, []);

  useEffect(() => {
    refreshPlayer();
    fetch('/api/auth/wallet')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.wallet) {
          setWallet(d.wallet);
          const list = detectProviders();
          if (list[0]) setWalletProvider(list[0].provider);
        }
      })
      .catch(() => {});
  }, [refreshPlayer]);

  const openWalletModal = useCallback(() => {
    setDetectedWallets(detectProviders());
    setWalletError(null);
    walletDialogRef.current?.showModal();
  }, []);

  const connectWithProvider = async (provider: InjectedSolanaProvider) => {
    setConnecting(true);
    setWalletError(null);
    try {
      const res = await provider.connect();
      const pubkey = res?.publicKey?.toBase58() || provider.publicKey?.toBase58();
      if (!pubkey) throw new Error('Wallet did not return a public key.');

      const message = `Sign in to PixelSite\nWallet: ${pubkey}\nTimestamp: ${Date.now()}`;
      const encoded = new TextEncoder().encode(message);
      const signed = await provider.signMessage(encoded, 'utf8');
      const sigBytes = signed instanceof Uint8Array ? signed : signed.signature;
      const signature = bs58.encode(sigBytes);

      const authRes = await fetch('/api/auth/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet: pubkey, message, signature })
      });
      const data = await authRes.json();
      if (!authRes.ok) throw new Error(data.error || 'Signature verification failed.');

      setWallet(data.wallet);
      setWalletProvider(provider);
      walletDialogRef.current?.close();
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'Wallet connection canceled.');
    } finally {
      setConnecting(false);
    }
  };

  const disconnectWallet = useCallback(async () => {
    await fetch('/api/auth/wallet', { method: 'DELETE' });
    setWallet(null);
    setWalletProvider(null);
  }, []);

  const openNameModal = useCallback(() => {
    setDraftName(player?.name || '');
    setNameError(null);
    nameDialogRef.current?.showModal();
  }, [player]);

  const cleanDraftName = draftName.trim().toUpperCase();
  const isDraftNameValid = /^[A-Z0-9-]{3,14}$/.test(cleanDraftName) && cleanDraftName !== player?.name;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDraftNameValid) return;
    setSavingName(true);
    setNameError(null);
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: cleanDraftName })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save name.');
      setPlayer(data.player);
      nameDialogRef.current?.close();
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Error saving name.');
    } finally {
      setSavingName(false);
    }
  };

  const openShareModal = useCallback((payload: SharePayload) => {
    setShareData(payload);
    setCardLoaded(false);
    setCopiedShare(false);
    shareDialogRef.current?.showModal();
  }, []);

  const shareOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = shareData ? `${shareOrigin}/s/${shareData.scoreId}` : '';
  const shareText = shareData
    ? shareData.challenge
      ? `I have ${shareData.score.toLocaleString()} in ${shareData.gameName} ($${shareData.ticker}). Beat me: ${shareUrl}`
      : `Scored ${shareData.score.toLocaleString()} in ${shareData.gameName} ($${shareData.ticker}) on PixelSite: ${shareUrl}`
    : '';

  return (
    <AppContext.Provider
      value={{
        wallet,
        walletProvider,
        player,
        openWalletModal,
        disconnectWallet,
        openNameModal,
        openShareModal,
        refreshPlayer
      }}
    >
      {children}

      {/* Connect a Wallet Dialog */}
      <dialog ref={walletDialogRef} className="card" aria-labelledby="wallet-dlg-title">
        <div className="stack" style={{ maxWidth: '28rem' }}>
          <h2 id="wallet-dlg-title" className="h3">Connect a wallet</h2>
          <p className="small soft">
            You will be asked to sign a short message to prove the wallet is yours. That moves no funds and costs nothing.
          </p>
          {walletError ? <div className="note note--error small">{walletError}</div> : null}

          {detectedWallets.length > 0 ? (
            <div className="stack" style={{ '--gap': '0.55rem' } as React.CSSProperties}>
              {detectedWallets.map((w) => (
                <button
                  key={w.name}
                  type="button"
                  className="btn btn--blue"
                  disabled={connecting}
                  onClick={() => connectWithProvider(w.provider)}
                >
                  {connecting ? 'Waiting for signature...' : `Connect ${w.name}`}
                </button>
              ))}
            </div>
          ) : (
            <div className="stack" style={{ '--gap': '0.6rem' } as React.CSSProperties}>
              <p className="note note--warn small">
                No Solana wallet was found in this browser. Install one, then reload this page.
              </p>
              <div className="row">
                <a className="btn btn--small" href="https://phantom.com/download" target="_blank" rel="noreferrer">
                  Get Phantom
                </a>
                <a className="btn btn--small" href="https://solflare.com/download" target="_blank" rel="noreferrer">
                  Get Solflare
                </a>
                <a className="btn btn--small" href="https://backpack.app/download" target="_blank" rel="noreferrer">
                  Get Backpack
                </a>
              </div>
            </div>
          )}

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn--small" onClick={() => walletDialogRef.current?.close()}>
              Not now
            </button>
          </div>
        </div>
      </dialog>

      {/* Your Name on the Boards Dialog */}
      <dialog ref={nameDialogRef} className="sheet sheet--small" aria-labelledby="name-dlg-title">
        <form className="sheet__inner" onSubmit={handleSaveName}>
          <div className="sheet__head">
            <h2 id="name-dlg-title" className="h3">Your name on the boards</h2>
            <button type="button" className="btn btn--small" onClick={() => nameDialogRef.current?.close()}>
              Close
            </button>
          </div>
          <div className="sheet__preview">
            <PixelText text={cleanDraftName || player?.name || 'PLAYER'} />
          </div>
          <div className="field">
            <label htmlFor="player-handle-input">Name</label>
            <input
              id="player-handle-input"
              className="input mono"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value.toUpperCase())}
              placeholder={player?.name || 'ATOMIC-CROW-41'}
              maxLength={14}
              aria-invalid={Boolean(nameError)}
            />
            <span className="hint">
              3 to 14 letters, digits and dashes. Everyone can see it. There is no account: this browser remembers you.
            </span>
            {nameError ? <span className="error">{nameError}</span> : null}
          </div>
          <button type="submit" className="btn btn--primary" disabled={!isDraftNameValid || savingName}>
            {savingName ? 'Saving...' : 'Save name'}
          </button>
        </form>
      </dialog>

      {/* Share Your Score Dialog */}
      <dialog ref={shareDialogRef} className="sheet" aria-labelledby="share-dlg-title">
        {shareData ? (
          <div className="sheet__inner">
            <div className="sheet__head">
              <h2 id="share-dlg-title" className="h3">Share your score</h2>
              <button type="button" className="btn btn--small" onClick={() => shareDialogRef.current?.close()}>
                Close
              </button>
            </div>
            <div className={`sheet__card ${cardLoaded ? 'is-loaded' : ''}`}>
              {!cardLoaded ? <div className="sheet__drawing">Drawing your card...</div> : null}
              <img
                src={`/card/${shareData.scoreId}.png`}
                alt={`${shareData.score} in ${shareData.gameName}`}
                onLoad={() => setCardLoaded(true)}
              />
            </div>
            <p className="sheet__text">{shareText}</p>
            <div className="sheet__actions">
              <a
                className="btn btn--small btn--blue"
                href={`https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
              >
                Post on X
              </a>
              <a
                className="btn btn--small"
                href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
              >
                Telegram
              </a>
              <a
                className="btn btn--small"
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
              <button
                type="button"
                className="btn btn--small"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl);
                  setCopiedShare(true);
                }}
              >
                {copiedShare ? 'Copied' : 'Copy link'}
              </button>
              <a className="btn btn--small btn--gold" href={`/card/${shareData.scoreId}.png`} download={`pixelsite-${shareData.scoreId}.png`}>
                Save picture
              </a>
            </div>
          </div>
        ) : null}
      </dialog>
    </AppContext.Provider>
  );
}
