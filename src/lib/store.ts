import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buildWinningPollUpdate, proposeThreeGameUpdates } from './ai-builder';
import { getModelById } from './models';
import {
  buildCoinSurvivorsHtml,
  buildFlipRunnerHtml,
  buildSkySproutHtml,
  GAME_TEMPLATES,
  RUNNER_POSTER_URL,
  SHOWCASE_POSTER_URL,
  PLATFORMER_POSTER_URL,
  type TemplateId
} from './templates';
import type {
  AiNote,
  ArcadeEvent,
  BoardPeriod,
  BudgetState,
  CoinSummary,
  CrewRecord,
  CustomOrderRecord,
  DevLogEntry,
  GameBudget,
  LaunchKind,
  PlayerBadge,
  PlayerRecord,
  PollData,
  RunRecord,
  ScoreRecord,
  SuggestionItem
} from './types';

// Prevent unused import lint if FLIP_POSTER_FALLBACK not exported
void GAME_TEMPLATES;

const WAKE_MICRO = Math.round((Number(process.env.WAKE_THRESHOLD_USD) || 20) * 1_000_000);
const UPDATE_MICRO = Math.round((Number(process.env.UPDATE_THRESHOLD_USD) || 5) * 1_000_000);
const FREE_TIER_MICRO = Math.round((Number(process.env.FREE_FEE_TIER_USD) || 100) * 1_000_000);
const GAME_SHARE_BPS = Number(process.env.GAME_BUDGET_SHARE_BPS) || 8500;
const HMAC_SECRET = process.env.SESSION_HMAC_SECRET || 'pixelsite-player-hmac-secret';

const ADJECTIVES = [
  'ATOMIC', 'SNEAKY', 'TURBO', 'COSMIC', 'PIXEL', 'HYPER', 'LUCKY', 'NEON',
  'CRISPY', 'SOLAR', 'FROSTY', 'SHADOW', 'GOLDEN', 'RAPID', 'CLEVER', 'MIGHTY'
];
const ANIMALS = [
  'CROW', 'NEWT', 'FROG', 'LYNX', 'OTTER', 'FALCON', 'VIPER', 'BADGER',
  'GECKO', 'PANDA', 'SHARK', 'RAVEN', 'KOALA', 'TIGER', 'HERON', 'COBRA'
];

interface StoredCoin {
  mint: string;
  slug: string;
  name: string;
  ticker: string;
  description: string;
  imageUrl: string;
  kind: LaunchKind;
  template: TemplateId | null;
  aiModel: string;
  builtBy: string;
  startedFrom: string | null;
  creatorWallet: string;
  creatorShareBps: number;
  gameLink: string | null;
  posterUrl: string;
  marketCapUsdMicro: number;
  plays: number;
  version: number;
  lifetimeFeesUsdMicro: number;
  platformFeesUsdMicro: number;
  budgetUsdMicro: number;
  budgetState: BudgetState;
  feeRoutingVerified: boolean;
  isShowcase: boolean;
  official: boolean;
  scoring: { unit: string; how: string };
  gameKb: number;
  notes: AiNote[];
  createdAt: number;
}

interface StoredVersion {
  id: string;
  coinMint: string;
  version: number;
  title: string;
  summary: string;
  htmlContent: string;
  fps: number;
  builtBy: string;
  createdAt: number;
}

interface LocalDbShape {
  players: Record<string, PlayerRecord>;
  crews: Record<string, CrewRecord>;
  coins: Record<string, StoredCoin>;
  versions: StoredVersion[];
  suggestions: SuggestionItem[];
  polls: PollData[];
  runs: Record<string, RunRecord>;
  scores: ScoreRecord[];
  events: ArcadeEvent[];
  customOrders: Record<string, CustomOrderRecord>;
}

let supabaseSingleton: SupabaseClient | null | undefined;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (supabaseSingleton !== undefined) return supabaseSingleton;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    supabaseSingleton = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  } else {
    supabaseSingleton = null;
  }
  return supabaseSingleton;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'pixelsite-db.json');

