import crypto from 'node:crypto';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { generateCustomGameBuild } from '@/lib/ai-builder';
import { getModelById } from '@/lib/models';
import { moderateSubmissionText, scanGameHtml } from '@/lib/security-scanner';
import {
  buildPumpFunCreateTransaction,
  getTreasuryPublicKey,
  uploadPumpMetadataToIpfs,
  verifySignedWalletToken,
  verifySolPaymentOnChain
} from '@/lib/solana-server';
import {
  countWalletFreeLaunchesToday,
  getCustomOrder,
  registerLaunchedCoin,
  saveCustomOrder
} from '@/lib/store';
import { getTemplateById, type TemplateId } from '@/lib/templates';
import type { LaunchKind } from '@/lib/types';

async function verifyTurnstileToken(token?: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const wallet = verifySignedWalletToken(cookieStore.get('ps_wallet')?.value);

  const body = (await req.json().catch(() => ({}))) as {
    step?: 'check-own' | 'check-custom' | 'build-custom' | 'revise-custom' | 'prepare-pump-tx' | 'finalize-launch';
    kind?: LaunchKind;
    name?: string;
    ticker?: string;
    description?: string;
    imageDataUrl?: string;
    template?: TemplateId;
    aiModel?: string;
    prompt?: string;
    ownHtml?: string;
    gameLink?: string;
    initialBuySol?: number;
    turnstileToken?: string;
    orderId?: string;
    paymentSignature?: string;
    revisionNote?: string;
    mint?: string;
    imageHttpUrl?: string;
  };

  const step = body.step || 'prepare-pump-tx';

  if (step === 'check-own') {
    const scan = scanGameHtml(String(body.ownHtml || ''));
    if (!scan.ok) {
      return NextResponse.json({ ok: false, problems: scan.problems }, { status: 400 });
    }
    return NextResponse.json({ ok: true, kb: scan.kb });
  }

  if (step === 'check-custom') {
    if (!wallet) {
      return NextResponse.json({ error: 'Connect a Solana wallet first.' }, { status: 401 });
    }
    const turnstileOk = await verifyTurnstileToken(body.turnstileToken);
    if (!turnstileOk) {
      return NextResponse.json({ error: 'Please complete the human verification check.' }, { status: 400 });
    }

    const name = String(body.name || '').trim();
    const ticker = String(body.ticker || '').trim().toUpperCase();
    const prompt = String(body.prompt || '').trim();
    if (!name || name.length > 32) return NextResponse.json({ error: 'Give the coin a name (up to 32 characters).' }, { status: 400 });
    if (!/^[A-Z0-9]{2,10}$/.test(ticker)) return NextResponse.json({ error: 'Tickers need 2 to 10 letters and numbers.' }, { status: 400 });
    if (prompt.length < 15 || prompt.length > 1200) {
      return NextResponse.json({ error: 'Describe the game you want in 15 to 1200 characters.' }, { status: 400 });
    }

    const modErr = moderateSubmissionText(`${name} ${ticker} ${body.description || ''} ${prompt}`);
    if (modErr) return NextResponse.json({ error: modErr }, { status: 400 });

    const modelSpec = getModelById(body.aiModel);
    const priceLamports = Math.round(modelSpec.customSolFee * LAMPORTS_PER_SOL);
    const orderId = `ord_${crypto.randomBytes(8).toString('hex')}`;

    saveCustomOrder({
      id: orderId,
      creatorWallet: wallet,
      name,
      ticker,
      description: String(body.description || '').slice(0, 400),
      imageUrl: String(body.imageDataUrl || ''),
      prompt,
      aiModel: modelSpec.id,
      priceLamports,
      paymentSig: null,
      status: 'draft_checked',
      revisionsLeft: 2,
      previewHtml: null,
      buildTitle: null,
      buildSummary: null,
      createdAt: Math.floor(Date.now() / 1000)
    });

    return NextResponse.json({
      ok: true,
      orderId,
      treasuryWallet: getTreasuryPublicKey().toBase58(),
      priceLamports,
      priceSol: modelSpec.customSolFee,
      modelName: modelSpec.name
    });
  }

  if (step === 'build-custom' || step === 'revise-custom') {
    if (!wallet) return NextResponse.json({ error: 'Connect a Solana wallet first.' }, { status: 401 });
    const order = getCustomOrder(String(body.orderId || ''));
    if (!order || order.creatorWallet !== wallet) {
      return NextResponse.json({ error: 'Custom game order not found.' }, { status: 404 });
    }

    if (step === 'build-custom') {
      const sig = String(body.paymentSignature || '').trim();
      if (!sig) return NextResponse.json({ error: 'Missing Solana payment signature.' }, { status: 400 });
      const verified = await verifySolPaymentOnChain({
        signature: sig,
        senderWallet: wallet,
        minLamports: order.priceLamports
      });
      if (!verified.ok) {
        return NextResponse.json({ error: verified.error || 'Payment verification failed.' }, { status: 400 });
      }
      order.paymentSig = sig;
      order.status = 'paid_building';
      saveCustomOrder(order);
    } else if (order.revisionsLeft <= 0) {
      return NextResponse.json({ error: 'No revisions remaining before launch.' }, { status: 400 });
    }

    try {
      const built = await generateCustomGameBuild({
        name: order.name,
        ticker: order.ticker,
        description: order.description,
        prompt: order.prompt,
        modelId: order.aiModel,
        previousHtml: step === 'revise-custom' ? order.previewHtml : null,
        revisionNote: step === 'revise-custom' ? String(body.revisionNote || '') : null
      });
      order.previewHtml = built.html;
      order.buildTitle = built.title;
      order.buildSummary = built.summary;
      if (step === 'revise-custom') order.revisionsLeft -= 1;
      order.status = 'ready_to_launch';
      saveCustomOrder(order);

      return NextResponse.json({
        ok: true,
        orderId: order.id,
        revisionsLeft: order.revisionsLeft,
        previewHtml: order.previewHtml,
        kb: built.kb
      });
    } catch (err) {
      order.status = 'refund_requested';
      saveCustomOrder(order);
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? `${err.message} — Build stopped and a manual refund request has been recorded.`
              : 'Custom build failed; refund request recorded.'
        },
        { status: 500 }
      );
    }
  }

  if (step === 'prepare-pump-tx') {
    if (!wallet) {
      return NextResponse.json({ error: 'Connect a Solana wallet to launch on pump.fun.' }, { status: 401 });
    }
    const turnstileOk = await verifyTurnstileToken(body.turnstileToken);
    if (!turnstileOk) {
      return NextResponse.json({ error: 'Please complete the human verification check.' }, { status: 400 });
    }

    const kind: LaunchKind = body.kind || 'template';
    const name = String(body.name || '').trim();
    const ticker = String(body.ticker || '').trim().toUpperCase();
    const description = String(body.description || '').trim();
    const imageDataUrl = String(body.imageDataUrl || '');

    if (!name || name.length > 32) return NextResponse.json({ error: 'Give the coin a name.' }, { status: 400 });
    if (!/^[A-Z0-9]{2,10}$/.test(ticker)) return NextResponse.json({ error: 'Tickers need 2 to 10 letters and numbers.' }, { status: 400 });
    if (!imageDataUrl.startsWith('data:image/')) return NextResponse.json({ error: 'Add a picture for the coin.' }, { status: 400 });

    const modErr = moderateSubmissionText(`${name} ${ticker} ${description}`);
    if (modErr) return NextResponse.json({ error: modErr }, { status: 400 });

    if (kind === 'template') {
      const maxFree = Number(process.env.MAX_FREE_TEMPLATE_LAUNCHES_PER_DAY) || 3;
      if (countWalletFreeLaunchesToday(wallet) >= maxFree) {
        return NextResponse.json({ error: `Limit of ${maxFree} free template launches per wallet per day reached.` }, { status: 429 });
      }
    }

    if (kind === 'own') {
      const scan = scanGameHtml(String(body.ownHtml || ''));
      if (!scan.ok) {
        return NextResponse.json({ error: 'Fix the game file issues before launching.', problems: scan.problems }, { status: 400 });
      }
    }

    const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin;
    const { metadataUri, imageHttpUrl } = await uploadPumpMetadataToIpfs({
      name,
      ticker,
      description,
      imageDataUrl,
      websiteUrl: siteOrigin
    });

    const { mint, transactionBase64 } = await buildPumpFunCreateTransaction({
      creatorWallet: wallet,
      name,
      ticker,
      metadataUri,
      initialBuySol: Math.max(0, Number(body.initialBuySol) || 0)
    });

    return NextResponse.json({
      ok: true,
      mint,
      transactionBase64,
      imageHttpUrl,
      treasuryWallet: getTreasuryPublicKey().toBase58()
    });
  }

  if (step === 'finalize-launch') {
    if (!wallet) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    const kind: LaunchKind = body.kind || 'template';
    const mint = String(body.mint || '').trim();
    const name = String(body.name || '').trim();
    const ticker = String(body.ticker || '').trim().toUpperCase();
    const description = String(body.description || '').trim();
    const imageUrl = String(body.imageHttpUrl || body.imageDataUrl || '');

    if (!mint || !name || !ticker) {
      return NextResponse.json({ error: 'Missing launched coin metadata.' }, { status: 400 });
    }

    let htmlContent = '';
    let buildTitle = 'First version';
    let buildSummary = '';
    let startedFrom: string | null = null;
    let templateId: TemplateId | null = null;
    let aiModel = String(body.aiModel || 'claude-opus-5-5');

    if (kind === 'template') {
      const tpl = getTemplateById(body.template);
      templateId = tpl.id;
      htmlContent = tpl.buildHtml({ name, ticker, imageUrl });
      startedFrom = `${tpl.name} by ${tpl.author} (${tpl.license} licence)`;
      buildSummary = `Started from ${tpl.name} (${tpl.license}). Coin picture and $${ticker} injected.`;
    } else if (kind === 'custom') {
      const order = getCustomOrder(String(body.orderId || ''));
      if (!order || !order.previewHtml) {
        return NextResponse.json({ error: 'Completed custom game build not found.' }, { status: 400 });
      }
      htmlContent = order.previewHtml;
      buildTitle = order.buildTitle || 'First version';
      buildSummary = order.buildSummary || `Custom game built for $${ticker}.`;
      aiModel = order.aiModel;
      order.status = 'launched';
      saveCustomOrder(order);
    } else {
      htmlContent = String(body.ownHtml || '');
      const scan = scanGameHtml(htmlContent);
      if (!scan.ok) return NextResponse.json({ error: 'Invalid game HTML.', problems: scan.problems }, { status: 400 });
      buildSummary = 'Creator-uploaded HTML5 game running in a sealed frame.';
    }

    const summary = registerLaunchedCoin({
      mint,
      name,
      ticker,
      description,
      imageUrl,
      kind,
      template: templateId,
      aiModel,
      creatorWallet: wallet,
      gameLink: body.gameLink ? String(body.gameLink).trim() : null,
      htmlContent,
      buildTitle,
      buildSummary,
      startedFrom
    });

    return NextResponse.json({ ok: true, coin: summary });
  }

  return NextResponse.json({ error: 'Unknown launch step.' }, { status: 400 });
}
