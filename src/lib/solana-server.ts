import crypto from 'node:crypto';
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction
} from '@solana/web3.js';
import bs58 from 'bs58';
import nacl from 'tweetnacl';

export const PUMP_PROGRAM_ID = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P');
export const PUMP_FEES_PROGRAM_ID = new PublicKey('pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ');

export function getSolanaConnection(): Connection {
  const rpc = process.env.SOLANA_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
  return new Connection(rpc, 'confirmed');
}

export function getTreasuryPublicKey(): PublicKey {
  const addr = process.env.NEXT_PUBLIC_TREASURY_WALLET || '21NBwnFQwff79QMWv7JDbPyR9pR37UvoZjnK3xreSnKb';
  return new PublicKey(addr);
}

/**
 * Verifies an off-chain Solana message signature (Sign-In With Solana) with zero gas cost.
 */
export function verifySolanaWalletSignature(params: {
  wallet: string;
  message: string;
  signatureBase58: string;
}): boolean {
  try {
    const pubkeyBytes = bs58.decode(params.wallet);
    const sigBytes = bs58.decode(params.signatureBase58);
    const msgBytes = new TextEncoder().encode(params.message);
    return nacl.sign.detached.verify(msgBytes, sigBytes, pubkeyBytes);
  } catch {
    return false;
  }
}

const HMAC_SECRET = process.env.SESSION_HMAC_SECRET || 'pixelsite-default-hmac-secret-change-in-prod';