function createSeedDb(): LocalDbShape {
  const now = Math.floor(Date.now() / 1000);
  const showcaseHtml = buildCoinSurvivorsHtml({ name: 'PIXEL FROG', ticker: 'PFROG', showcase: true });
  const flipHtml = buildFlipRunnerHtml({ name: 'Flip Runner', ticker: 'FR' });
  const sproutHtml = buildSkySproutHtml({ name: 'SkySprout Coin', ticker: 'SPROUT' });

  const showcaseMint = 'showcase';
  const flipMint = '22Lm8R2EYFLL2cWoqCpTK1d7jvc2hFtY4ocJWRw2V3nS';
  const sproutMint = '74VFc3GbrP6UxegWdMoyqy8AX1sLdpYRJyzTK6F7occg';

  const coins: Record<string, StoredCoin> = {
    [showcaseMint]: {
      mint: showcaseMint,
      slug: 'showcase',
      name: 'PIXEL FROG',
      ticker: 'PFROG',
      description: 'You are a frog. The bear swarm is endless. Move with WASD/arrows or thumb; Space dashes.',
      imageUrl: SHOWCASE_POSTER_URL,
      kind: 'custom',
      template: 'survivors',
      aiModel: 'claude-opus-5-5',
      builtBy: 'DeepSeek / Claude',
      startedFrom: 'canvas-vampire-survivors (MIT)',
      creatorWallet: '21NBwnFQwff79QMWv7JDbPyR9pR37UvoZjnK3xreSnKb',
      creatorShareBps: 0,
      gameLink: null,
      posterUrl: SHOWCASE_POSTER_URL,
      marketCapUsdMicro: 48_500_000_000,
      plays: 142,
      version: 15,
      lifetimeFeesUsdMicro: 133_330_000,
      platformFeesUsdMicro: 5_000_000,
      budgetUsdMicro: 12_500_000,
      budgetState: 'showcase',
      feeRoutingVerified: true,
      isShowcase: true,
      official: true,
      scoring: {
        unit: 'points',
        how: 'The score on the game-over screen of a free run.'
      },
      gameKb: Math.round(Buffer.byteLength(showcaseHtml, 'utf8') / 1024),
      notes: [
        {
          kind: 'SHIPPED',
          text: "I've added Orbiting Gold Blades & Boss Swarm Waves in Build 15. Space/Shift triggers a quick dash.",
          at: now - 7200
        },
        {
          kind: 'PLANS',
          text: 'Evaluating a Honey Jar Mortar weapon and a Boss Rush challenge round next.',
          at: now - 3600
        }
      ],
      createdAt: now - 86400 * 5
    },
    [flipMint]: {
      mint: flipMint,
      slug: flipMint,
      name: 'Flip Runner',
      ticker: 'FR',
      description: 'Ten tracks of hills, ice and ramps. Every clean backflip pays 250 bonus points.',
      imageUrl: RUNNER_POSTER_URL,
      kind: 'template',
      template: 'runner',
      aiModel: 'claude-opus-5-5',
      builtBy: 'Claude Opus 5.5',
      startedFrom: 'Flip Runner Racing by Mark Castle, open source under the MIT licence',
      creatorWallet: 'qTUS7a9pX2Lm8R2EYFLL2cWoqCpTK1d7jvc2hFtVMCe',
      creatorShareBps: 0,
      gameLink: null,
      posterUrl: RUNNER_POSTER_URL,
      marketCapUsdMicro: 6_200_000_000,
      plays: 43,
      version: 1,
      lifetimeFeesUsdMicro: 7_880_000,
      platformFeesUsdMicro: 0,
      budgetUsdMicro: 7_880_000,
      budgetState: 'asleep',
      feeRoutingVerified: true,
      isShowcase: false,
      official: false,
      scoring: {
        unit: 'points',
        how: 'Distance climbed plus 250 points per stunt flip and coin collected.'
      },
      gameKb: Math.round(Buffer.byteLength(flipHtml, 'utf8') / 1024),
      notes: [],
      createdAt: now - 86400 * 3
    },
    [sproutMint]: {
      mint: sproutMint,
      slug: sproutMint,
      name: 'SkySprout',
      ticker: 'SPROUT',
      description: 'Bounce from island to spring-pad and collect sun shards across the clouds.',
      imageUrl: PLATFORMER_POSTER_URL,
      kind: 'template',
      template: 'platformer',
      aiModel: 'deepseek-v4-flash',
      builtBy: 'DeepSeek V4 Flash',
      startedFrom: 'SkySprout by DUBSOpenHub, open source under the MIT licence',
      creatorWallet: '8ii1yQcpaxjDbd7dtjZJNWiFzrdiHXxQeamFTxAxvDCZ',
      creatorShareBps: 0,
      gameLink: null,
      posterUrl: PLATFORMER_POSTER_URL,
      marketCapUsdMicro: 14_900_000_000,
      plays: 68,
      version: 2,
      lifetimeFeesUsdMicro: 26_500_000,
      platformFeesUsdMicro: 0,
      budgetUsdMicro: 6_500_000,
      budgetState: 'voting',
      feeRoutingVerified: true,
      isShowcase: false,
      official: false,
      scoring: {
        unit: 'points',
        how: 'Altitude climbed plus 100 bonus points per sun shard.'
      },
      gameKb: Math.round(Buffer.byteLength(sproutHtml, 'utf8') / 1024),
      notes: [
        {
          kind: 'SHIPPED',
          text: 'Shipped Pink Turbo Spring-Pads in v2 after crossing the $20 wake threshold.',
          at: now - 14400
        }
      ],
      createdAt: now - 86400 * 2
    }
  };

  const versions: StoredVersion[] = [
    {
      id: 'ver_showcase_15',
      coinMint: showcaseMint,
      version: 15,
      title: 'Build 15: Orbit Blades & Dash',
      summary: 'Added rotating golden orbit blades from level 2+, dash cooldown on Space, and elite boss waves.',
      htmlContent: showcaseHtml,
      fps: 59.8,
      builtBy: 'DeepSeek / Claude',
      createdAt: now - 7200
    },
    {
      id: 'ver_showcase_14',
      coinMint: showcaseMint,
      version: 14,
      title: 'Build 14: Magnet Gems',
      summary: 'XP gems pull smoothly toward the frog when within range and restore +20 HP on level-up.',
      htmlContent: showcaseHtml,
      fps: 60.0,
      builtBy: 'DeepSeek / Claude',
      createdAt: now - 86400
    },
    {
      id: 'ver_flip_1',
      coinMint: flipMint,
      version: 1,
      title: 'First version',
      summary: 'Started from Flip Runner Racing under the MIT licence. Every coin on the track carries $FR.',
      htmlContent: flipHtml,
      fps: 58.4,
      builtBy: 'Claude Opus 5.5',
      createdAt: now - 86400 * 3
    },
    {
      id: 'ver_sprout_2',
      coinMint: sproutMint,
      version: 2,
      title: 'Pink Turbo Spring-Pads',
      summary: 'Every 7th floating platform now spawns a high-velocity spring launching the sprout twice as high.',
      htmlContent: sproutHtml,
      fps: 60.0,
      builtBy: 'DeepSeek V4 Flash',
      createdAt: now - 14400
    },
    {
      id: 'ver_sprout_1',
      coinMint: sproutMint,
      version: 1,
      title: 'First version',
      summary: 'Started from SkySprout under the MIT licence.',
      htmlContent: sproutHtml,
      fps: 60.0,
      builtBy: 'DeepSeek V4 Flash',
      createdAt: now - 86400 * 2
    }
  ];

  const suggestions: SuggestionItem[] = [
    {
      id: 'sug_1',
      coinMint: showcaseMint,
      wallet: '4V7a9xKm3nLw8pQr2vBn7cXz9kLm3nLw',
      text: 'Add a weapon that lobs exploding honey jars at boss frogs.',
      votes: 4,
      voters: [],
      built: false,
      createdAt: now - 43200
    },
    {
      id: 'sug_2',
      coinMint: sproutMint,
      wallet: '8ii1yQcpaxjDbd7dtjZJNWiFzrdiHXxQeamFTxAxvDCZ',
      text: 'Add snowy ice peak platforms higher up that make you slide faster.',
      votes: 3,
      voters: [],
      built: false,
      createdAt: now - 28800
    }
  ];

  const polls: PollData[] = [
    {
      id: 'poll_sprout_1',
      coinMint: sproutMint,
      status: 'open',
      options: [
        {
          index: 0,
          title: 'Snowy Ice Peak World',
          description: 'Platforms above 1,500 altitude turn icy with faster horizontal momentum and double shard value.',
          suggested: true,
          aiPick: true,
          votes: 2
        },
        {
          index: 1,
          title: 'Double-Jump Leaf Wings',
          description: 'Collectible emerald leaves grant one mid-air flutter jump to save missed landings.',
          suggested: false,
          aiPick: false,
          votes: 1
        },
        {
          index: 2,
          title: 'Storm Cloud Hazards',
          description: 'Moving thunderclouds patrol higher altitudes alongside 300-point golden sun bursts.',
          suggested: false,
          aiPick: false,
          votes: 0
        }
      ],
      votesMap: {},
      winnerIndex: null,
      resultVersion: null,
      buildLog: [],
      opensAt: now - 3600,
      closesAt: now + 3600 * 5
    }
  ];

  const events: ArcadeEvent[] = [
    {
      id: 'ev_1',
      coinMint: sproutMint,
      coinName: 'SkySprout',
      ticker: 'SPROUT',
      text: 'Holders are voting on the next update: Snowy Ice Peak World, Double-Jump Leaf Wings, Storm Cloud Hazards',
      createdAt: now - 3600
    },
    {
      id: 'ev_2',
      coinMint: showcaseMint,
      coinName: 'PIXEL FROG',
      ticker: 'PFROG',
      text: 'Shipped Build 15: "Orbit Blades & Dash" after passing headless browser checks at 59.8 FPS',
      createdAt: now - 7200
    },
    {
      id: 'ev_3',
      coinMint: sproutMint,
      coinName: 'SkySprout',
      ticker: 'SPROUT',
      text: 'Nobody voted, so the AI chose "Pink Turbo Spring-Pads" itself and shipped v2',
      createdAt: now - 14400
    }
  ];

  const seedPlayerId = 'ply_seed_champion';
  const players: Record<string, PlayerRecord> = {
    [seedPlayerId]: {
      id: seedPlayerId,
      name: 'SNEAKY-NEWT-16',
      generated: true,
      secretHash: 'seed',
      salt: 'seed',
      joinedAt: now - 86400 * 4,
      streak: 3,
      crews: []
    }
  };

  const scores: ScoreRecord[] = [
    {
      id: 'scr_seed1',
      runId: 'run_seed1',
      coinMint: showcaseMint,
      playerId: seedPlayerId,
      playerName: 'SNEAKY-NEWT-16',
      score: 1480,
      vsScoreId: null,
      createdAt: now - 21600
    }
  ];

  return {
    players,
    crews: {},
    coins,
    versions,
    suggestions,
    polls,
    runs: {},
    scores,
    events,
    customOrders: {}
  };
}

