// Vercel-style serverless proxy for the CoinGecko onchain API.
//
// The browser calls:  GET /api/coingecko?path=/onchain/networks/solana/tokens/<mint>
// This function injects the COINGECKO_API_KEY server-side and forwards the
// request. The key never reaches the browser or the repo.
//
// Only read-only Solana onchain paths are allowlisted, so the proxy cannot be
// used as a general-purpose CoinGecko relay with someone else's key.

const ALLOWED_PATH =
  /^\/onchain\/networks\/solana\/(tokens\/[1-9A-HJ-NP-Za-km-z]{32,44}(\/pools|\/info)?|pools\/[1-9A-HJ-NP-Za-km-z]{32,44}\/ohlcv\/(minute|hour|day))$/;

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) {
    // No key configured: the frontend falls back to labeled demo data.
    res.status(501).json({ error: 'no_api_key' });
    return;
  }

  const path = typeof req.query.path === 'string' ? req.query.path : '';
  if (!ALLOWED_PATH.test(path)) {
    res.status(400).json({ error: 'path_not_allowed' });
    return;
  }

  const base = (process.env.COINGECKO_API_BASE || 'https://pro-api.coingecko.com/api/v3').replace(/\/$/, '');
  const isDemoBase = base.includes('api.coingecko.com') && !base.includes('pro-api');
  const keyHeader = isDemoBase ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key';

  // Forward only a small set of safe query params (OHLCV shaping).
  const url = new URL(base + path);
  for (const param of ['aggregate', 'limit', 'currency', 'token']) {
    const value = req.query[param];
    if (typeof value === 'string' && /^[a-z0-9]+$/i.test(value)) {
      url.searchParams.set(param, value);
    }
  }

  try {
    const upstream = await fetch(url, {
      headers: { accept: 'application/json', [keyHeader]: apiKey },
    });
    const body = await upstream.text();
    res
      .status(upstream.status)
      .setHeader('content-type', 'application/json')
      .setHeader('cache-control', 's-maxage=60, stale-while-revalidate=300')
      .send(body);
  } catch {
    res.status(502).json({ error: 'upstream_unreachable' });
  }
}
