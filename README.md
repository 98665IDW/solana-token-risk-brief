# Solana Token Risk Brief

Paste a Solana token mint address and get a transparent, shareable risk
brief: token identity, main pool, liquidity, volume, price change, pool age,
holder concentration, and security flags (mint/freeze authority, GT score) —
summarized in a 0–100 risk score where **every deduction shows its reason**.

Built for the CoinGecko Long Tail hackathon (Analytics, Data & Media track)
on Superteam Earn.

No wallet connect. No trading. No accounts. No database. One page, one flow.

## Demo

- Live demo: https://solana-token-risk-brief-indraw98.vercel.app
- Video (≤ 3 min): added with the Superteam Earn submission

### Screenshots

Desktop — BONK brief with live CoinGecko data (82/100, Lower risk):

![Solana Token Risk Brief on desktop, BONK 82/100 Lower risk with Live CoinGecko data badge](docs/screenshots/desktop-brief.png)

Mobile — the same live brief on a phone-sized screen:

![Solana Token Risk Brief on mobile, BONK 82/100 Lower risk with Live CoinGecko data badge](docs/screenshots/mobile-brief.png)

## Setup

Requirements: Node.js 20+.

```bash
npm install
cp .env.example .env.local   # then fill in COINGECKO_API_KEY
```

Run with the serverless proxy (recommended, live data):

```bash
npx vercel dev
```

Or run the frontend alone (demo data fallback, clearly labeled in the UI):

```bash
npm run dev
```

Production build:

```bash
npm run build
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | For live data | CoinGecko Analyst/Pro API key. Read **server-side only** by `api/coingecko.js`; never exposed to the browser. |
| `COINGECKO_API_BASE` | No | Override API base URL. Defaults to `https://pro-api.coingecko.com/api/v3`. Use `https://api.coingecko.com/api/v3` for a demo key. |

Without a key (or if the API is unreachable) the app falls back to
clearly-labeled sample data, and a visible badge shows **Demo data** instead
of **Live CoinGecko data**. The demo therefore always works.

## How CoinGecko API is used

All data comes from CoinGecko's onchain (GeckoTerminal) endpoints for the
Solana network, fetched through a small serverless proxy
(`api/coingecko.js`) that injects the API key server-side and only allows
read-only Solana onchain paths:

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/networks/solana/tokens/{mint}` | Token identity, price, FDV, market cap, total reserve, 24h volume |
| `GET /onchain/networks/solana/tokens/{mint}/pools` | Pool list; main pool = deepest reserve; liquidity, volume, 24h price change, pool creation time |
| `GET /onchain/networks/solana/tokens/{mint}/info` | Holder count and distribution (top-10 share), mint/freeze authority, GT score |
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour` | 24 hourly closes for the price sparkline |

The risk score is computed client-side from those fields with fully
transparent rules (liquidity depth, pool age, holder concentration, active
authorities, activity ratio, volatility, GT score). Missing data is flagged
as its own deduction rather than silently ignored.

## How Solana is used

The app is Solana-native by design:

- Input is a **Solana token mint address** (base58 validation, 32–44 chars),
  with preset examples (wrapped SOL, USDC, BONK, JUP).
- All market, pool, holder, and security data is CoinGecko's **onchain data
  for the Solana network** — real DEX pools (Raydium, Meteora, Orca, …),
  real holder distribution, and real mint/freeze authority state read from
  Solana token accounts.
- The brief answers the question Solana traders actually ask before touching
  a new token: *can I exit, who can dump on me, and who still controls this
  mint?* — without requiring a wallet connection or any on-chain transaction.

## Architecture

```
Browser (React + Vite, static)
   │  GET /api/coingecko?path=/onchain/networks/solana/tokens/<mint>
   ▼
api/coingecko.js  (Vercel serverless function)
   │  allowlist check + injects COINGECKO_API_KEY header
   ▼
CoinGecko Pro API (onchain / Solana)
```

- `src/App.tsx` — single-page UI: input, presets, shareable summary card,
  market/pool panel, holders & security panel, score breakdown.
- `src/api.ts` — proxy client, defensive parsing, demo fallback.
- `src/risk.ts` — transparent scoring rules and formatters.
- `src/demoData.ts` — labeled sample data so the demo always works.
- `api/coingecko.js` — key-hiding proxy with a strict path allowlist.

Deploy: any static host with serverless functions (Vercel recommended, zero
config). Set `COINGECKO_API_KEY` in the host's environment variables.

## Disclaimer

Risk scores are heuristics for research, not financial advice. Always verify
on-chain before interacting with any token.