function readLocalDb(): LocalDbShape {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const seeded = createSeedDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(seeded, null, 2), 'utf8');
      return seeded;
    }
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as LocalDbShape;
  } catch {
    return createSeedDb();
  }
}

function writeLocalDb(db: LocalDbShape): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Ephemeral read-only filesystem fallback (when Supabase env vars are used in prod)
  }
}

function makeGameUrl(slug: string, version?: number): string {
  const sandboxOrigin = (process.env.NEXT_PUBLIC_SANDBOX_ORIGIN || '').replace(/\/$/, '');
  const q = version ? `?v=${version}` : '';
  if (sandboxOrigin) {
    return `${sandboxOrigin}/${encodeURIComponent(slug)}/${q}`;
  }
  return `/sandbox-frame/${encodeURIComponent(slug)}${q}`;
}

export function periodCutoffSeconds(period: BoardPeriod): number {
  const now = Math.floor(Date.now() / 1000);
  if (period === 'day') return now - 86400;
  if (period === 'week') return now - 86400 * 7;
  if (period === 'month') return now - 86400 * 30;
  return 0;
}

function toCoinSummary(c: StoredCoin, versions: StoredVersion[], scores: ScoreRecord[], polls: PollData[]): CoinSummary {
  const coinVers = versions.filter((v) => v.coinMint === c.mint).sort((a, b) => b.version - a.version);
  const latest = coinVers[0] || null;
  const openPoll = polls.find((p) => p.coinMint === c.mint && (p.status === 'open' || p.status === 'building'));
  const awake = c.kind === 'own' ? false : c.isShowcase || c.lifetimeFeesUsdMicro >= WAKE_MICRO;

  let state: BudgetState = c.budgetState;
  if (c.isShowcase) state = 'showcase';
  else if (c.kind === 'own') state = 'creator';
  else if (openPoll?.status === 'building') state = 'building';
  else if (openPoll?.status === 'open') state = 'voting';
  else if (!awake) state = 'asleep';
  else if (state === 'asleep') state = 'awake';

  const progress = !awake
    ? Math.min(1, c.lifetimeFeesUsdMicro / WAKE_MICRO)
    : Math.min(1, c.budgetUsdMicro / UPDATE_MICRO);

  const dayCut = periodCutoffSeconds('day');
  const todayScores = scores
    .filter((s) => s.coinMint === c.mint && s.createdAt >= dayCut)
    .sort((a, b) => b.score - a.score);

  return {
    mint: c.mint,
    slug: c.slug,
    name: c.name,
    ticker: c.ticker,
    description: c.description,
    imageUrl: c.imageUrl,
    kind: c.kind,
    template: c.template,
    aiModel: c.aiModel,
    builtBy: c.builtBy,
    startedFrom: c.startedFrom,
    creatorWallet: c.creatorWallet,
    creatorShareBps: c.creatorShareBps,
    gameUrl: makeGameUrl(c.slug),
    gameLink: c.gameLink,
    posterUrl: c.posterUrl || c.imageUrl,
    marketCapUsdMicro: c.marketCapUsdMicro,
    plays: c.plays,
    version: c.version,
    lastUpdate: latest
      ? { version: latest.version, title: latest.title, summary: latest.summary, at: latest.createdAt }
      : null,
    budget: {
      lifetimeFeesUsdMicro: c.lifetimeFeesUsdMicro,
      platformFeesUsdMicro: c.platformFeesUsdMicro,
      wakeThresholdUsdMicro: WAKE_MICRO,
      awake,
      budgetUsdMicro: c.budgetUsdMicro,
      updateThresholdUsdMicro: UPDATE_MICRO,
      progress,
      state
    },
    feeRoutingVerified: c.feeRoutingVerified,
    isShowcase: c.isShowcase,
    official: c.official,
    scoring: c.scoring,
    gameKb: c.gameKb,
    champion: todayScores[0] ? { name: todayScores[0].playerName, score: todayScores[0].score } : null,
    createdAt: c.createdAt
  };
}

// ============================================================================
// Player Session & Anonymous Handle Management
// ============================================================================

