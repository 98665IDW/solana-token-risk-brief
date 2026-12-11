import type { TokenBrief } from './types';

/**
 * Clearly-labeled sample data, used when no CoinGecko API key is configured
 * or the API is unreachable, so the demo always works. Numbers are
 * illustrative, not live market data.
 */

export interface Preset {
  label: string;
  mint: string;
}

export const PRESETS: Preset[] = [
  { label: 'SOL (wrapped)', mint: 'So11111111111111111111111111111111111111112' },
  { label: 'USDC', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
  { label: 'BONK', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { label: 'JUP', mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
];

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function wave(base: number, points: number, drift: number): number[] {
  return Array.from({ length: points }, (_, i) =>
    base * (1 + drift * (i / points) + 0.03 * Math.sin(i / 3)),
  );
}

const SAMPLES: Record<string, TokenBrief> = {
  So11111111111111111111111111111111111111112: {
    mint: 'So11111111111111111111111111111111111111112',
    name: 'Wrapped SOL',
    symbol: 'SOL',
    imageUrl: null,
    priceUsd: 212.4,
    fdvUsd: 128_000_000_000,
    marketCapUsd: 118_000_000_000,
    totalReserveUsd: 412_000_000,
    volume24hUsd: 890_000_000,
    mainPool: {
      address: '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2',
      name: 'SOL / USDC',
      dex: 'Raydium',
      reserveUsd: 96_000_000,
      volume24hUsd: 210_000_000,
      priceChange24hPct: 2.4,
      createdAt: daysAgo(1400),
    },
    holders: { count: 2_900_000, top10Pct: 18.2 },
    security: { mintAuthority: null, freezeAuthority: null, gtScore: 98 },
    closes: wave(207, 24, 0.025),
  },
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    name: 'USD Coin',
    symbol: 'USDC',
    imageUrl: null,
    priceUsd: 1.0,
    fdvUsd: 9_400_000_000,
    marketCapUsd: 9_400_000_000,
    totalReserveUsd: 380_000_000,
    volume24hUsd: 640_000_000,
    mainPool: {
      address: '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2',
      name: 'SOL / USDC',
      dex: 'Raydium',
      reserveUsd: 96_000_000,
      volume24hUsd: 210_000_000,
      priceChange24hPct: 0.01,
      createdAt: daysAgo(1400),
    },
    holders: { count: 1_850_000, top10Pct: 34.5 },
    security: { mintAuthority: 'BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG', freezeAuthority: '7dGbd2QZcCKcTndnHcYZ2QMGt4KkwfHWBwzfXRoyvY', gtScore: 96 },
    closes: wave(1, 24, 0.0002),
  },
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: {
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    name: 'Bonk',
    symbol: 'BONK',
    imageUrl: null,
    priceUsd: 0.0000214,
    fdvUsd: 1_780_000_000,
    marketCapUsd: 1_720_000_000,
    totalReserveUsd: 24_500_000,
    volume24hUsd: 38_000_000,
    mainPool: {
      address: '2oQw8JvF6k2u1m8vQ8h3yKq7pLZ9xWc4sRt5nVb6dEfGh',
      name: 'BONK / SOL',
      dex: 'Raydium',
      reserveUsd: 8_900_000,
      volume24hUsd: 12_400_000,
      priceChange24hPct: -6.8,
      createdAt: daysAgo(1080),
    },
    holders: { count: 812_000, top10Pct: 24.7 },
    security: { mintAuthority: null, freezeAuthority: null, gtScore: 88 },
    closes: wave(0.000023, 24, -0.07),
  },
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: {
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    name: 'Jupiter',
    symbol: 'JUP',
    imageUrl: null,
    priceUsd: 0.412,
    fdvUsd: 2_900_000_000,
    marketCapUsd: 1_340_000_000,
    totalReserveUsd: 18_200_000,
    volume24hUsd: 9_600_000,
    mainPool: {
      address: '3KJ2sFjJtH7vQ5mN8wXc1pRz4yLb6dEfGh9k2sT5vW8xYz',
      name: 'JUP / SOL',
      dex: 'Meteora',
      reserveUsd: 6_300_000,
      volume24hUsd: 3_100_000,
      priceChange24hPct: 4.1,
      createdAt: daysAgo(690),
    },
    holders: { count: 486_000, top10Pct: 41.3 },
    security: { mintAuthority: null, freezeAuthority: null, gtScore: 91 },
    closes: wave(0.396, 24, 0.04),
  },
};

/** Generic high-risk sample for unknown mints, so flags are visible in demo. */
function genericSample(mint: string): TokenBrief {
  return {
    mint,
    name: 'Sample Token',
    symbol: 'SAMPLE',
    imageUrl: null,
    priceUsd: 0.000842,
    fdvUsd: 842_000,
    marketCapUsd: null,
    totalReserveUsd: 21_400,
    volume24hUsd: 3_900,
    mainPool: {
      address: '9SamplePoolAddress1111111111111111111111111',
      name: 'SAMPLE / SOL',
      dex: 'Raydium',
      reserveUsd: 21_400,
      volume24hUsd: 3_900,
      priceChange24hPct: 63.5,
      createdAt: daysAgo(2.3),
    },
    holders: { count: 214, top10Pct: 71.6 },
    security: {
      mintAuthority: 'SampleMintAuthority11111111111111111111111',
      freezeAuthority: null,
      gtScore: 38,
    },
    closes: wave(0.00051, 24, 0.65),
  };
}

export function demoBrief(mint: string): TokenBrief {
  return SAMPLES[mint] ?? genericSample(mint);
}
