import type { Deduction, RiskAssessment, TokenBrief } from './types';

/**
 * Transparent risk scoring: start at 100, subtract for each observable risk
 * factor, and show every deduction with its reason. No black box.
 * Missing data is itself flagged, at a smaller penalty.
 */
export function assessRisk(brief: TokenBrief): RiskAssessment {
  const deductions: Deduction[] = [];
  const add = (points: number, label: string, detail: string) =>
    deductions.push({ points, label, detail });

  // Liquidity
  const liq = brief.mainPool?.reserveUsd ?? brief.totalReserveUsd;
  if (liq === null) {
    add(10, 'Liquidity unknown', 'No pool reserve data returned for this token.');
  } else if (liq < 10_000) {
    add(30, 'Very thin liquidity', `Main pool holds about ${fmtUsd(liq)}. Small sells can crash the price.`);
  } else if (liq < 50_000) {
    add(20, 'Thin liquidity', `Main pool holds about ${fmtUsd(liq)}. Exit slippage will be heavy.`);
  } else if (liq < 250_000) {
    add(10, 'Modest liquidity', `Main pool holds about ${fmtUsd(liq)}.`);
  }

  // Pool age
  const created = brief.mainPool?.createdAt ? Date.parse(brief.mainPool.createdAt) : NaN;
  if (Number.isNaN(created)) {
    add(5, 'Pool age unknown', 'Pool creation time was not returned.');
  } else {
    const ageDays = (Date.now() - created) / 86_400_000;
    if (ageDays < 1) {
      add(20, 'Brand-new pool', `Main pool is less than a day old (${ageDays.toFixed(1)}d). Rug and sniper risk is highest here.`);
    } else if (ageDays < 7) {
      add(12, 'Very young pool', `Main pool is ${ageDays.toFixed(1)} days old.`);
    } else if (ageDays < 30) {
      add(6, 'Young pool', `Main pool is ${Math.floor(ageDays)} days old.`);
    }
  }

  // Holder concentration
  const top10 = brief.holders.top10Pct;
  if (top10 === null) {
    add(8, 'Holder concentration unknown', 'Top-10 holder share was not returned.');
  } else if (top10 > 80) {
    add(25, 'Extreme holder concentration', `Top 10 wallets hold ${top10.toFixed(1)}% of supply. One wallet can dump the market.`);
  } else if (top10 > 60) {
    add(15, 'High holder concentration', `Top 10 wallets hold ${top10.toFixed(1)}% of supply.`);
  } else if (top10 > 40) {
    add(8, 'Elevated holder concentration', `Top 10 wallets hold ${top10.toFixed(1)}% of supply.`);
  }

  // Holder count
  const holders = brief.holders.count;
  if (holders !== null) {
    if (holders < 100) {
      add(10, 'Very few holders', `Only ${holders} holders. Distribution is not organic yet.`);
    } else if (holders < 500) {
      add(5, 'Few holders', `${holders} holders.`);
    }
  }

  // Authorities
  if (brief.security.mintAuthority) {
    add(15, 'Mint authority active', 'Supply can still be minted by the authority wallet. Dilution risk.');
  }
  if (brief.security.freezeAuthority) {
    add(15, 'Freeze authority active', 'The authority can freeze holder token accounts. Exit can be blocked.');
  }

  // Trading activity vs liquidity
  const vol = brief.mainPool?.volume24hUsd ?? brief.volume24hUsd;
  if (liq !== null && vol !== null && liq > 0) {
    const ratio = vol / liq;
    if (ratio < 0.02) {
      add(8, 'Near-zero trading activity', `24h volume is ${(ratio * 100).toFixed(1)}% of pool liquidity. Hard to exit at quoted price.`);
    }
  }

  // Price volatility
  const change = brief.mainPool?.priceChange24hPct;
  if (change !== null && change !== undefined) {
    if (Math.abs(change) > 100) {
      add(10, 'Extreme 24h price move', `Price moved ${change.toFixed(0)}% in 24h.`);
    } else if (Math.abs(change) > 50) {
      add(6, 'Large 24h price move', `Price moved ${change.toFixed(0)}% in 24h.`);
    }
  }

  // GeckoTerminal score, when present
  const gt = brief.security.gtScore;
  if (gt !== null && gt < 50) {
    add(10, 'Low GT score', `CoinGecko/GeckoTerminal trust score is ${gt.toFixed(0)}/100.`);
  }

  const total = deductions.reduce((sum, d) => sum + d.points, 0);
  const score = Math.max(0, Math.min(100, 100 - total));
  const band =
    score >= 75 ? 'Lower risk' : score >= 50 ? 'Moderate risk' : score >= 25 ? 'High risk' : 'Extreme risk';
  const topFlags = [...deductions].sort((a, b) => b.points - a.points).slice(0, 3);
  return { score, band, deductions, topFlags };
}

export function fmtUsd(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

export function fmtPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  if (value >= 1) return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (value >= 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toPrecision(3)}`;
}

export function fmtAge(createdAt: string | null): string {
  if (!createdAt) return '—';
  const days = (Date.now() - Date.parse(createdAt)) / 86_400_000;
  if (!Number.isFinite(days)) return '—';
  if (days < 1) return `${(days * 24).toFixed(1)} hours`;
  if (days < 30) return `${days.toFixed(1)} days`;
  if (days < 365) return `${Math.floor(days / 30)} months`;
  return `${(days / 365).toFixed(1)} years`;
}