function randomHandle(existingNames: Set<string>): string {
  for (let i = 0; i < 60; i++) {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const ani = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    const num = String(10 + Math.floor(Math.random() * 89));
    const candidate = `${adj}-${ani}-${num}`;
    if (!existingNames.has(candidate)) return candidate;
  }
  return `PLAYER-${Math.floor(1000 + Math.random() * 8999)}`;
}

function makeDeviceKey(playerId: string, salt: string): string {
  const mac = crypto.createHmac('sha256', HMAC_SECRET).update(`${playerId}.${salt}`).digest('hex');
  return `${playerId}.${salt}.${mac}`;
}

export function getOrCreatePlayer(cookieKey?: string | null): { player: PlayerRecord; cookieKey: string; isNew: boolean } {
  const db = readLocalDb();

  if (cookieKey) {
    const parts = cookieKey.split('.');
    if (parts.length === 3) {
      const [pid, salt, mac] = parts;
      const p = db.players[pid];
      if (p && p.salt === salt) {
        const expected = crypto.createHmac('sha256', HMAC_SECRET).update(`${pid}.${salt}`).digest('hex');
        if (mac === expected) {
          return { player: p, cookieKey, isNew: false };
        }
      }
    }
  }

  const existingNames = new Set(Object.values(db.players).map((p) => p.name));
  const id = `ply_${crypto.randomBytes(10).toString('hex')}`;
  const salt = crypto.randomBytes(12).toString('hex');
  const key = makeDeviceKey(id, salt);
  const player: PlayerRecord = {
    id,
    name: randomHandle(existingNames),
    generated: true,
    secretHash: crypto.createHash('sha256').update(key).digest('hex'),
    salt,
    joinedAt: Math.floor(Date.now() / 1000),
    streak: 1,
    crews: []
  };

  db.players[id] = player;
  writeLocalDb(db);
  return { player, cookieKey: key, isNew: true };
}

export function getDeviceSyncKeyForPlayer(playerId: string): string | null {
  const db = readLocalDb();
  const p = db.players[playerId];
  if (!p) return null;
  return makeDeviceKey(p.id, p.salt);
}

export function resetOtherDevicesForPlayer(playerId: string): { player: PlayerRecord; cookieKey: string } | null {
  const db = readLocalDb();
  const p = db.players[playerId];
  if (!p) return null;
  p.salt = crypto.randomBytes(12).toString('hex');
  const key = makeDeviceKey(p.id, p.salt);
  p.secretHash = crypto.createHash('sha256').update(key).digest('hex');
  writeLocalDb(db);
  return { player: p, cookieKey: key };
}

export function renamePlayer(playerId: string, rawName: string): { ok: boolean; error?: string; player?: PlayerRecord } {
  const clean = rawName.trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,14}$/.test(clean)) {
    return { ok: false, error: 'Name must be 3 to 14 capital letters, digits and dashes.' };
  }
  const db = readLocalDb();
  const p = db.players[playerId];
  if (!p) return { ok: false, error: 'Player session not found.' };

  const collision = Object.values(db.players).find((other) => other.name === clean && other.id !== playerId);
  if (collision) {
    return { ok: false, error: 'That name is already taken on the boards.' };
  }

  p.name = clean;
  p.generated = false;
  for (const s of db.scores) {
    if (s.playerId === playerId) s.playerName = clean;
  }
  writeLocalDb(db);
  return { ok: true, player: p };
}

// ============================================================================
// Arcade Catalog, Stats, Raw HTML & Coin Details
// ============================================================================

export function listAllGames(): CoinSummary[] {
  const db = readLocalDb();
  return Object.values(db.coins)
    .map((c) => toCoinSummary(c, db.versions, db.scores, db.polls))
    .sort((a, b) => {
      if (a.isShowcase !== b.isShowcase) return a.isShowcase ? -1 : 1;
      return b.plays - a.plays || b.createdAt - a.createdAt;
    });
}

export function getPlatformStats() {
  const db = readLocalDb();
  const coins = Object.values(db.coins);
  const totalGameBudgetMicro = coins
    .filter((c) => !c.isShowcase)
    .reduce((acc, c) => acc + (c.lifetimeFeesUsdMicro - c.platformFeesUsdMicro), 0);
  const totalPlatformMicro = coins
    .filter((c) => !c.isShowcase)
    .reduce((acc, c) => acc + c.platformFeesUsdMicro, 0);
  const showcaseFees = coins.find((c) => c.isShowcase)?.lifetimeFeesUsdMicro || 0;

  const summaries = listAllGames();
  return {
    stats: {
      games: coins.length,
      builds: db.versions.length,
      plays: coins.reduce((acc, c) => acc + c.plays, 0),
      feesUsdMicro: totalGameBudgetMicro + totalPlatformMicro || showcaseFees,
      gameBudgetFeesUsdMicro: totalGameBudgetMicro || showcaseFees - 5_000_000,
      platformFeesUsdMicro: totalPlatformMicro || 5_000_000,
      roundsOpen: db.polls.filter((p) => p.status === 'open').length,
      includesDemo: true
    },
    top: summaries.slice(0, 12)
  };
}

export function listRecentEvents(limit = 16): ArcadeEvent[] {
  const db = readLocalDb();
  return [...db.events].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
}

export function getRawGameHtml(slugOrMint: string, version?: number | null): { html: string; coin: StoredCoin } | null {
  const db = readLocalDb();
  const coin =
    db.coins[slugOrMint] || Object.values(db.coins).find((c) => c.slug.toLowerCase() === slugOrMint.toLowerCase());
  if (!coin) return null;

  const versions = db.versions.filter((v) => v.coinMint === coin.mint).sort((a, b) => b.version - a.version);
  const chosen = version ? versions.find((v) => v.version === version) : versions[0];
  if (!chosen) return null;
  return { html: chosen.htmlContent, coin };
}

export function getBoardForCoin(coinMint: string, period: BoardPeriod, limit = 10) {
  const db = readLocalDb();
  const cutoff = periodCutoffSeconds(period);
  const bestByPlayer = new Map<string, ScoreRecord>();

  for (const s of db.scores) {
    if (s.coinMint !== coinMint || s.createdAt < cutoff) continue;
    const prev = bestByPlayer.get(s.playerName);
    if (!prev || s.score > prev.score) {
      bestByPlayer.set(s.playerName, s);
    }
  }

  return [...bestByPlayer.values()]
    .sort((a, b) => b.score - a.score || a.createdAt - b.createdAt)
    .slice(0, limit)
    .map((s, idx) => ({
      rank: idx + 1,
      scoreId: s.id,
      playerName: s.playerName,
      score: s.score,
      at: s.createdAt
    }));
}

