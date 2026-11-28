/**
 * PixelSite Sealed Game Sandbox — Cloudflare Worker (`https://pixelsite-play.<you>.workers.dev/<slug>/`)
 * Deploy for $0 on Cloudflare Workers Free Tier (100,000 requests/day, no credit card needed):
 *   cd sandbox-worker && npx wrangler deploy
 *
 * Serves untrusted AI-built or creator-uploaded single-file HTML games from an isolated origin
 * with no cookies, no wallet access, in-memory storage shims, and strict zero-network CSP headers.
 */

export interface Env {
  MAIN_APP_ORIGIN: string;
}

const PRELUDE = `<script>
(function () {
  function mem() {
    var s = Object.create(null);
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(s, k) ? s[k] : null; },
      setItem: function (k, v) { s[String(k)] = String(v); },
      removeItem: function (k) { delete s[k]; },
      clear: function () { s = Object.create(null); },
      key: function (i) { return Object.keys(s)[i] || null; },
      get length() { return Object.keys(s).length; }
    };
  }
  try {
    Object.defineProperty(window, 'localStorage', { value: mem(), configurable: false });
    Object.defineProperty(window, 'sessionStorage', { value: mem(), configurable: false });
  } catch (_) {}
  var st = { coin: { name: 'PIXEL FROG', ticker: 'PFROG', imageUrl: '' }, muted: false, started: false, full: false, fns: [] };
  var sdk = {
    get coin() { return st.coin; },
    get muted() { return st.muted; },
    onInit: function (fn) { if (typeof fn === 'function') { st.fns.push(fn); if (st.started) try { fn(st); } catch (_) {} } },
    score: function (pts, isFinal) {
      var n = Math.max(0, Math.min(999999999, Math.floor(Number(pts) || 0)));
      try { window.parent.postMessage({ source: 'pixelpad-game', type: 'score', score: n, final: isFinal === true }, '*'); } catch (_) {}
    }
  };
  window.PIXELPAD = sdk;
  window.PIXELSITE = sdk;
  window.addEventListener('message', function (e) {
    var d = e && e.data;
    if (!d || d.source !== 'pixelpad-host' || d.type !== 'init') return;
    if (d.coin) st.coin = { name: String(d.coin.name || ''), ticker: String(d.coin.ticker || ''), imageUrl: String(d.coin.imageUrl || '') };
    st.muted = !!d.muted; st.started = true; st.full = !!d.full;
    for (var i = 0; i < st.fns.length; i++) try { st.fns[i](st); } catch (_) {}
  });
  var rdy = function () { try { window.parent.postMessage({ source: 'pixelpad-game', type: 'ready' }, '*'); } catch (_) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rdy, { once: true }); else setTimeout(rdy, 0);
})();
</script>`;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const segments = url.pathname.split('/').filter(Boolean);
    const slug = segments[0];
    if (!slug) {
      return new Response('PixelSite Sealed Game Sandbox Worker OK', { status: 200 });
    }

    const version = url.searchParams.get('v') || '';
    const upstream = `${env.MAIN_APP_ORIGIN.replace(/\/$/, '')}/api/raw-game/${encodeURIComponent(slug)}${version ? `?v=${encodeURIComponent(version)}` : ''}`;
    const res = await fetch(upstream);
    if (!res.ok) {
      return new Response('Game build not found', { status: 404 });
    }

    const rawHtml = await res.text();
    const injected = rawHtml.includes('<head>')
      ? rawHtml.replace('<head>', `<head>${PRELUDE}`)
      : `<!DOCTYPE html><html><head><meta charset="utf-8">${PRELUDE}</head><body>${rawHtml}</body></html>`;

    return new Response(injected, {
      status: 200,
      headers: {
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
          "base-uri 'none'",
          "form-action 'none'",
          `frame-ancestors ${env.MAIN_APP_ORIGIN} http://localhost:3000`
        ].join('; '),
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer'
      }
    });
  }
};
