'use client';

import { Connection, PublicKey, SystemProgram, Transaction, VersionedTransaction } from '@solana/web3.js';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { ArcadeCabinet } from '@/components/ArcadeCabinet';
import { usePixelSite } from '@/components/WalletProvider';
import { AI_MODELS, AI_PROVIDERS, getModelById, type AIProviderId } from '@/lib/models';
import type { ScanProblem } from '@/lib/security-scanner';
import { GAME_TEMPLATES, getTemplateById, type TemplateId } from '@/lib/templates';
import type { LaunchKind } from '@/lib/types';

function LaunchFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { wallet, walletProvider, openWalletModal } = usePixelSite();

  const initialKind = (searchParams.get('kind') as LaunchKind) || 'template';
  const [kind, setKind] = useState<LaunchKind>(
    ['template', 'custom', 'own'].includes(initialKind) ? initialKind : 'template'
  );
  const [templateId, setTemplateId] = useState<TemplateId>('survivors');
  const [providerTab, setProviderTab] = useState<AIProviderId>('Claude');
  const [modelId, setModelId] = useState<string>('claude-opus-5-5');

  const [name, setName] = useState('');
  const [ticker, setTicker] = useState('');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [ownHtml, setOwnHtml] = useState('');
  const [ownFileName, setOwnFileName] = useState('');
  const [gameLink, setGameLink] = useState('');
  const [initialBuySol, setInitialBuySol] = useState('0');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [scanProblems, setScanProblems] = useState<ScanProblem[]>([]);
  const [statusNote, setStatusNote] = useState<{ kind: 'ok' | 'warn' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Custom game order state
  const [customOrderId, setCustomOrderId] = useState<string | null>(null);
  const [customPreviewHtml, setCustomPreviewHtml] = useState<string | null>(null);
  const [revisionsLeft, setRevisionsLeft] = useState<number>(2);
  const [revisionNote, setRevisionNote] = useState('');

  useEffect(() => {
    const k = searchParams.get('kind') as LaunchKind | null;
    if (k && ['template', 'custom', 'own'].includes(k)) setKind(k);
  }, [searchParams]);

  const activeTemplate = useMemo(() => getTemplateById(templateId), [templateId]);
  const activeModel = useMemo(() => getModelById(modelId), [modelId]);
  const providerModels = useMemo(() => AI_MODELS.filter((m) => m.provider === providerTab), [providerTab]);

  const handleSelectProvider = (p: AIProviderId) => {
    setProviderTab(p);
    const list = AI_MODELS.filter((m) => m.provider === p);
    const def = list.find((m) => m.isProviderDefault) || list[0];
    if (def) setModelId(def.id);
  };

  const handleImageFile = (file?: File | null) => {
    if (!file) return;
    if (file.size > 977 * 1024) {
      setErrors((e) => ({ ...e, picture: 'Picture must be 977 KB or smaller.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result || ''));
      setImageName(file.name);
      setErrors((e) => {
        const next = { ...e };
        delete next.picture;
        return next;
      });
    };
    reader.readAsDataURL(file);
  };

  const handleHtmlFile = (file?: File | null) => {
    if (!file) return;
    if (file.size > 900 * 1024) {
      setErrors((e) => ({ ...e, ownHtml: 'Game HTML file must be 900 KB or smaller.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setOwnHtml(String(reader.result || ''));
      setOwnFileName(file.name);
      setScanProblems([]);
      setErrors((e) => {
        const next = { ...e };
        delete next.ownHtml;
        return next;
      });
    };
    reader.readAsText(file);
  };

  const validateFields = (): boolean => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Give the coin a name.';
    if (ticker.trim().length < 2) next.ticker = 'Tickers need at least 2 characters.';
    if (!imageDataUrl) next.picture = 'Add a picture for the coin.';
    if (kind === 'custom' && prompt.trim().length < 15) {
      next.prompt = 'Describe the game you want (at least 15 characters).';
    }
    if (kind === 'own' && !ownHtml.trim()) {
      next.ownHtml = 'Choose your single-file .html game.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const launchOnPumpFun = async (orderIdOverride?: string) => {
    if (!wallet || !walletProvider) {
      openWalletModal();
      return;
    }
    setBusy(true);
    setStatusNote({ kind: 'warn', text: 'Uploading coin metadata to IPFS and preparing your pump.fun transaction...' });
    try {
      const prepRes = await fetch('/api/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'prepare-pump-tx',
          kind,
          name: name.trim(),
          ticker: ticker.trim().toUpperCase(),
          description: description.trim(),
          imageDataUrl,
          template: templateId,
          aiModel: modelId,
          ownHtml: kind === 'own' ? ownHtml : undefined,
          gameLink: kind === 'own' ? gameLink.trim() : undefined,
          initialBuySol: Number(initialBuySol) || 0,
          orderId: orderIdOverride || customOrderId || undefined
        })
      });
      const prepData = await prepRes.json();
      if (!prepRes.ok) {
        if (prepData.problems) setScanProblems(prepData.problems);
        throw new Error(prepData.error || 'Could not prepare launch transaction.');
      }

      setStatusNote({ kind: 'warn', text: 'Approve the single pump.fun launch & fee-lock transaction in your Solana wallet...' });
      const rawBytes = Uint8Array.from(atob(prepData.transactionBase64), (c) => c.charCodeAt(0));
      const tx = VersionedTransaction.deserialize(rawBytes);

      const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
      const connection = new Connection(rpcUrl, 'confirmed');
      let sig = '';
      if (walletProvider.signAndSendTransaction) {
        const sent = await walletProvider.signAndSendTransaction(tx);
        sig = sent.signature;
      } else if (walletProvider.signTransaction) {
        const signed = await walletProvider.signTransaction(tx);
        sig = await connection.sendRawTransaction(signed.serialize());
      } else {
        throw new Error('Connected wallet does not support signing transactions.');
      }

      setStatusNote({ kind: 'warn', text: `Transaction sent (${sig.slice(0, 8)}...). Finalizing your arcade cabinet...` });
      const finRes = await fetch('/api/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'finalize-launch',
          kind,
          mint: prepData.mint,
          name: name.trim(),
          ticker: ticker.trim().toUpperCase(),
          description: description.trim(),
          imageDataUrl,
          imageHttpUrl: prepData.imageHttpUrl,
          template: templateId,
          aiModel: modelId,
          ownHtml: kind === 'own' ? ownHtml : undefined,
          gameLink: kind === 'own' ? gameLink.trim() : undefined,
          orderId: orderIdOverride || customOrderId || undefined
        })
      });
      const finData = await finRes.json();
      if (!finRes.ok) throw new Error(finData.error || 'Failed to register coin.');

      router.push(`/coin/${finData.coin.slug}`);
    } catch (err) {
      setStatusNote({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Launch failed.'
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNote(null);
    setScanProblems([]);
    if (!validateFields()) return;

    if (kind === 'own') {
      setBusy(true);
      try {
        const checkRes = await fetch('/api/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ step: 'check-own', ownHtml })
        });
        const checkData = await checkRes.json();
        if (!checkRes.ok) {
          setScanProblems(checkData.problems || []);
          setStatusNote({ kind: 'error', text: 'Your game file needs the fixes listed below before launching.' });
          setBusy(false);
          return;
        }
        setStatusNote({ kind: 'ok', text: `Game file passed static scan (${checkData.kb} KB). Ready to sign on pump.fun!` });
      } finally {
        setBusy(false);
      }
      await launchOnPumpFun();
      return;
    }

    if (kind === 'custom') {
      if (!wallet || !walletProvider) {
        openWalletModal();
        return;
      }
      setBusy(true);
      try {
        const chk = await fetch('/api/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            step: 'check-custom',
            name,
            ticker,
            description,
            imageDataUrl,
            prompt,
            aiModel: modelId
          })
        });
        const chkData = await chk.json();
        if (!chk.ok) throw new Error(chkData.error || 'Idea check failed.');

        setCustomOrderId(chkData.orderId);
        setStatusNote({
          kind: 'warn',
          text: `Idea approved! Approve the ${chkData.priceSol} SOL payment to build your game with ${chkData.modelName}...`
        });

        const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
        const connection = new Connection(rpcUrl, 'confirmed');
        const payTx = new Transaction().add(
          SystemProgram.transfer({
            fromPubkey: new PublicKey(wallet),
            toPubkey: new PublicKey(chkData.treasuryWallet),
            lamports: chkData.priceLamports
          })
        );
        const { blockhash } = await connection.getLatestBlockhash('confirmed');
        payTx.recentBlockhash = blockhash;
        payTx.feePayer = new PublicKey(wallet);

        let paymentSignature = '';
        if (walletProvider.signAndSendTransaction) {
          const out = await walletProvider.signAndSendTransaction(payTx);
          paymentSignature = out.signature;
        } else if (walletProvider.signTransaction) {
          const signed = await walletProvider.signTransaction(payTx);
          paymentSignature = await connection.sendRawTransaction(signed.serialize());
        }
        await connection.confirmTransaction(paymentSignature, 'confirmed');

        setStatusNote({ kind: 'warn', text: `Payment confirmed! ${chkData.modelName} is coding and scanning your game...` });
        const buildRes = await fetch('/api/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            step: 'build-custom',
            orderId: chkData.orderId,
            paymentSignature
          })
        });
        const buildData = await buildRes.json();
        if (!buildRes.ok) throw new Error(buildData.error || 'Custom game build failed.');

        setCustomPreviewHtml(buildData.previewHtml);
        setRevisionsLeft(buildData.revisionsLeft);
        setStatusNote({
          kind: 'ok',
          text: `Your custom game is built (${buildData.kb} KB)! Test it in the preview or request up to ${buildData.revisionsLeft} revisions before launching on pump.fun.`
        });
      } catch (err) {
        setStatusNote({ kind: 'error', text: err instanceof Error ? err.message : 'Custom game check failed.' });
      } finally {
        setBusy(false);
      }
      return;
    }

    // Template mode
    await launchOnPumpFun();
  };

  const handleRevision = async () => {
    if (!customOrderId || !revisionNote.trim()) return;
    setBusy(true);
    setStatusNote({ kind: 'warn', text: 'Applying your revision and re-scanning...' });
    try {
      const res = await fetch('/api/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'revise-custom', orderId: customOrderId, revisionNote })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Revision failed.');
      setCustomPreviewHtml(data.previewHtml);
      setRevisionsLeft(data.revisionsLeft);
      setRevisionNote('');
      setStatusNote({ kind: 'ok', text: `Revision applied (${data.revisionsLeft} revisions left).` });
    } catch (err) {
      setStatusNote({ kind: 'error', text: err instanceof Error ? err.message : 'Revision error.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="wrap stack" style={{ '--gap': '1.5rem' } as React.CSSProperties}>
        <div>
          <h1 className="display page__title">Launch a coin</h1>
          <p className="lede">
            Your wallet creates the coin on pump.fun and you are its creator. This site adds the game and keeps building it as the coin trades.
          </p>
        </div>

        <div className={`wizard ${kind === 'template' ? 'wizard--play' : ''}`}>
          <form className="stack" onSubmit={handleSubmit} noValidate>
            {/* 3-Mode Choice Group */}
            <div className="field">
              <span className="label">Which game?</span>
              <div className="choice" role="group" aria-label="Which game?">
                <label>
                  <input
                    type="radio"
                    name="launch-kind"
                    value="template"
                    checked={kind === 'template'}
                    onChange={() => setKind('template')}
                  />
                  <b>Quick template, free</b>
                  <span className="small soft">Pick one of 3 ready-made games. It is playable right now, with your coin in it.</span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="launch-kind"
                    value="custom"
                    checked={kind === 'custom'}
                    onChange={() => setKind('custom')}
                  />
                  <b>Custom game, from 0.2 SOL</b>
                  <span className="small soft">Describe any single-player browser game, 2D or 3D, and have it built by the AI model you choose.</span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="launch-kind"
                    value="own"
                    checked={kind === 'own'}
                    onChange={() => setKind('own')}
                  />
                  <b>I already have a game, free</b>
                  <span className="small soft">Upload your own game and launch its coin here. It gets a page, an arcade machine and its players&apos; suggestions.</span>
                </label>
              </div>
            </div>

            {/* Template Picker */}
            {kind === 'template' ? (
              <div className="field">
                <span className="label">Which ready-made game?</span>
                <div className="templates" role="group" aria-label="Which ready-made game?">
                  {GAME_TEMPLATES.map((tpl) => (
                    <label key={tpl.id}>
                      <input
                        type="radio"
                        name="template-id"
                        value={tpl.id}
                        checked={templateId === tpl.id}
                        onChange={() => setTemplateId(tpl.id)}
                      />
                      <img src={tpl.posterUrl} alt={tpl.name} />
                      <b>{tpl.name}</b>
                      <span className="small soft">{tpl.genre}</span>
                    </label>
                  ))}
                </div>
                <span className="hint">{activeTemplate.blurb}</span>
              </div>
            ) : null}

            {/* Own Game HTML Upload */}
            {kind === 'own' ? (
              <>
                <div className="field">
                  <label htmlFor="own-html-input">Your game, as one HTML file</label>
                  <div className={`pick ${ownHtml ? 'pick--has' : ''}`}>
                    <input
                      id="own-html-input"
                      type="file"
                      accept=".html,.htm,text/html"
                      className="pick__input"
                      aria-invalid={Boolean(errors.ownHtml)}
                      onChange={(e) => handleHtmlFile(e.target.files?.[0])}
                    />
                    <div className="pick__file">HTML</div>
                    <div className="pick__text">
                      <b>{ownFileName || 'Choose your game file'}</b>
                      <span>{ownHtml ? `${Math.round(ownHtml.length / 1024)} KB loaded` : 'or drop it here'}</span>
                    </div>
                  </div>
                  <span className="hint">
                    One self-contained .html file, up to 900 KB, with its script, pictures and sounds inside it. It runs sealed, with no network.{' '}
                    <Link href="/docs#own-game">What a game file needs</Link>
                  </span>
                  {errors.ownHtml ? <span className="error">{errors.ownHtml}</span> : null}
                </div>

                <div className="field">
                  <label htmlFor="own-site-input">Your game&apos;s own site (optional)</label>
                  <input
                    id="own-site-input"
                    type="url"
                    className="input"
                    placeholder="https://"
                    value={gameLink}
                    onChange={(e) => setGameLink(e.target.value)}
                  />
                  <span className="hint">Shown on the coin&apos;s page as a link, marked as leaving this site. It is never loaded here.</span>
                </div>
              </>
            ) : null}

            {/* Shared Coin Fields */}
            <div className="field">
              <label htmlFor="coin-name-input">Coin name</label>
              <input
                id="coin-name-input"
                className="input"
                maxLength={32}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((er) => ({ ...er, name: '' }));
                }}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name ? <span className="error">{errors.name}</span> : <span className="hint">Up to 32 characters.</span>}
            </div>

            <div className="field">
              <label htmlFor="coin-ticker-input">Ticker</label>
              <input
                id="coin-ticker-input"
                className="input mono"
                maxLength={10}
                value={ticker}
                onChange={(e) => {
                  setTicker(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                  setErrors((er) => ({ ...er, ticker: '' }));
                }}
                aria-invalid={Boolean(errors.ticker)}
              />
              {errors.ticker ? <span className="error">{errors.ticker}</span> : <span className="hint">2 to 10 letters and numbers.</span>}
            </div>

            <div className="field">
              <label htmlFor="coin-pic-input">Picture</label>
              <div className={`pick ${imageDataUrl ? 'pick--has' : ''}`}>
                <input
                  id="coin-pic-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="pick__input"
                  aria-invalid={Boolean(errors.picture)}
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                />
                {imageDataUrl ? (
                  <img className="pick__thumb" src={imageDataUrl} alt="Coin preview" />
                ) : (
                  <div className="pick__thumb" aria-hidden="true" />
                )}
                <div className="pick__text">
                  <b>{imageName || 'Choose a picture'}</b>
                  <span>{imageDataUrl ? 'Ready for pump.fun & game hero' : 'or drop one here'}</span>
                </div>
              </div>
              {errors.picture ? (
                <span className="error">{errors.picture}</span>
              ) : (
                <span className="hint">PNG, JPEG, WebP or GIF. It becomes the coin&apos;s picture on pump.fun and the hero of its game.</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="coin-desc-input">Description (optional)</label>
              <textarea
                id="coin-desc-input"
                className="textarea"
                style={{ minHeight: '5rem' }}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Custom Game Prompt */}
            {kind === 'custom' ? (
              <div className="field">
                <label htmlFor="custom-prompt-input">The game you want</label>
                <textarea
                  id="custom-prompt-input"
                  className="textarea"
                  maxLength={1200}
                  value={prompt}
                  onChange={(e) => {
                    setPrompt(e.target.value);
                    setErrors((er) => ({ ...er, prompt: '' }));
                  }}
                  aria-invalid={Boolean(errors.prompt)}
                />
                <span className="hint">
                  What the player does, what they avoid, how it gets harder. Single-player, 2D or 3D, keyboard and touch. No multiplayer or anything that needs a server. {prompt.length} of 1200 characters.
                </span>
                {errors.prompt ? <span className="error">{errors.prompt}</span> : null}
              </div>
            ) : null}

            {/* AI Model Picker (Template = collapsible details; Custom = expanded) */}
            {kind !== 'own' ? (
              <details className="picker picker--fold" open={kind === 'custom'}>
                <summary>
                  <span className="label">{kind === 'custom' ? 'Who builds it?' : 'Who builds its updates?'}</span>
                  <span className="picker__now">{activeModel.name}</span>
                </summary>
                <div className="picker" role="group" aria-label={kind === 'custom' ? 'Who builds it?' : 'Who builds its updates?'}>
                  <div className="picker__tabs">
                    {AI_PROVIDERS.map((prov) => (
                      <label key={prov}>
                        <input
                          type="radio"
                          name="ai-provider"
                          value={prov}
                          checked={providerTab === prov}
                          onChange={() => handleSelectProvider(prov)}
                        />
                        {prov}
                      </label>
                    ))}
                  </div>
                  <div className="picker__models">
                    {providerModels.map((m) => (
                      <label key={m.id}>
                        <input
                          type="radio"
                          name="ai-model"
                          value={m.id}
                          checked={modelId === m.id}
                          onChange={() => setModelId(m.id)}
                        />
                        <div className="picker__name">
                          <b>{m.name}</b>
                          <span className="num small">
                            {kind === 'custom'
                              ? `${m.customSolFee} SOL`
                              : `up to $${m.updateCapUsd.toFixed(2)} an update`}
                          </span>
                        </div>
                        <span className="small soft">{m.description}</span>
                      </label>
                    ))}
                  </div>
                  <span className="hint">
                    {kind === 'custom'
                      ? "The price follows what the model costs to run. Your choice writes the first version and your 2 revisions, and it stays this game's AI: every later update, paid for by trading fees, is proposed and built by the same model."
                      : 'Free to choose. The game starts from the ready-made one; this is the AI that proposes and builds every update after that, paid for by the coin\'s trading fees. It cannot be changed later.'}
                  </span>
                </div>
              </details>
            ) : null}

            {/* Optional Initial Dev Buy */}
            <div className="field firstbuy">
              <label htmlFor="first-buy-input">Optional initial buy (SOL)</label>
              <div className="firstbuy__row">
                <input
                  id="first-buy-input"
                  type="number"
                  min="0"
                  step="0.05"
                  className="input mono"
                  value={initialBuySol}
                  onChange={(e) => setInitialBuySol(e.target.value)}
                />
                <span>SOL</span>
              </div>
              <span className="hint">Buy your own coin inside the launch transaction before anyone else can. Leave 0 to skip.</span>
            </div>

            {statusNote ? <div className={`note note--${statusNote.kind} small`}>{statusNote.text}</div> : null}

            {scanProblems.length > 0 ? (
              <ul className="problems">
                {scanProblems.map((p, idx) => (
                  <li key={idx}>
                    <b>{p.title}</b>
                    <code>{p.snippet}</code>
                    <span>{p.explanation}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="row">
              <button type="submit" className="btn btn--primary btn--big" disabled={busy}>
                {busy
                  ? 'Working...'
                  : kind === 'template'
                  ? 'Launch coin on pump.fun'
                  : kind === 'custom'
                  ? 'Check my idea'
                  : 'Check my game'}
              </button>
              {customPreviewHtml && customOrderId ? (
                <button
                  type="button"
                  className="btn btn--gold btn--big"
                  disabled={busy}
                  onClick={() => launchOnPumpFun(customOrderId)}
                >
                  Launch custom game on pump.fun
                </button>
              ) : null}
            </div>

            <p className="small soft">
              {kind === 'custom'
                ? `Nothing is charged yet. If your idea fits, you pay ${activeModel.customSolFee} SOL next for a game built by ${activeModel.name}, and the build starts once that payment is final.`
                : kind === 'own'
                ? "Nothing is charged by this site. When you launch, your wallet pays pump.fun's creation cost and the network fee, about 0.015 SOL, and locks the coin's creator fees: 100% to the platform."
                : "Nothing is charged by this site. When you launch, your wallet pays pump.fun's creation cost and the network fee, about 0.015 SOL. Connecting a wallet asks you to sign a short message; that moves no funds."}
            </p>
          </form>

          {/* Right / Preview Column */}
          <div className="wizard__preview stack">
            {kind === 'template' ? (
              <>
                <ArcadeCabinet
                  coinMint={`template-${templateId}`}
                  slug={`template-${templateId}`}
                  name={name.trim() || activeTemplate.name}
                  ticker={ticker.trim() || 'COIN'}
                  imageUrl={imageDataUrl || activeTemplate.posterUrl}
                  posterUrl={activeTemplate.posterUrl}
                  gameUrl={`/sandbox-frame/template-${templateId}`}
                  previewOnly
                />
                <div className="card">
                  <h2>{activeTemplate.name}: live preview</h2>
                  <p className="small soft">{activeTemplate.previewHelp}</p>
                  <p className="small soft" style={{ marginTop: '0.5rem' }}>
                    Template by {activeTemplate.author} ({activeTemplate.license} licence), adapted for coins.
                  </p>
                </div>
              </>
            ) : kind === 'custom' ? (
              <div className="card stack">
                {customPreviewHtml ? (
                  <>
                    <h2>Custom build preview</h2>
                    <div className="screen">
                      <iframe
                        title="Custom build preview"
                        srcDoc={customPreviewHtml}
                        sandbox="allow-scripts allow-pointer-lock"
                      />
                    </div>
                    {revisionsLeft > 0 ? (
                      <div className="field">
                        <label htmlFor="rev-note">Request a revision ({revisionsLeft} left)</label>
                        <input
                          id="rev-note"
                          className="input"
                          value={revisionNote}
                          onChange={(e) => setRevisionNote(e.target.value)}
                          placeholder="Make enemies slightly faster and add a shield pickup"
                        />
                        <button type="button" className="btn btn--small" disabled={busy || !revisionNote.trim()} onClick={handleRevision}>
                          Apply revision
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <h2>What happens with a custom game</h2>
                    <ol className="small soft stack" style={{ '--gap': '0.55rem' } as React.CSSProperties}>
                      <li>1. We moderate your coin details and game prompt before you pay anything.</li>
                      <li>2. You send {activeModel.customSolFee} SOL to the treasury wallet on Solana Mainnet.</li>
                      <li>3. {activeModel.name} designs, codes, and statically scans your playable game.</li>
                      <li>4. You test it live here and get up to 2 free revisions before launching.</li>
                      <li>5. Your wallet signs once to deploy the coin on pump.fun and lock its fees.</li>
                    </ol>
                  </>
                )}
              </div>
            ) : (
              <div className="card stack">
                <h2>What happens with your own game</h2>
                <ol className="small soft stack" style={{ '--gap': '0.55rem' } as React.CSSProperties}>
                  <li>1. Your file is scanned with the same rules as an AI game: no network, no links, nothing about wallets or money.</li>
                  <li>2. Inline JavaScript is syntax-checked and verified for a 2D or WebGL canvas.</li>
                  <li>3. It is hosted here in a sealed frame. Nothing in your code is edited except the tiny score bridge.</li>
                  <li>4. Call <code>PIXELPAD.score(points, true)</code> on run end to join the leaderboards.</li>
                  <li>5. You ship future versions yourself anytime from your coin&apos;s page.</li>
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LaunchPage() {
  return (
    <Suspense fallback={<div className="page wrap"><div className="skeleton" /></div>}>
      <LaunchFormInner />
    </Suspense>
  );
}