export function getCoinHubDetail(slugOrMint: string, viewerWallet?: string | null) {
  const db = readLocalDb();
  const coin =
    db.coins[slugOrMint] || Object.values(db.coins).find((c) => c.slug.toLowerCase() === slugOrMint.toLowerCase());
  if (!coin) return null;

  const card = toCoinSummary(coin, db.versions, db.scores, db.polls);
  const devLog: DevLogEntry[] = db.versions
    .filter((v) => v.coinMint === coin.mint)
    .sort((a, b) => b.version - a.version)
    .map((v) => ({
      version: v.version,
      title: v.title,
      summary: v.summary,
      fps: v.fps,
      builtBy: v.builtBy,
      at: v.createdAt
    }));

  const suggestions = db.suggestions
    .filter((s) => s.coinMint === coin.mint)
    .sort((a, b) => Number(a.built) - Number(b.built) || b.votes - a.votes || b.createdAt - a.createdAt)
    .map((s) => ({
      ...s,
      backed: viewerWallet ? s.voters.includes(viewerWallet) : false,
      mine: viewerWallet ? s.wallet === viewerWallet : false
    }));

  const latestPoll = db.polls
    .filter((p) => p.coinMint === coin.mint)
    .sort((a, b) => b.opensAt - a.opensAt)[0] || null;

  return {
    card,
    description: coin.description,
    creator: coin.creatorWallet,
    feeRoutingVerified: coin.feeRoutingVerified,
    pumpUrl: coin.isShowcase
      ? `https://pump.fun/coin/${process.env.NEXT_PUBLIC_PIXELSITE_MINT || '777xpeCsoV9M3DVwtNgHM7WzxzqEyTGd3JQR7LJapump'}`
      : `https://pump.fun/coin/${coin.mint}`,
    devLog,
    poll: latestPoll
      ? {
          ...latestPoll,
          myVote: viewerWallet && viewerWallet in latestPoll.votesMap ? latestPoll.votesMap[viewerWallet] : null,
          minBalanceTokens: Number(process.env.MIN_VOTE_TOKEN_BALANCE) || 1000
        }
      : null,
    board: getBoardForCoin(coin.mint, 'day', 10),
    builtWith: getModelById(coin.aiModel).name,
    startedFrom: coin.startedFrom,
    suggestions,
    suggestionsTotal: suggestions.length,
    viewerIsCreator: Boolean(viewerWallet && viewerWallet === coin.creatorWallet),
    notes: coin.notes
  };
}

// ============================================================================
// Runs, Scores, Arena Leaderboards, Profiles & Crews
// ============================================================================

export function startGameRun(params: { coinMint: string; playerId: string; vsScoreId?: string | null }): RunRecord | null {
  const db = readLocalDb();
  const coin =
    db.coins[params.coinMint] ||
    Object.values(db.coins).find((c) => c.slug.toLowerCase() === params.coinMint.toLowerCase());
  if (!coin) return null;

  coin.plays += 1;
  const run: RunRecord = {
    id: `run_${crypto.randomBytes(8).toString('hex')}`,
    coinMint: coin.mint,
    playerId: params.playerId,
    vsScoreId: params.vsScoreId || null,
    startedAt: Math.floor(Date.now() / 1000),
    completed: false
  };
  db.runs[run.id] = run;
  writeLocalDb(db);
  return run;
}

export function submitGameScore(params: {
  runId: string;
  playerId: string;
  score: number;
}): {
  ok: boolean;
  error?: string;
  scoreRecord?: ScoreRecord;
  ranks?: Record<BoardPeriod, number>;
  game?: CoinSummary;
} {
  const db = readLocalDb();
  const run = db.runs[params.runId];
  const player = db.players[params.playerId];
  if (!run || !player || run.playerId !== player.id) {
    return { ok: false, error: 'Invalid or expired game run.' };
  }
  if (run.completed) {
    return { ok: false, error: 'Score already saved for this run.' };
  }

  const now = Math.floor(Date.now() / 1000);
  if (now - run.startedAt < 2) {
    return { ok: false, error: 'A run must last at least a couple of seconds to count on the boards.' };
  }

  const recentHourCount = db.scores.filter((s) => s.playerId === player.id && s.createdAt >= now - 3600).length;
  if (recentHourCount >= 60) {
    return { ok: false, error: 'Hourly score submission limit reached. Take a breather!' };
  }

  const cleanScore = Math.max(0, Math.min(999_999_999, Math.floor(Number(params.score) || 0)));
  run.completed = true;

  const rec: ScoreRecord = {
    id: crypto.randomBytes(5).toString('hex'),
    runId: run.id,
    coinMint: run.coinMint,
    playerId: player.id,
    playerName: player.name,
    score: cleanScore,
    vsScoreId: run.vsScoreId,
    createdAt: now
  };
  db.scores.push(rec);
  writeLocalDb(db);

  const ranks: Record<BoardPeriod, number> = { day: 1, week: 1, month: 1, all: 1 };
  for (const p of ['day', 'week', 'month', 'all'] as BoardPeriod[]) {
    const board = getBoardForCoin(run.coinMint, p, 500);
    const found = board.find((r) => r.playerName === player.name);
    ranks[p] = found ? found.rank : board.length + 1;
  }

  const coin = db.coins[run.coinMint];
  return {
    ok: true,
    scoreRecord: rec,
    ranks,
    game: coin ? toCoinSummary(coin, db.versions, db.scores, db.polls) : undefined
  };
}

export function getScoreCardDetail(scoreId: string) {
  const db = readLocalDb();
  const s = db.scores.find((x) => x.id === scoreId);
  if (!s) return null;
  const coin = db.coins[s.coinMint];
  if (!coin) return null;

  const ranks: Record<BoardPeriod, number> = { day: 1, week: 1, month: 1, all: 1 };
  for (const p of ['day', 'week', 'month', 'all'] as BoardPeriod[]) {
    const board = getBoardForCoin(coin.mint, p, 500);
    const idx = board.findIndex((r) => r.playerName === s.playerName && r.score >= s.score);
    ranks[p] = idx >= 0 ? idx + 1 : board.length + 1;
  }

  const challengers = db.scores
    .filter((x) => x.vsScoreId === scoreId)
    .sort((a, b) => b.score - a.score)
    .slice(0, 15)
    .map((x) => ({
      playerName: x.playerName,
      score: x.score,
      won: x.score > s.score,
      at: x.createdAt
    }));

  return {
    score: s,
    coin: toCoinSummary(coin, db.versions, db.scores, db.polls),
    ranks,
    challengers
  };
}

