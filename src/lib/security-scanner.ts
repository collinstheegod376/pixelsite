import vm from 'node:vm';

export interface ScanProblem {
  title: string;
  snippet: string;
  explanation: string;
}

export interface ScanResult {
  ok: boolean;
  byteLength: number;
  kb: number;
  problems: ScanProblem[];
}

const MAX_GAME_BYTES = 900 * 1024; // 900 KB

const FORBIDDEN_RULES: Array<{
  pattern: RegExp;
  title: string;
  explanation: string;
}> = [
  {
    pattern: /\bfetch\s*\(/i,
    title: 'Outbound fetch() call',
    explanation: 'Games run in a sealed frame with no network access. Remove fetch() and inline assets as data: URLs or procedural canvas/audio.'
  },
  {
    pattern: /\bXMLHttpRequest\b/i,
    title: 'XMLHttpRequest network call',
    explanation: 'Network requests are blocked by policy. Remove XMLHttpRequest.'
  },
  {
    pattern: /\bWebSocket\b|\bEventSource\b|\bsendBeacon\b/i,
    title: 'Live network socket or beacon',
    explanation: 'WebSockets, EventSource, and navigator.sendBeacon are not permitted.'
  },
  {
    pattern: /<(?:script|link|img|audio|video|iframe)\b[^>]*\b(?:src|href)\s*=\s*["']https?:\/\//i,
    title: 'External URL asset or script',
    explanation: 'All scripts, styles, fonts, images, and sounds must live inside this single HTML file.'
  },
  {
    pattern: /\beval\s*\(|\bnew\s+Function\s*\(|\bWebAssembly\b/i,
    title: 'Runtime code generation or WebAssembly',
    explanation: 'eval(), new Function(), and WebAssembly are blocked by the sandbox Content-Security-Policy. Upload unpacked JavaScript.'
  },
  {
    pattern: /<a\s+[^>]*href\s*=|<form\b|window\.open\s*\(/i,
    title: 'Navigation link, form, or popup',
    explanation: 'Nothing inside a game may leave the page or open windows. Add your external website link on the coin page instead.'
  },
  {
    pattern: /\b(?:alert|confirm|prompt)\s*\(/i,
    title: 'Browser modal dialog',
    explanation: 'alert(), confirm(), and prompt() are blocked in the sandboxed frame. Draw menus on the canvas instead.'
  },
  {
    pattern: /window\.(?:solana|phantom|solflare|backpack)|seed\s+phrase|recovery\s+phrase|private\s+key|connect\s+your\s+wallet/i,
    title: 'Wallet or secret-key reference',
    explanation: 'Games may never ask for wallets, signatures, recovery phrases, private keys, or payments.'
  }
];

export function scanGameHtml(html: string): ScanResult {
  const byteLength = Buffer.byteLength(html || '', 'utf8');
  const kb = Math.max(1, Math.round(byteLength / 1024));
  const problems: ScanProblem[] = [];

  if (!html || !html.trim()) {
    problems.push({
      title: 'Empty game file',
      snippet: '(empty)',
      explanation: 'Upload a self-contained HTML file with a <canvas> game inside it.'
    });
    return { ok: false, byteLength, kb, problems };
  }

  if (byteLength > MAX_GAME_BYTES) {
    problems.push({
      title: 'File exceeds 900 KB limit',
      snippet: `${kb} KB uploaded`,
      explanation: 'Keep the single HTML file under 900 KB by compressing data: images or synthesizing graphics and audio in code.'
    });
  }

  if (!/<canvas\b/i.test(html) && !/createElement\s*\(\s*['"]canvas['"]\s*\)/i.test(html)) {
    problems.push({
      title: 'No <canvas> found',
      snippet: '<html>...</html>',
      explanation: 'Games must draw on a 2D or WebGL <canvas> element.'
    });
  }

  for (const rule of FORBIDDEN_RULES) {
    const match = rule.pattern.exec(html);
    if (match) {
      const idx = match.index;
      const snippet = html.slice(Math.max(0, idx - 18), Math.min(html.length, idx + match[0].length + 24)).replace(/\s+/g, ' ').trim();
      problems.push({
        title: rule.title,
        snippet,
        explanation: rule.explanation
      });
    }
  }

  // Validate inline <script> syntax using V8 parser without executing code
  const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let scriptMatch: RegExpExecArray | null;
  let scriptIndex = 0;
  while ((scriptMatch = scriptRegex.exec(html)) !== null) {
    scriptIndex++;
    const code = scriptMatch[1];
    if (!code.trim()) continue;
    try {
      new vm.Script(code, { filename: `game-script-${scriptIndex}.js` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Syntax error in inline script';
      problems.push({
        title: `JavaScript syntax error in <script> #${scriptIndex}`,
        snippet: msg.slice(0, 120),
        explanation: 'Fix the JavaScript syntax error so the game can start cleanly in the browser.'
      });
    }
  }

  return {
    ok: problems.length === 0,
    byteLength,
    kb,
    problems
  };
}

const MODERATION_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(?:csam|child\s*porn|underage\s*sex)\b/i,
    reason: 'Inappropriate content involving minors is strictly prohibited.'
  },
  {
    pattern: /\b(?:casino\s*betting|real\s*money\s*slots|send\s*sol\s*to\s*win|raffle\s*jackpot)\b/i,
    reason: 'Games built around gambling, betting, raffles, or prize pools are not published.'
  }
];

export function moderateSubmissionText(text: string, opts?: { disallowLinksAndAddresses?: boolean }): string | null {
  const clean = (text || '').trim();
  for (const rule of MODERATION_PATTERNS) {
    if (rule.pattern.test(clean)) return rule.reason;
  }
  if (opts?.disallowLinksAndAddresses) {
    if (/https?:\/\/|www\.|\.com\b|\.fun\b|\.io\b/i.test(clean)) {
      return 'Suggestions are plain words about the game: links are refused.';
    }
    if (/@[a-z0-9_]{2,}/i.test(clean)) {
      return 'Suggestions may not include social handles.';
    }
    if (/[1-9A-HJ-NP-Za-km-z]{32,44}/.test(clean) || /\b(?:buyback|airdrop|pump|moon|price|presale)\b/i.test(clean)) {
      return 'Suggestions are only about gameplay: wallet addresses and anything about money are refused.';
    }
  }
  return null;
}