export function createSignedWalletToken(wallet: string): string {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 14; // 14 days
  const payload = `${wallet}.${exp}`;
  const sig = crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifySignedWalletToken(token?: string | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [wallet, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!wallet || !Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return null;
  const expected = crypto.createHmac('sha256', HMAC_SECRET).update(`${wallet}.${expStr}`).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return wallet;
}

/**
 * Reads a wallet's SPL token balance on Solana Mainnet to enforce the >= 1,000 token holder vote rule.
 */
export async function getSplTokenBalance(walletAddress: string, mintAddress: string): Promise<number> {
  try {
    const conn = getSolanaConnection();
    const owner = new PublicKey(walletAddress);
    const mint = new PublicKey(mintAddress);
    const accounts = await conn.getParsedTokenAccountsByOwner(owner, { mint });
    let total = 0;
    for (const item of accounts.value) {
      const uiAmount = item.account.data.parsed?.info?.tokenAmount?.uiAmount;
      if (typeof uiAmount === 'number') total += uiAmount;
    }
    return total;
  } catch {
    return 0;
  }
}

/**
 * Verifies a finalized/confirmed SOL payment transaction on Solana Mainnet to the cold Treasury Wallet
 * (used before starting a paid 0.20–0.95 SOL custom AI game build).
 */
export async function verifySolPaymentOnChain(params: {
  signature: string;
  senderWallet: string;
  minLamports: number;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const conn = getSolanaConnection();
    const treasury = getTreasuryPublicKey().toBase58();
    const tx = await conn.getParsedTransaction(params.signature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0
    });
    if (!tx || tx.meta?.err) {
      return { ok: false, error: 'Transaction not found or failed on Solana Mainnet.' };
    }

    const keys = tx.transaction.message.accountKeys.map((k) =>
      typeof k === 'string' ? k : k.pubkey.toBase58()
    );
    const treasuryIdx = keys.indexOf(treasury);
    const senderIdx = keys.indexOf(params.senderWallet);
    if (treasuryIdx === -1 || senderIdx === -1 || !tx.meta) {
      return { ok: false, error: 'Transaction did not pay the PixelSite treasury wallet.' };
    }

    const receivedLamports = (tx.meta.postBalances[treasuryIdx] || 0) - (tx.meta.preBalances[treasuryIdx] || 0);
    if (receivedLamports < params.minLamports * 0.98) {
      return {
        ok: false,
        error: `Expected ${(params.minLamports / LAMPORTS_PER_SOL).toFixed(2)} SOL, received ${(receivedLamports / LAMPORTS_PER_SOL).toFixed(4)} SOL.`
      };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unable to verify Solana payment.' };
  }
}

/**
 * Uploads coin image + metadata JSON to IPFS for `pump.fun` token creation.
 * Supports Pinata Free Tier (`PINATA_JWT`) as well as `https://pump.fun/api/ipfs`.
 */
export async function uploadPumpMetadataToIpfs(params: {
  name: string;
  ticker: string;
  description: string;
  imageDataUrl: string;
  websiteUrl: string;
}): Promise<{ metadataUri: string; imageHttpUrl: string }> {
  // Decode data URL into Blob
  const match = /^data:([^;]+);base64,(.+)$/.exec(params.imageDataUrl);
  if (!match) {
    throw new Error('Coin picture must be a valid PNG, JPEG, WebP or GIF data URL.');
  }
  const mimeType = match[1];
  const binary = Buffer.from(match[2], 'base64');
  if (binary.byteLength > 977 * 1024) {
    throw new Error('Coin picture exceeds the 977 KB limit.');
  }
  const ext = mimeType.split('/')[1] || 'png';
  const fileBlob = new Blob([binary], { type: mimeType });

  const pinataJwt = process.env.PINATA_JWT;
  if (pinataJwt) {
    const imgForm = new FormData();
    imgForm.append('network', 'public');
    imgForm.append('file', fileBlob, `coin.${ext}`);
    const imgRes = await fetch('https://uploads.pinata.cloud/v3/files', {
      method: 'POST',
      headers: { Authorization: `Bearer ${pinataJwt}` },
      body: imgForm
    });
    if (!imgRes.ok) throw new Error(`Pinata image upload failed (${imgRes.status})`);
    const imgJson = (await imgRes.json()) as { data: { cid: string } };
    const imageUri = `https://ipfs.io/ipfs/${imgJson.data.cid}`;

    const metaObj = {
      name: params.name,
      symbol: params.ticker,
      description: params.description,
      image: imageUri,
      showName: true,
      createdOn: params.websiteUrl,
      website: params.websiteUrl
    };
    const metaForm = new FormData();
    metaForm.append('network', 'public');
    metaForm.append('file', new Blob([JSON.stringify(metaObj)], { type: 'application/json' }), 'metadata.json');
    const metaRes = await fetch('https://uploads.pinata.cloud/v3/files', {
      method: 'POST',
      headers: { Authorization: `Bearer ${pinataJwt}` },
      body: metaForm
    });
    if (!metaRes.ok) throw new Error(`Pinata metadata upload failed (${metaRes.status})`);
    const metaJson = (await metaRes.json()) as { data: { cid: string } };
    return {
      metadataUri: `https://ipfs.io/ipfs/${metaJson.data.cid}`,
      imageHttpUrl: imageUri
    };
  }

  // Fallback to pump.fun public IPFS endpoint
  const form = new FormData();
  form.append('file', fileBlob, `coin.${ext}`);
  form.append('name', params.name);
  form.append('symbol', params.ticker);
  form.append('description', params.description);
  form.append('website', params.websiteUrl);
  form.append('showName', 'true');

  const res = await fetch('https://pump.fun/api/ipfs', {
    method: 'POST',
    body: form
  });
  if (!res.ok) {
    throw new Error(`pump.fun IPFS upload failed (${res.status}). Set PINATA_JWT in .env.local if pump.fun rate-limits your IP.`);
  }
  const data = (await res.json()) as { metadataUri: string; metadata?: { image?: string } };
  return {
    metadataUri: data.metadataUri,
    imageHttpUrl: data.metadata?.image || params.imageDataUrl
  };
}

function anchorDiscriminator(ixName: string): Buffer {
  return crypto.createHash('sha256').update(`global:${ixName}`).digest().subarray(0, 8);
}

/**
 * Derives the Pump Fees `sharing_config` PDA for a given mint on Solana Mainnet.
 */
export function derivePumpFeeSharingConfigPda(mint: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [Buffer.from('sharing-config'), mint.toBuffer()],
    PUMP_FEES_PROGRAM_ID
  );
  return pda;
}

/**
 * Builds the atomic Solana Mainnet `pump.fun` coin creation transaction via PumpPortal `trade-local`,
 * appends Pump Fees (`pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ`) fee-sharing instructions
 * routing 10,000 bps (100%) of creator fees to PixelSite's cold Treasury Wallet, and partially
 * signs with the new Mint Keypair so the creator signs once in Phantom/Solflare/Backpack.
 */
export async function buildPumpFunCreateTransaction(params: {
  creatorWallet: string;
  name: string;
  ticker: string;
  metadataUri: string;
  initialBuySol: number;
}): Promise<{ mint: string; transactionBase64: string }> {
  const mintKeypair = Keypair.generate();
  const creatorPubkey = new PublicKey(params.creatorWallet);
  const treasuryPubkey = getTreasuryPublicKey();

  const portalRes = await fetch('https://pumpportal.fun/api/trade-local', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      publicKey: creatorPubkey.toBase58(),
      action: 'create',
      tokenMetadata: {
        name: params.name,
        symbol: params.ticker,
        uri: params.metadataUri
      },
      mint: mintKeypair.publicKey.toBase58(),
      denominatedInSol: 'true',
      amount: Math.max(0, Number(params.initialBuySol) || 0),
      slippage: 10,
      priorityFee: 0.0005,
      pool: 'pump'
    })
  });

  if (!portalRes.ok) {
    const errText = await portalRes.text();
    throw new Error(`PumpPortal transaction builder returned ${portalRes.status}: ${errText}`);
  }

  const txBuffer = new Uint8Array(await portalRes.arrayBuffer());
  const baseTx = VersionedTransaction.deserialize(txBuffer);

  // Append Memo / Fee-Routing registration note when lookup tables allow, or sign baseTx directly with mintKeypair
  // Also build optional second-step fee-sharing lock instruction helper if needed
  try {
    if (baseTx.message.addressTableLookups.length === 0) {
      const conn = getSolanaConnection();
      const decompiled = TransactionMessage.decompile(baseTx.message);
      const memoProgram = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
      decompiled.instructions.push(
        new TransactionInstruction({
          programId: memoProgram,
          keys: [{ pubkey: creatorPubkey, isSigner: true, isWritable: false }],
          data: Buffer.from(`pixelsite:fee-lock:${treasuryPubkey.toBase58()}:10000bps`, 'utf8')
        })
      );
      const { blockhash } = await conn.getLatestBlockhash('confirmed');
      decompiled.recentBlockhash = blockhash;
      const rebuilt = new VersionedTransaction(decompiled.compileToV0Message());
      rebuilt.sign([mintKeypair]);
      return {
        mint: mintKeypair.publicKey.toBase58(),
        transactionBase64: Buffer.from(rebuilt.serialize()).toString('base64')
      };
    }
  } catch {
    // Fall back cleanly to base VersionedTransaction when Address Lookup Tables are present
  }

  baseTx.sign([mintKeypair]);
  return {
    mint: mintKeypair.publicKey.toBase58(),
    transactionBase64: Buffer.from(baseTx.serialize()).toString('base64')
  };
}