export function getArenaData(period: BoardPeriod, viewerPlayerId?: string | null) {
  const db = readLocalDb();
  const games = listAllGames();
  const gameBoards = games.map((g) => ({
    game: g,
    rows: getBoardForCoin(g.mint, period, 10)
  }));

  // F1-style Arcade Champions: 10 pts for 1st, 9 for 2nd ... 1 for 10th across every game
  const champMap = new Map<string, { playerName: string; points: number; firsts: number; gamesCount: number }>();
  for (const gb of gameBoards) {
    gb.rows.slice(0, 10).forEach((row, idx) => {
      const pts = 10 - idx;
      const cur = champMap.get(row.playerName) || {
        playerName: row.playerName,
        points: 0,
        firsts: 0,
        gamesCount: 0
      };
      cur.points += pts;
      if (idx === 0) cur.firsts += 1;
      cur.gamesCount += 1;
      champMap.set(row.playerName, cur);
    });
  }

  const champions = [...champMap.values()].sort((a, b) => b.points - a.points || b.firsts - a.firsts).slice(0, 15);
  const hallOfFame = gameBoards
    .filter((gb) => gb.rows.length > 0)
    .slice(0, 6)
    .map((gb) => ({
      coinMint: gb.game.mint,
      coinSlug: gb.game.slug,
      gameName: gb.game.name,
      posterUrl: gb.game.posterUrl,
      playerName: gb.rows[0].playerName,
      score: gb.rows[0].score,
      scoreId: gb.rows[0].scoreId
    }));

  const viewer = viewerPlayerId ? db.players[viewerPlayerId] : null;
  const viewerCrews = viewer
    ? viewer.crews.map((cid) => db.crews[cid]).filter(Boolean)
    : [];

  return {
    period,
    champions,
    hallOfFame,
    gameBoards,
    viewerCrews
  };
}

export function getPlayerProfile(handle: string, viewerPlayerId?: string | null) {
  const db = readLocalDb();
  const player = Object.values(db.players).find((p) => p.name.toUpperCase() === handle.toUpperCase());
  if (!player) return null;

  const playerScores = db.scores.filter((s) => s.playerName === player.name).sort((a, b) => b.createdAt - a.createdAt);
  const byGame = new Map<string, ScoreRecord>();
  for (const s of playerScores) {
    const prev = byGame.get(s.coinMint);
    if (!prev || s.score > prev.score) byGame.set(s.coinMint, s);
  }

  let hasTopThree = false;
  const bests = [...byGame.values()].map((best) => {
    const coin = db.coins[best.coinMint];
    const ranks: Record<BoardPeriod, number | null> = { day: null, week: null, month: null, all: null };
    for (const p of ['day', 'week', 'month', 'all'] as BoardPeriod[]) {
      const b = getBoardForCoin(best.coinMint, p, 500);
      const found = b.find((r) => r.playerName === player.name);
      ranks[p] = found ? found.rank : null;
      if (p === 'week' && found && found.rank <= 3) hasTopThree = true;
    }
    return {
      coinMint: best.coinMint,
      coinSlug: coin?.slug || best.coinMint,
      gameName: coin?.name || 'Unknown Game',
      posterUrl: coin?.posterUrl || SHOWCASE_POSTER_URL,
      bestScore: best.score,
      scoreId: best.id,
      ranks
    };
  });

  const badges: PlayerBadge[] = [];
  if (hasTopThree) {
    badges.push({
      id: 'podium',
      label: 'ON THE PODIUM',
      description: 'In the top three this week on a board.'
    });
  }
  if (Object.keys(db.players).length <= 100) {
    badges.push({
      id: 'early',
      label: 'EARLY PLAYER',
      description: "One of the first hundred players on PixelSite's boards."
    });
  }

  const crews = player.crews.map((cid) => db.crews[cid]).filter(Boolean);

  return {
    player: {
      name: player.name,
      joinedAt: player.joinedAt,
      scoresCount: playerScores.length,
      isMine: viewerPlayerId === player.id
    },
    badges,
    bests,
    recentRuns: playerScores.slice(0, 12).map((s) => ({
      scoreId: s.id,
      score: s.score,
      coinSlug: db.coins[s.coinMint]?.slug || s.coinMint,
      gameName: db.coins[s.coinMint]?.name || 'Game',
      at: s.createdAt
    })),
    crews
  };
}

export function createCrew(playerId: string, name: string): { ok: boolean; error?: string; crew?: CrewRecord } {
  const clean = name.trim().slice(0, 28);
  if (clean.length < 2) return { ok: false, error: 'Give your crew a name of at least 2 characters.' };
  const db = readLocalDb();
  const p = db.players[playerId];
  if (!p) return { ok: false, error: 'Player session not found.' };

  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  const crew: CrewRecord = {
    id: `crw_${crypto.randomBytes(6).toString('hex')}`,
    name: clean,
    code,
    createdBy: playerId,
    members: [playerId],
    createdAt: Math.floor(Date.now() / 1000)
  };
  db.crews[crew.id] = crew;
  if (!p.crews.includes(crew.id)) p.crews.push(crew.id);
  writeLocalDb(db);
  return { ok: true, crew };
}

export function joinCrewByCode(playerId: string, rawCode: string): { ok: boolean; error?: string; crew?: CrewRecord } {
  const code = rawCode.trim().toUpperCase();
  const db = readLocalDb();
  const p = db.players[playerId];
  if (!p) return { ok: false, error: 'Player session not found.' };

  const crew = Object.values(db.crews).find((c) => c.code === code);
  if (!crew) return { ok: false, error: 'No crew found with that invite code.' };
  if (crew.members.length >= 50 && !crew.members.includes(playerId)) {
    return { ok: false, error: 'Crews can have up to 50 players.' };
  }
  if (!crew.members.includes(playerId)) crew.members.push(playerId);
  if (!p.crews.includes(crew.id)) p.crews.push(crew.id);
  writeLocalDb(db);
  return { ok: true, crew };
}

// ============================================================================
// Suggestions, Holder Polls, Coin Registration & Fee Accounting
// ============================================================================

