export interface TokenBrief {
  mint: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  priceUsd: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  totalReserveUsd: number | null;
  volume24hUsd: number | null;
  mainPool: {
    address: string;
    name: string;
    dex: string | null;
    reserveUsd: number | null;
    volume24hUsd: number | null;
    priceChange24hPct: number | null;
    createdAt: string | null;
  } | null;
  holders: {
    count: number | null;
    top10Pct: number | null;
  };
  security: {
    mintAuthority: string | null;
    freezeAuthority: string | null;
    gtScore: number | null;
  };
  /** Hourly close prices, oldest first, for the sparkline. */
  closes: number[];
}

export type DataSource = 'live' | 'demo';

export interface BriefResult {
  brief: TokenBrief;
  source: DataSource;
  /** Why demo data was used, when source === 'demo'. */
  demoReason?: string;
}

export interface Deduction {
  points: number;
  label: string;
  detail: string;
}

export interface RiskAssessment {
  score: number; // 0-100, higher = lower risk
  band: 'Lower risk' | 'Moderate risk' | 'High risk' | 'Extreme risk';
  deductions: Deduction[];
  topFlags: Deduction[];
}