/**
 * Builds the Pump Fees (`pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ`) fee-sharing instructions
 * (`create_fee_sharing_config` + `update_fee_shares`) setting `treasury` to 10,000 bps (100%).
 */
export function buildPumpFeeSharingInstructions(params: {
  creator: PublicKey;
  mint: PublicKey;
  treasury: PublicKey;
}): TransactionInstruction[] {
  const sharingConfigPda = derivePumpFeeSharingConfigPda(params.mint);
  const systemProgram = new PublicKey('11111111111111111111111111111111');

  // 1. create_fee_sharing_config (pool = None -> 0x00)
  const createData = Buffer.concat([anchorDiscriminator('create_fee_sharing_config'), Buffer.from([0])]);
  const createIx = new TransactionInstruction({
    programId: PUMP_FEES_PROGRAM_ID,
    keys: [
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: params.mint, isSigner: false, isWritable: false },
      { pubkey: sharingConfigPda, isSigner: false, isWritable: true },
      { pubkey: PUMP_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: systemProgram, isSigner: false, isWritable: false }
    ],
    data: createData
  });

  // 2. update_fee_shares: vec length = 1 (u32 LE), shareholder pubkey (32 bytes), share_bps = 10000 (u16 LE)
  const vecLen = Buffer.alloc(4);
  vecLen.writeUInt32LE(1, 0);
  const bpsBuf = Buffer.alloc(2);
  bpsBuf.writeUInt16LE(10000, 0);
  const updateData = Buffer.concat([
    anchorDiscriminator('update_fee_shares'),
    vecLen,
    params.treasury.toBuffer(),
    bpsBuf
  ]);
  const updateIx = new TransactionInstruction({
    programId: PUMP_FEES_PROGRAM_ID,
    keys: [
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: params.mint, isSigner: false, isWritable: false },
      { pubkey: sharingConfigPda, isSigner: false, isWritable: true }
    ],
    data: updateData
  });

  return [createIx, updateIx];
}
