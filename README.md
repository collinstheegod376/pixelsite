# PixelSite (`$PIXELSITE`) — Free-Tier AI Coin Arcade

Every coin gets a playable browser game on `pump.fun` (Solana Mainnet). Trading creator fees fill the coin's USD game budget (`100%` up to `$100`, then `85% / 15%`), wake the AI at `$20`, and open token-holder update votes every `$5`.

## 1. Run Locally Immediately (`$0`, Zero Keys Needed to Preview)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Until you paste cloud keys into `.env.local`, PixelSite runs out of the box with a local `.data/pixelsite-db.json` database, the live `PIXEL FROG ($PFROG)` showcase cabinet, all 3 starter templates (*Coin Survivors*, *Flip Runner Racing*, *SkySprout*), anonymous `ADJ-ANIMAL-NN` leaderboards, Crews, and dynamic `/card/<scoreId>.png` score cards.

## 2. Wire Up Your `$0` Free-Tier Production Stack

Copy `.env.example` to `.env.local` and fill in:

1. **DeepSeek AI (`DEEPSEEK_API_KEY`):** Powers all 15 AI model choices in the UI (`deepseek-reasoner` for flagship models, `deepseek-chat` for fast models & JSON poll proposals).
2. **Supabase Free Tier (Postgres + Storage, no credit card):** Run `supabase/migrations/20261127000001_pixelsite_init.sql` in your Supabase SQL Editor and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. **Cold Solana Treasury Wallet (`NEXT_PUBLIC_TREASURY_WALLET`):** Paste your **public** Solana address only (never put a private key on the server).
4. **Helius Free Tier (`SOLANA_RPC_URL` + `HELIUS_WEBHOOK_SECRET`):** Set your Helius Mainnet RPC URL and point a Helius webhook for your treasury address to `https://<your-vercel-app>/api/webhooks/helius`.
5. **Isolated Game Sandbox (`sandbox-worker/` on Cloudflare Workers Free Tier):**
   ```bash
   cd sandbox-worker
   npx wrangler deploy
   ```
   Then set `NEXT_PUBLIC_SANDBOX_ORIGIN=https://pixelsite-play.<your-subdomain>.workers.dev` in Vercel so untrusted game iframes run on a completely separate origin from wallets.
6. **Deploy Web App on Vercel Free Tier:** Push to GitHub and import into Vercel (`0` cost). Add `PINATA_JWT` (Pinata free tier) if you want dedicated IPFS metadata uploads for `pump.fun`.
7. **Optional Free Headless Playwright Testing:** `.github/workflows/verify-game.yml` runs 5-second throttled mobile FPS tests on GitHub Actions Free Tier (`2,000` free minutes/month).