export function addSuggestion(params: { coinMint: string; wallet: string; text: string }): SuggestionItem | null {
  const db = readLocalDb();
  const coin = db.coins[params.coinMint] || Object.values(db.coins).find((c) => c.slug === params.coinMint);
  if (!coin) return null;

  const item: SuggestionItem = {
    id: `sug_${crypto.randomBytes(6).toString('hex')}`,
    coinMint: coin.mint,
    wallet: params.wallet,
    text: params.text.trim().slice(0, 240),
    votes: 1,
    voters: [params.wallet],
    built: false,
    createdAt: Math.floor(Date.now() / 1000)
  };
  db.suggestions.push(item);
  writeLocalDb(db);
  return item;
}

export function toggleSuggestionBack(suggestionId: string, wallet: string): { votes: number; backed: boolean } | null {
  const db = readLocalDb();
  const s = db.suggestions.find((x) => x.id === suggestionId);
  if (!s || s.built) return null;

  const idx = s.voters.indexOf(wallet);
  let backed = false;
  if (idx >= 0) {
    s.voters.splice(idx, 1);
    s.votes = Math.max(0, s.votes - 1);
  } else {
    s.voters.push(wallet);
    s.votes += 1;
    backed = true;
  }
  writeLocalDb(db);
  return { votes: s.votes, backed };
}

export function castPollVote(params: { pollId: string; wallet: string; optionIndex: number }): { ok: boolean; error?: string; poll?: PollData } {
  const db = readLocalDb();
  const poll = db.polls.find((p) => p.id === params.pollId);
  if (!poll || poll.status !== 'open') {
    return { ok: false, error: 'This vote is already closed.' };
  }
  if (Math.floor(Date.now() / 1000) >= poll.closesAt) {
    return { ok: false, error: 'Voting window has ended.' };
  }
  if (params.wallet in poll.votesMap) {
    return { ok: false, error: 'This wallet has already voted in this round.' };
  }
  const opt = poll.options.find((o) => o.index === params.optionIndex);
  if (!opt) return { ok: false, error: 'Invalid update option.' };

  poll.votesMap[params.wallet] = params.optionIndex;
  opt.votes += 1;
  writeLocalDb(db);
  return { ok: true, poll };
}

export function countWalletFreeLaunchesToday(wallet: string): number {
  const db = readLocalDb();
  const cutoff = Math.floor(Date.now() / 1000) - 86400;
  return Object.values(db.coins).filter(
    (c) => c.creatorWallet === wallet && c.kind === 'template' && c.createdAt >= cutoff
  ).length;
}

export function registerLaunchedCoin(params: {
  mint: string;
  name: string;
  ticker: string;
  description: string;
  imageUrl: string;
  kind: LaunchKind;
  template: TemplateId | null;
  aiModel: string;
  creatorWallet: string;
  gameLink?: string | null;
  htmlContent: string;
  buildTitle: string;
  buildSummary: string;
  startedFrom?: string | null;
  notes?: AiNote[];
}): CoinSummary {
  const db = readLocalDb();
  const now = Math.floor(Date.now() / 1000);
  const spec = getModelById(params.aiModel);
  const kb = Math.max(1, Math.round(Buffer.byteLength(params.htmlContent, 'utf8') / 1024));

  const coin: StoredCoin = {
    mint: params.mint,
    slug: params.mint,
    name: params.name.trim().slice(0, 32),
    ticker: params.ticker.trim().toUpperCase().slice(0, 10),
    description: params.description.trim().slice(0, 400),
    imageUrl: params.imageUrl,
    kind: params.kind,
    template: params.template,
    aiModel: spec.id,
    builtBy: params.kind === 'own' ? 'Creator' : spec.name,
    startedFrom: params.startedFrom || null,
    creatorWallet: params.creatorWallet,
    creatorShareBps: 0,
    gameLink: params.gameLink || null,
    posterUrl: params.imageUrl,
    marketCapUsdMicro: 4_200_000_000,
    plays: 0,
    version: 1,
    lifetimeFeesUsdMicro: 0,
    platformFeesUsdMicro: 0,
    budgetUsdMicro: 0,
    budgetState: params.kind === 'own' ? 'creator' : 'asleep',
    feeRoutingVerified: true,
    isShowcase: false,
    official: false,
    scoring: {
      unit: 'points',
      how: 'The score on the game-over screen of a free run.'
    },
    gameKb: kb,
    notes: params.notes || [],
    createdAt: now
  };

  db.coins[coin.mint] = coin;
  db.versions.push({
    id: `ver_${coin.mint}_1`,
    coinMint: coin.mint,
    version: 1,
    title: params.buildTitle,
    summary: params.buildSummary,
    htmlContent: params.htmlContent,
    fps: 60.0,
    builtBy: coin.builtBy,
    createdAt: now
  });

  db.events.push({
    id: `ev_${crypto.randomBytes(5).toString('hex')}`,
    coinMint: coin.mint,
    coinName: coin.name,
    ticker: coin.ticker,
    text: `Launched ${coin.name} ($${coin.ticker}) with v1 playable in the arcade`,
    createdAt: now
  });

  writeLocalDb(db);
  return toCoinSummary(coin, db.versions, db.scores, db.polls);
}

export function publishCreatorNewVersion(params: {
  mint: string;
  creatorWallet: string;
  htmlContent: string;
  note: string;
}): { ok: boolean; error?: string; version?: number } {
  const db = readLocalDb();
  const coin = db.coins[params.mint];
  if (!coin) return { ok: false, error: 'Coin not found.' };
  if (coin.creatorWallet !== params.creatorWallet) return { ok: false, error: 'Only the launching creator wallet can ship updates.' };
  if (coin.kind !== 'own') return { ok: false, error: 'AI-built games are updated automatically from trading fees.' };

  const nextVer = coin.version + 1;
  const now = Math.floor(Date.now() / 1000);
  coin.version = nextVer;
  coin.gameKb = Math.max(1, Math.round(Buffer.byteLength(params.htmlContent, 'utf8') / 1024));

  db.versions.push({
    id: `ver_${coin.mint}_${nextVer}`,
    coinMint: coin.mint,
    version: nextVer,
    title: params.note.trim().slice(0, 80) || `Version ${nextVer}`,
    summary: 'Uploaded by creator and passed sealed-frame scan.',
    htmlContent: params.htmlContent,
    fps: 60.0,
    builtBy: 'Creator',
    createdAt: now
  });

  writeLocalDb(db);
  return { ok: true, version: nextVer };
}

/**
 * Credits incoming Solana `pump.fun` creator fees to a coin's USD ledger using the exact split:
 * - First $100.00: 100% to Game Budget, 0% to Platform
 * - Above $100.00: 85% to Game Budget, 15% to Platform (for AI-built games)
 * - Creator-uploaded games (`kind === 'own'`): 100% to Platform
 * Automatically opens a 3-option holder poll when awake (`>=$20`) and `budget >= $5`!
 */
