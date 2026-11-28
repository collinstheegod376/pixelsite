/**
 * Sealed Game Sandbox Bootstrapper & CSP Headers
 * Shared between our standalone Cloudflare Worker (`sandbox-worker`) and local `/sandbox-frame/[slug]` route.
 * Implements:
 *  - In-memory `localStorage` and `sessionStorage` shims (no persistent browser storage access)
 *  - `window.PIXELPAD` and `window.PIXELSITE` 3-message `postMessage` bridge (`ready`, `init`, `score`)
 *  - Audio mute flag propagation (`window.PIXELSITE_MUTED`)
 */

export const SANDBOX_PRELUDE_SCRIPT = `<script>
(function () {
  function makeMemoryStorage() {
    var store = Object.create(null);
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem: function (k, v) { store[String(k)] = String(v); },
      removeItem: function (k) { delete store[k]; },
      clear: function () { store = Object.create(null); },
      key: function (i) { var keys = Object.keys(store); return keys[i] || null; },
      get length() { return Object.keys(store).length; }
    };
  }
  try {
    var memLocal = makeMemoryStorage();
    var memSession = makeMemoryStorage();
    Object.defineProperty(window, 'localStorage', { value: memLocal, configurable: false });
    Object.defineProperty(window, 'sessionStorage', { value: memSession, configurable: false });
  } catch (_) {}

  var state = {
    coin: { name: 'PIXEL FROG', ticker: 'PFROG', imageUrl: '' },
    muted: false,
    started: false,
    full: false,
    listeners: []
  };

  var sdk = {
    get coin() { return state.coin; },
    get muted() { return state.muted; },
    onInit: function (fn) {
      if (typeof fn === 'function') {
        state.listeners.push(fn);
        if (state.started) {
          try { fn(state); } catch (_) {}
        }
      }
    },
    score: function (points, isFinal) {
      var n = Math.max(0, Math.min(999999999, Math.floor(Number(points) || 0)));
      try {
        window.parent.postMessage({
          source: 'pixelpad-game',
          type: 'score',
          score: n,
          final: isFinal === true
        }, '*');
      } catch (_) {}
    }
  };

  window.PIXELPAD = sdk;
  window.PIXELSITE = sdk;

  window.addEventListener('message', function (ev) {
    var d = ev && ev.data;
    if (!d || d.source !== 'pixelpad-host' || d.type !== 'init') return;
    if (d.coin && typeof d.coin === 'object') {
      state.coin = {
        name: String(d.coin.name || state.coin.name).slice(0, 32),
        ticker: String(d.coin.ticker || state.coin.ticker).slice(0, 12),
        imageUrl: String(d.coin.imageUrl || '')
      };
    }
    state.muted = Boolean(d.muted);
    state.started = true;
    state.full = Boolean(d.full);
    for (var i = 0; i < state.listeners.length; i++) {
      try { state.listeners[i](state); } catch (_) {}
    }
  });

  function announceReady() {
    try {
      window.parent.postMessage({ source: 'pixelpad-game', type: 'ready' }, '*');
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', announceReady, { once: true });
  } else {
    setTimeout(announceReady, 0);
  }
})();
</script>`;

export function injectSandboxShim(rawHtml: string): string {
  if (rawHtml.includes('<head>')) {
    return rawHtml.replace('<head>', `<head>${SANDBOX_PRELUDE_SCRIPT}`);
  }
  if (rawHtml.includes('<html')) {
    return rawHtml.replace(/<html[^>]*>/i, (m) => `${m}<head>${SANDBOX_PRELUDE_SCRIPT}</head>`);
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8">${SANDBOX_PRELUDE_SCRIPT}</head><body>${rawHtml}</body></html>`;
}

export function getSealedSandboxHeaders(allowedFrameOrigin = '*'): Record<string, string> {
  const frameAncestors = allowedFrameOrigin === '*' ? '*' : `${allowedFrameOrigin} 'self'`;
  return {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': [
      "default-src 'none'",
      "script-src 'unsafe-inline'",
      "style-src 'unsafe-inline'",
      "img-src data: blob: https:",
      "media-src data: blob:",
      "font-src data:",
      "connect-src 'none'",
      "worker-src 'none'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      `frame-ancestors ${frameAncestors}`
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cache-Control': 'public, max-age=60'
  };
}
