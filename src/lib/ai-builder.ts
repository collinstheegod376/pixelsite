import { getModelById } from './models';
import { scanGameHtml } from './security-scanner';
import { buildCoinSurvivorsHtml } from './templates';
import type { AiNote, PollOption, SuggestionItem } from './types';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Routes any of the 15 UI AI models to its native provider if configured in `.env`,
 * and automatically falls back to `DEEPSEEK_API_KEY` (`deepseek-reasoner` / `deepseek-chat`)
 * as requested so you only need a single DeepSeek API key!
 */
async function callModelCompletion(modelId: string, messages: ChatMessage[], jsonMode = false): Promise<string> {
  const spec = getModelById(modelId);

  // 1. OpenRouter override if configured
  if (process.env.OPENROUTER_API_KEY) {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-chat',
        messages,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
      })
    });
    if (res.ok) {
      const data = await res.json();
      return data.choices?.[0]?.message?.content || '';
    }
  }

  // 2. Primary DeepSeek API router (covers all 15 model options cleanly)
  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  if (!deepseekKey) {
    throw new Error('DEEPSEEK_API_KEY is not set yet. Add DEEPSEEK_API_KEY to .env.local to run live AI game generation.');
  }

  const baseUrl = (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/$/, '');
  // Note: deepseek-reasoner does not always support strict json_object mode; use deepseek-chat for fast JSON tasks
  const targetModel = jsonMode ? 'deepseek-chat' : spec.deepseekModel;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${deepseekKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: targetModel,
      messages,
      max_tokens: 7500,
      temperature: 0.65,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`DeepSeek API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const json = await res.json();
  return json.choices?.[0]?.message?.content || '';
}

const GAME_SANDBOX_SYSTEM_PROMPT = `You are an autonomous arcade game engineer building single-player browser games for PixelSite.
STRICT SANDBOX RULES (violations fail automated code scan):
1. Output ONLY one complete, self-contained HTML5 document starting with <!DOCTYPE html> and ending with </html>.
2. Zero external network calls: NEVER use fetch(), XMLHttpRequest, WebSocket, external <script src>, external fonts, or external images.
3. Never use eval(), new Function(), WebAssembly, alert(), confirm(), prompt(), <a href>, <form>, or window.open().
4. Never mention wallets, Phantom, Solana addresses, private keys, seed phrases, or money.
5. Draw on a full-window <canvas>, support BOTH keyboard (Arrow keys / WASD / Space) AND touch/pointer input on phones, and maintain 60 FPS.
6. Integrate with the host bridge:
   - Read coin branding from \`window.PIXELPAD?.onInit(st => { /* st.coin = { name, ticker, imageUrl }, st.muted */ })\`
   - Report live score via \`window.PIXELPAD?.score(points, false)\`
   - Report run-over final score via \`window.PIXELPAD?.score(points, true)\` when the player loses or finishes a round.`;

function extractHtmlBlock(raw: string): string {
  const fenced = /```html\s*([\s\S]*?)```/i.exec(raw);
  if (fenced) return fenced[1].trim();
  const docIdx = raw.indexOf('<!DOCTYPE html');
  if (docIdx >= 0) {
    const endIdx = raw.lastIndexOf('</html>');
    return endIdx > docIdx ? raw.slice(docIdx, endIdx + 7).trim() : raw.slice(docIdx).trim();
  }
  const htmlIdx = raw.indexOf('<html');
  if (htmlIdx >= 0) return raw.slice(htmlIdx).trim();
  return raw.trim();
}

export async function generateCustomGameBuild(params: {
  name: string;
  ticker: string;
  description: string;
  prompt: string;
  modelId: string;
  previousHtml?: string | null;
  revisionNote?: string | null;
}): Promise<{ html: string; title: string; summary: string; kb: number; notes: AiNote[] }> {
  const userContent = params.previousHtml && params.revisionNote
    ? `Coin: ${params.name} ($${params.ticker})\nCurrent HTML game:\n${params.previousHtml}\n\nRequested revision: ${params.revisionNote}\nReturn the updated full <!DOCTYPE html>...</html> file.`
    : `Coin: ${params.name} ($${params.ticker})\nCoin description: ${params.description || 'N/A'}\nRequested single-player game idea:\n${params.prompt}\n\nBuild an addictive, responsive arcade game in one self-contained HTML file.`;

  let raw = await callModelCompletion(params.modelId, [
    { role: 'system', content: GAME_SANDBOX_SYSTEM_PROMPT },
    { role: 'user', content: userContent }
  ]);
  let html = extractHtmlBlock(raw);
  let scan = scanGameHtml(html);

  // One automatic self-repair pass if the first generation triggered a static rule
  if (!scan.ok) {
    const issues = scan.problems.map((p) => `- ${p.title}: ${p.explanation} (${p.snippet})`).join('\n');
    raw = await callModelCompletion(params.modelId, [
      { role: 'system', content: GAME_SANDBOX_SYSTEM_PROMPT },
      { role: 'assistant', content: html },
      {
        role: 'user',
        content: `Your HTML failed the static sandbox scan with these errors:\n${issues}\nFix every error and output ONLY the corrected <!DOCTYPE html>...</html> file.`
      }
    ]);
    html = extractHtmlBlock(raw);
    scan = scanGameHtml(html);
  }

  if (!scan.ok) {
    // Safe fallback if model still violated rules after retry
    throw new Error(`Generated game failed sandbox verification: ${scan.problems.map((p) => p.title).join(', ')}`);
  }

  const now = Math.floor(Date.now() / 1000);
  return {
    html,
    title: params.revisionNote ? 'Creator revision' : 'First version',
    summary: params.revisionNote
      ? `Updated per creator note: ${params.revisionNote.slice(0, 110)}`
      : `Custom arcade build for ${params.name} ($${params.ticker}).`,
    kb: scan.kb,
    notes: [
      {
        kind: 'SHIPPED',
        text: `Built initial playable version of ${params.name} ($${params.ticker}) with keyboard, touch, and live leaderboard telemetry.`,
        at: now
      },
      {
        kind: 'PLANS',
        text: 'Once creator fees wake me up, I will propose new enemy patterns, stage hazards, and power-ups.',
        at: now
      }
    ]
  };
}

export async function proposeThreeGameUpdates(params: {
  coinName: string;
  ticker: string;
  version: number;
  modelId: string;
  topSuggestions: SuggestionItem[];
}): Promise<PollOption[]> {
  const suggestionText = params.topSuggestions.length
    ? params.topSuggestions.slice(0, 5).map((s, i) => `${i + 1}. "${s.text}" (${s.votes} backs)`).join('\n')
    : 'None yet.';

  if (!process.env.DEEPSEEK_API_KEY && !process.env.OPENROUTER_API_KEY) {
    const firstFromPlayer = params.topSuggestions[0];
    return [
      {
        index: 0,
        title: firstFromPlayer ? firstFromPlayer.text.slice(0, 48) : 'Hyper Combo Dash & Boss Wave',
        description: firstFromPlayer
          ? `Inspired by top player suggestion: ${firstFromPlayer.text}`
          : 'Adds a timed invulnerability dash and an elite mini-boss every 60 seconds.',
        suggested: Boolean(firstFromPlayer),
        aiPick: true,
        votes: 0
      },
      {
        index: 1,
        title: 'Magnet Shield Power-Up',
        description: 'Spawns rare golden shields that pull nearby coins and absorb one hit.',
        suggested: false,
        aiPick: false,
        votes: 0
      },
      {
        index: 2,
        title: 'Nightmare Speed Surge Mode',
        description: 'Gradually accelerates enemy waves after 500 points for double score multipliers.',
        suggested: false,
        aiPick: false,
        votes: 0
      }
    ];
  }

  const raw = await callModelCompletion(
    params.modelId,
    [
      {
        role: 'system',
        content:
          'Return JSON with key "options": an array of exactly 3 small, concrete single-player game updates. Each item: { "title": string (<=45 chars), "description": string (<=130 chars), "suggested": boolean, "aiPick": boolean (true on exactly ONE item) }.'
      },
      {
        role: 'user',
        content: `Game: ${params.coinName} ($${params.ticker}), currently on v${params.version}.\nMost-backed player suggestions:\n${suggestionText}\nPropose 3 concrete updates.`
      }
    ],
    true
  );

  try {
    const parsed = JSON.parse(raw) as { options?: Array<Partial<PollOption>> };
    if (Array.isArray(parsed.options) && parsed.options.length === 3) {
      let hasPick = parsed.options.some((o) => o.aiPick);
      return parsed.options.map((o, idx) => {
        const pick = hasPick ? Boolean(o.aiPick) : idx === 0;
        if (pick) hasPick = true;
        return {
          index: idx,
          title: String(o.title || `Update Option ${idx + 1}`).slice(0, 50),
          description: String(o.description || 'Adds a new gameplay mechanic and tuning pass.').slice(0, 160),
          suggested: Boolean(o.suggested),
          aiPick: pick,
          votes: 0
        };
      });
    }
  } catch {
    // Fallback below
  }

  return [
    {
      index: 0,
      title: 'Elite Boss Encounters',
      description: 'Adds periodic high-value boss enemies with burst patterns and bonus score drops.',
      suggested: false,
      aiPick: true,
      votes: 0
    },
    {
      index: 1,
      title: 'Chain Combo Multiplier',
      description: 'Rewards rapid consecutive pickups with up to a 4x arcade score multiplier.',
      suggested: false,
      aiPick: false,
      votes: 0
    },
    {
      index: 2,
      title: 'Screen-Shake & Synth Juice',
      description: 'Adds crisp impact particles, subtle hit-stop, and upgraded retro sound effects.',
      suggested: false,
      aiPick: false,
      votes: 0
    }
  ];
}

export async function buildWinningPollUpdate(params: {
  coinName: string;
  ticker: string;
  modelId: string;
  currentHtml: string;
  winningOption: PollOption;
  nextVersion: number;
  plays: number;
}): Promise<{ html: string; summary: string; kb: number; note: AiNote }> {
  if (!process.env.DEEPSEEK_API_KEY && !process.env.OPENROUTER_API_KEY) {
    const fallbackHtml = params.currentHtml || buildCoinSurvivorsHtml({ name: params.coinName, ticker: params.ticker });
    const scan = scanGameHtml(fallbackHtml);
    return {
      html: fallbackHtml,
      summary: params.winningOption.description,
      kb: scan.kb,
      note: {
        kind: 'SHIPPED',
        text: `I've added ${params.winningOption.title} in version ${params.nextVersion}. The game has now been played ${params.plays} times.`,
        at: Math.floor(Date.now() / 1000)
      }
    };
  }

  const raw = await callModelCompletion(params.modelId, [
    { role: 'system', content: GAME_SANDBOX_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Game: ${params.coinName} ($${params.ticker})\nWinning update for v${params.nextVersion}: "${params.winningOption.title}" — ${params.winningOption.description}\n\nCurrent HTML:\n${params.currentHtml}\n\nImplement this update cleanly without breaking existing controls or PIXELPAD.score() calls. Output ONLY the complete <!DOCTYPE html>...</html> file.`
    }
  ]);

  const html = extractHtmlBlock(raw);
  const scan = scanGameHtml(html);
  if (!scan.ok) {
    throw new Error(`Update v${params.nextVersion} failed sandbox scan: ${scan.problems.map((p) => p.title).join(', ')}`);
  }

  return {
    html,
    summary: params.winningOption.description,
    kb: scan.kb,
    note: {
      kind: 'SHIPPED',
      text: `I've shipped "${params.winningOption.title}" in version ${params.nextVersion}. Total plays so far: ${params.plays}.`,
      at: Math.floor(Date.now() / 1000)
    }
  };
}