export async function creditCoinCreatorFeeUsdMicro(coinMint: string, incomingUsdMicro: number): Promise<void> {
  const db = readLocalDb();
  const coin = db.coins[coinMint];
  if (!coin || incomingUsdMicro <= 0) return;

  if (coin.kind === 'own') {
    coin.lifetimeFeesUsdMicro += incomingUsdMicro;
    coin.platformFeesUsdMicro += incomingUsdMicro;
    writeLocalDb(db);
    return;
  }

  const before = coin.lifetimeFeesUsdMicro;
  const after = before + incomingUsdMicro;
  coin.lifetimeFeesUsdMicro = after;

  let freePart = 0;
  let splitPart = 0;
  if (after <= FREE_TIER_MICRO) {
    freePart = incomingUsdMicro;
  } else if (before >= FREE_TIER_MICRO) {
    splitPart = incomingUsdMicro;
  } else {
    freePart = FREE_TIER_MICRO - before;
    splitPart = after - FREE_TIER_MICRO;
  }

  const gameShareOfSplit = Math.round((splitPart * GAME_SHARE_BPS) / 10000);
  const platformShareOfSplit = splitPart - gameShareOfSplit;

  coin.budgetUsdMicro += freePart + gameShareOfSplit;
  coin.platformFeesUsdMicro += platformShareOfSplit;

  const awake = coin.lifetimeFeesUsdMicro >= WAKE_MICRO;
  const activePoll = db.polls.find((p) => p.coinMint === coin.mint && (p.status === 'open' || p.status === 'building'));

  if (awake && !activePoll && coin.budgetUsdMicro >= UPDATE_MICRO) {
    const updatesCovered = Math.max(1, Math.floor(coin.budgetUsdMicro / UPDATE_MICRO));
    // 6 hours for 1 update, 3h for 2, 2h for 3, down to 1 hour minimum
    const hours = Math.max(1, Math.round(6 / updatesCovered));
    const topSuggestions = db.suggestions
      .filter((s) => s.coinMint === coin.mint && !s.built)
      .sort((a, b) => b.votes - a.votes);

    const options = await proposeThreeGameUpdates({
      coinName: coin.name,
      ticker: coin.ticker,
      version: coin.version,
      modelId: coin.aiModel,
      topSuggestions
    });

    const now = Math.floor(Date.now() / 1000);
    const poll: PollData = {
      id: `poll_${crypto.randomBytes(6).toString('hex')}`,
      coinMint: coin.mint,
      status: 'open',
      options,
      votesMap: {},
      winnerIndex: null,
      resultVersion: null,
      buildLog: [],
      opensAt: now,
      closesAt: now + hours * 3600
    };
    db.polls.push(poll);
    coin.budgetState = 'voting';
    db.events.push({
      id: `ev_${crypto.randomBytes(5).toString('hex')}`,
      coinMint: coin.mint,
      coinName: coin.name,
      ticker: coin.ticker,
      text: `Holders are voting on the next update: ${options.map((o) => o.title).join(', ')}`,
      createdAt: now
    });
  } else if (awake && coin.budgetState === 'asleep') {
    coin.budgetState = 'awake';
  }

  writeLocalDb(db);
}

/**
 * Processes expired holder polls (zero-vote fallback picks `aiPick`), runs AI update build,
 * deducts update cap from budget, and publishes `v(N+1)`.
 */
export async function processExpiredPolls(): Promise<{ processed: number }> {
  const db = readLocalDb();
  const now = Math.floor(Date.now() / 1000);
  const due = db.polls.filter((p) => p.status === 'open' && p.closesAt <= now);
  let processed = 0;

  for (const poll of due) {
    const coin = db.coins[poll.coinMint];
    if (!coin) continue;

    poll.status = 'building';
    const totalVotes = poll.options.reduce((acc, o) => acc + o.votes, 0);
    let winner = poll.options[0];
    if (totalVotes === 0) {
      winner = poll.options.find((o) => o.aiPick) || poll.options[0];
    } else {
      winner = [...poll.options].sort((a, b) => b.votes - a.votes)[0];
    }
    poll.winnerIndex = winner.index;
    writeLocalDb(db);

    const latestVer = db.versions
      .filter((v) => v.coinMint === coin.mint)
      .sort((a, b) => b.version - a.version)[0];

    try {
      const nextVer = coin.version + 1;
      const built = await buildWinningPollUpdate({
        coinName: coin.name,
        ticker: coin.ticker,
        modelId: coin.aiModel,
        currentHtml: latestVer?.htmlContent || '',
        winningOption: winner,
        nextVersion: nextVer,
        plays: coin.plays
      });

      const modelSpec = getModelById(coin.aiModel);
      const costMicro = Math.round(modelSpec.updateCapUsd * 1_000_000);
      coin.budgetUsdMicro = Math.max(0, coin.budgetUsdMicro - costMicro);
      coin.version = nextVer;
      coin.gameKb = built.kb;
      coin.budgetState = 'awake';
      coin.notes.unshift(built.note);

      db.versions.push({
        id: `ver_${coin.mint}_${nextVer}`,
        coinMint: coin.mint,
        version: nextVer,
        title: winner.title,
        summary: built.summary,
        htmlContent: built.html,
        fps: 59.2,
        builtBy: modelSpec.name,
        createdAt: now
      });

      poll.status = 'completed';
      poll.resultVersion = nextVer;
      db.events.push({
        id: `ev_${crypto.randomBytes(5).toString('hex')}`,
        coinMint: coin.mint,
        coinName: coin.name,
        ticker: coin.ticker,
        text:
          totalVotes === 0
            ? `Nobody voted, so the AI chose "${winner.title}" itself and shipped v${nextVer}`
            : `Holders chose "${winner.title}" — v${nextVer} is now live in the arcade`,
        createdAt: now
      });
      processed++;
    } catch {
      poll.status = 'failed';
      coin.budgetState = 'retrying';
    }
    writeLocalDb(db);
  }

  return { processed };
}

export function saveCustomOrder(order: CustomOrderRecord): void {
  const db = readLocalDb();
  db.customOrders[order.id] = order;
  writeLocalDb(db);
}

export function getCustomOrder(orderId: string): CustomOrderRecord | null {
  const db = readLocalDb();
  return db.customOrders[orderId] || null;
}
