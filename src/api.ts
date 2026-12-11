import { demoBrief } from './demoData';
import type { BriefResult, TokenBrief } from './types';

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isValidMint(value: string): boolean {
  return BASE58.test(value.trim());
}

type Json = Record<string, unknown>;

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

/**
 * CoinGecko's token info reports authorities as "yes" / "no", not as
 * addresses. Normalize: "no" (renounced) and missing values become null,
 * "yes" stays as the marker "yes", and a real address passes through.
 */
function authority(value: unknown): string | null {
  const raw = str(value);
  if (!raw || raw.toLowerCase() === 'no') return null;
  return raw;
}

function attrs(node: unknown): Json {
  if (node && typeof node === 'object') {
    const record = node as Json;
    const inner = record.attributes;
    if (inner && typeof inner === 'object') return inner as Json;
    return record;
  }
  return {};
}

async function proxyGet(path: string, params: Record<string, string> = {}): Promise<Json> {
  const query = new URLSearchParams({ path, ...params });
  const response = await fetch(`/api/coingecko?${query.toString()}`);
  if (!response.ok) {
    throw new Error(`proxy_${response.status}`);
  }
  return (await response.json()) as Json;
}

/**
 * Fetch a token brief from CoinGecko onchain data (Solana network) through
 * the serverless proxy. Falls back to clearly-labeled demo data when no API
 * key is configured or the API is unreachable, so the demo always works.
 */
export async function fetchBrief(mint: string): Promise<BriefResult> {
  const clean = mint.trim();
  try {
    const [tokenRes, poolsRes, infoRes] = await Promise.all([
      proxyGet(`/onchain/networks/solana/tokens/${clean}`),
      proxyGet(`/onchain/networks/solana/tokens/${clean}/pools`),
      proxyGet(`/onchain/networks/solana/tokens/${clean}/info`).catch(() => null),
    ]);

    const token = attrs((tokenRes as Json).data);
    const poolList = Array.isArray((poolsRes as Json).data)
      ? ((poolsRes as Json).data as unknown[])
      : [];
    // Main pool = deepest reserve.
    const pools = poolList
      .map((entry) => ({ id: str((entry as Json).id), a: attrs(entry) }))
      .sort((x, y) => (num(y.a.reserve_in_usd) ?? 0) - (num(x.a.reserve_in_usd) ?? 0));
    const main = pools[0];

    const info = infoRes ? attrs((infoRes as Json).data) : {};
    const holders = (info.holders ?? {}) as Json;
    const distribution = (holders.distribution_percentage ?? {}) as Json;

    let closes: number[] = [];
    const poolAddress = main?.id?.split('_').pop() ?? str(main?.a.address);
    if (poolAddress) {
      try {
        const ohlcv = await proxyGet(
          `/onchain/networks/solana/pools/${poolAddress}/ohlcv/hour`,
          { aggregate: '1', limit: '24' },
        );
        const list = (((ohlcv as Json).data as Json)?.attributes as Json)?.ohlcv_list;
        if (Array.isArray(list)) {
          closes = list
            .map((row) => (Array.isArray(row) ? num(row[4]) : null))
            .filter((v): v is number => v !== null)
            .reverse(); // API returns newest first
        }
      } catch {
        closes = [];
      }
    }

    const volume = (token.volume_usd ?? {}) as Json;
    const poolVolume = main ? ((main.a.volume_usd ?? {}) as Json) : {};
    const poolChange = main ? ((main.a.price_change_percentage ?? {}) as Json) : {};

    const brief: TokenBrief = {
      mint: clean,
      name: str(token.name) ?? 'Unknown token',
      symbol: str(token.symbol) ?? '???',
      imageUrl: str(token.image_url),
      priceUsd: num(token.price_usd),
      fdvUsd: num(token.fdv_usd),
      marketCapUsd: num(token.market_cap_usd),
      totalReserveUsd: num(token.total_reserve_in_usd),
      volume24hUsd: num(volume.h24),
      mainPool: main
        ? {
            address: poolAddress ?? '',
            name: str(main.a.name) ?? 'Main pool',
            dex: str(((main.a.dex ?? {}) as Json).name) ?? null,
            reserveUsd: num(main.a.reserve_in_usd),
            volume24hUsd: num(poolVolume.h24),
            priceChange24hPct: num(poolChange.h24),
            createdAt: str(main.a.pool_created_at),
          }
        : null,
      holders: {
        count: num(holders.count),
        top10Pct: num(distribution.top_10),
      },
      security: {
        mintAuthority: authority(info.mint_authority),
        freezeAuthority: authority(info.freeze_authority),
        gtScore: num(info.gt_score),
      },
      closes,
    };
    return { brief, source: 'live' };
  } catch (error) {
    const reason =
      error instanceof Error && error.message === 'proxy_501'
        ? 'No CoinGecko API key configured on the server.'
        : 'CoinGecko API unreachable from here.';
    return { brief: demoBrief(clean), source: 'demo', demoReason: reason };
  }
}
