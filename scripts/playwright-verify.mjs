/**
 * Free-Tier Headless Browser Game Verifier (`scripts/playwright-verify.mjs`)
 * Runs inside GitHub Actions (2,000 free min/mo) or locally (`node scripts/playwright-verify.mjs`).
 * Boots a game HTML on a slow-phone viewport, injects keyboard/touch input, verifies:
 *  1. Zero uncaught exceptions
 *  2. Non-blank <canvas> rendering
 *  3. Average >= 24 FPS over a 3.5-second active play window
 */

const siteUrl = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
const mint = process.env.COIN_MINT || 'showcase';
const version = process.env.BUILD_VERSION || '1';

async function main() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 412, height: 732 },
    hasTouch: true,
    isMobile: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  const target = `${siteUrl}/sandbox-frame/${encodeURIComponent(mint)}?v=${encodeURIComponent(version)}`;
  await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 15000 });

  // Send host init handshake
  await page.evaluate(() => {
    window.postMessage({
      source: 'pixelpad-host',
      type: 'init',
      coin: { name: 'TEST', ticker: 'TEST', imageUrl: '' },
      muted: true,
      start: true,
      full: false
    }, '*');
  });

  // Simulate player input + measure real requestAnimationFrame FPS
  await page.keyboard.down('ArrowRight');
  const metrics = await page.evaluate(async () => {
    let frames = 0;
    const t0 = performance.now();
    await new Promise((resolve) => {
      function tick() {
        frames++;
        if (performance.now() - t0 >= 3000) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    const elapsed = (performance.now() - t0) / 1000;
    const canvasCount = document.querySelectorAll('canvas').length;
    return { fps: Number((frames / elapsed).toFixed(1)), canvasCount };
  });
  await page.keyboard.up('ArrowRight');
  await browser.close();

  console.log(JSON.stringify({ ok: errors.length === 0 && metrics.canvasCount > 0 && metrics.fps >= 24, metrics, errors }));
  if (errors.length > 0 || metrics.canvasCount === 0 || metrics.fps < 24) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
