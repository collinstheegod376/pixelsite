import type { TemplateId } from './templates';

export type LaunchKind = 'template' | 'custom' | 'own';
export type BudgetState = 'asleep' | 'awake' | 'voting' | 'building' | 'retrying' | 'creator' | 'showcase';
export type BoardPeriod = 'day' | 'week' | 'month' | 'all';

export interface GameBudget {
  lifetimeFeesUsdMicro: number;
  platformFeesUsdMicro: number;
  wakeThresholdUsdMicro: number;
  awake: boolean;
  budgetUsdMicro: number;
  updateThresholdUsdMicro: number;
  progress: number;
  state: BudgetState;
}

export interface DevLogEntry {
  version: number;
  title: string;
  summary: string;
  fps: number;
  builtBy: string;
  at: number;
}

export interface AiNote {
  kind: 'SHIPPED' | 'PLANS' | 'NOTICED';
  text: string;
  at: number;
}

export interface SuggestionItem {
  id: string;
  coinMint: string;
  wallet: string;
  text: string;
  votes: number;
  voters: string[];
  built: boolean;
  createdAt: number;
}

export interface PollOption {
  index: number;
  title: string;
  description: string;
  suggested: boolean;
  aiPick: boolean;
  votes: number;
}

export interface PollData {
  id: string;
  coinMint: string;
  status: 'open' | 'building' | 'completed' | 'failed';
  options: PollOption[];
  votesMap: Record<string, number>;
  winnerIndex: number | null;
  resultVersion: number | null;
  buildLog: Array<{ text: string; state: 'ok' | 'running' | 'failed' }>;
  opensAt: number;
  closesAt: number;
}

export interface CoinSummary {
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
  gameUrl: string;
  gameLink: string | null;
  posterUrl: string;
  marketCapUsdMicro: number;
  plays: number;
  version: number;
  lastUpdate: { version: number; title: string; summary: string; at: number } | null;
  budget: GameBudget;
  feeRoutingVerified: boolean;
  isShowcase: boolean;
  official: boolean;
  scoring: { unit: string; how: string };
  gameKb: number;
  champion: { name: string; score: number } | null;
  createdAt: number;
}

export interface PlayerBadge {
  id: string;
  label: string;
  description: string;
}

export interface PlayerRecord {
  id: string;
  name: string;
  generated: boolean;
  secretHash: string;
  salt: string;
  joinedAt: number;
  streak: number;
  crews: string[];
}

export interface CrewRecord {
  id: string;
  name: string;
  code: string;
  createdBy: string;
  members: string[]; // player IDs
  createdAt: number;
}

export interface RunRecord {
  id: string;
  coinMint: string;
  playerId: string;
  vsScoreId: string | null;
  startedAt: number;
  completed: boolean;
}

export interface ScoreRecord {
  id: string;
  runId: string;
  coinMint: string;
  playerId: string;
  playerName: string;
  score: number;
  vsScoreId: string | null;
  createdAt: number;
}

export interface ArcadeEvent {
  id: string;
  coinMint: string;
  coinName: string;
  ticker: string;
  text: string;
  createdAt: number;
}

export interface CustomOrderRecord {
  id: string;
  creatorWallet: string;
  name: string;
  ticker: string;
  description: string;
  imageUrl: string;
  prompt: string;
  aiModel: string;
  priceLamports: number;
  paymentSig: string | null;
  status: 'draft_checked' | 'paid_building' | 'ready_to_launch' | 'launched' | 'refund_requested';
  revisionsLeft: number;
  previewHtml: string | null;
  buildTitle: string | null;
  buildSummary: string | null;
  createdAt: number;
}
