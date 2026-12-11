import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchBrief, isValidMint } from './api';
import { PRESETS } from './demoData';
import { assessRisk, fmtAge, fmtPrice, fmtUsd } from './risk';
import type { BriefResult } from './types';

function Sparkline({ closes }: { closes: number[] }) {
  if (closes.length < 2) return null;
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;
  const points = closes
    .map((v, i) => `${(i / (closes.length - 1)) * 100},${34 - ((v - min) / range) * 30}`)
    .join(' ');
  const rising = closes[closes.length - 1] >= closes[0];
  return (
    <svg className="spark" viewBox="0 0 100 36" preserveAspectRatio="none" aria-label="24h price sparkline">
      <polyline points={points} fill="none" strokeWidth="1.6" className={rising ? 'spark-up' : 'spark-down'} />
    </svg>
  );
}

function shortAddress(address: string): string {
  return address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-6)}` : address;
}

export default function App() {
  const [input, setInput] = useState(PRESETS[2].mint); // BONK by default
  const [result, setResult] = useState<BriefResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const run = useCallback(async (mint: string) => {
    const clean = mint.trim();
    if (!isValidMint(clean)) {
      setError('That does not look like a Solana mint address (base58, 32–44 characters).');
      return;
    }
    setError(null);
    setLoading(true);
    setCopied(false);
    try {
      setResult(await fetchBrief(clean));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void run(PRESETS[2].mint);
  }, [run]);

  const brief = result?.brief;
  const risk = useMemo(() => (brief ? assessRisk(brief) : null), [brief]);

  const copySummary = useCallback(async () => {
    if (!brief || !risk || !result) return;
    const flags = risk.topFlags.map((f) => `• ${f.label}: ${f.detail}`).join('\n');
    const text = [
      `Solana Token Risk Brief — ${brief.name} (${brief.symbol})`,
      `Mint: ${brief.mint}`,
      `Risk score: ${risk.score}/100 (${risk.band})`,
      `Price ${fmtPrice(brief.priceUsd)} · Liquidity ${fmtUsd(brief.mainPool?.reserveUsd ?? brief.totalReserveUsd)} · 24h volume ${fmtUsd(brief.mainPool?.volume24hUsd ?? brief.volume24hUsd)}`,
      flags || '• No major risk flags detected.',
      `Data: ${result.source === 'live' ? 'CoinGecko onchain (Solana)' : 'demo sample data'}. Not financial advice.`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }, [brief, risk, result]);

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">CoinGecko Long Tail · Analytics</p>
        <h1>Solana Token Risk Brief</h1>
        <p className="sub">
          Paste a Solana token mint address. Get a transparent risk brief — every
          deduction shows its reason. No wallet, no trading, no black box.
        </p>
      </header>

      <section className="panel input-panel">
        <label htmlFor="mint">Token mint address</label>
        <div className="input-row">
          <input
            id="mint"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void run(input)}
            placeholder="e.g. DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"
            spellCheck={false}
            autoComplete="off"
          />
          <button type="button" onClick={() => void run(input)} disabled={loading}>
            {loading ? 'Checking…' : 'Get risk brief'}
          </button>
        </div>
        <div className="presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.mint}
              type="button"
              className="chip"
              onClick={() => {
                setInput(preset.mint);
                void run(preset.mint);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      {brief && risk && result && (
        <>
          <section className="card" aria-label="Shareable summary card">
            <div className="card-head">
              <div className="identity">
                {brief.imageUrl && <img src={brief.imageUrl} alt="" className="token-img" />}
                <div>
                  <h2>
                    {brief.name} <span className="symbol">{brief.symbol}</span>
                  </h2>
                  <p className="mint" title={brief.mint}>{shortAddress(brief.mint)} · Solana</p>
                </div>
              </div>
              <span className={`badge ${result.source}`}>
                {result.source === 'live' ? 'Live CoinGecko data' : 'Demo data'}
              </span>
            </div>
            {result.source === 'demo' && (
              <p className="demo-note">
                Sample numbers for demonstration. {result.demoReason} Add a CoinGecko
                API key on the server to switch to live data.
              </p>
            )}

            <div className="score-row">
              <div className={`score band-${risk.band.split(' ')[0].toLowerCase()}`}>
                <span className="score-num">{risk.score}</span>
                <span className="score-max">/100</span>
                <span className="score-band">{risk.band}</span>
              </div>
              <div className="score-side">
                <Sparkline closes={brief.closes} />
                <p className="price-line">
                  {fmtPrice(brief.priceUsd)}
                  {brief.mainPool?.priceChange24hPct !== null &&
                    brief.mainPool?.priceChange24hPct !== undefined && (
                      <span className={brief.mainPool.priceChange24hPct >= 0 ? 'up' : 'down'}>
                        {' '}
                        {brief.mainPool.priceChange24hPct >= 0 ? '+' : ''}
                        {brief.mainPool.priceChange24hPct.toFixed(1)}% 24h
                      </span>
                    )}
                </p>
              </div>
            </div>

            <h3>Top risk flags</h3>
            {risk.topFlags.length === 0 ? (
              <p className="ok">No major risk flags detected from available data.</p>
            ) : (
              <ul className="flags">
                {risk.topFlags.map((flag) => (
                  <li key={flag.label}>
                    <strong>{flag.label}</strong> <span className="pts">−{flag.points}</span>
                    <br />
                    <span className="flag-detail">{flag.detail}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="card-foot">
              <span>Solana Token Risk Brief · CoinGecko onchain data</span>
              <button type="button" className="ghost" onClick={() => void copySummary()}>
                {copied ? 'Copied ✓' : 'Copy summary'}
              </button>
            </div>
          </section>

          <section className="panel">
            <h3>Market &amp; pool</h3>
            <dl className="grid">
              <div><dt>Main pool</dt><dd>{brief.mainPool ? `${brief.mainPool.name}${brief.mainPool.dex ? ` · ${brief.mainPool.dex}` : ''}` : '—'}</dd></div>
              <div><dt>Pool liquidity</dt><dd>{fmtUsd(brief.mainPool?.reserveUsd ?? null)}</dd></div>
              <div><dt>Total reserve</dt><dd>{fmtUsd(brief.totalReserveUsd)}</dd></div>
              <div><dt>24h volume</dt><dd>{fmtUsd(brief.mainPool?.volume24hUsd ?? brief.volume24hUsd)}</dd></div>
              <div><dt>Pool age</dt><dd>{fmtAge(brief.mainPool?.createdAt ?? null)}</dd></div>
              <div><dt>FDV</dt><dd>{fmtUsd(brief.fdvUsd)}</dd></div>
              <div><dt>Market cap</dt><dd>{fmtUsd(brief.marketCapUsd)}</dd></div>
            </dl>
          </section>

          <section className="panel">
            <h3>Holders &amp; security</h3>
            <dl className="grid">
              <div><dt>Holders</dt><dd>{brief.holders.count?.toLocaleString('en-US') ?? '—'}</dd></div>
              <div><dt>Top 10 hold</dt><dd>{brief.holders.top10Pct !== null ? `${brief.holders.top10Pct.toFixed(1)}%` : '—'}</dd></div>
              <div><dt>Mint authority</dt><dd>{brief.security.mintAuthority ? (brief.security.mintAuthority === 'yes' ? 'Active' : `Active (${shortAddress(brief.security.mintAuthority)})`) : 'Renounced / none'}</dd></div>
              <div><dt>Freeze authority</dt><dd>{brief.security.freezeAuthority ? (brief.security.freezeAuthority === 'yes' ? 'Active' : `Active (${shortAddress(brief.security.freezeAuthority)})`) : 'Renounced / none'}</dd></div>
              <div><dt>GT score</dt><dd>{brief.security.gtScore !== null ? `${brief.security.gtScore.toFixed(0)}/100` : '—'}</dd></div>
            </dl>
          </section>

          <section className="panel">
            <h3>How the score was calculated</h3>
            <p className="muted">Start at 100. Subtract only for observable risk factors:</p>
            {risk.deductions.length === 0 ? (
              <p className="ok">No deductions. Score stays at 100.</p>
            ) : (
              <ul className="deductions">
                {risk.deductions.map((d) => (
                  <li key={d.label}>
                    <span className="pts">−{d.points}</span>
                    <span>
                      <strong>{d.label}.</strong> <span className="flag-detail">{d.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <footer className="foot">
        <p>
          Data from CoinGecko onchain endpoints for the Solana network. Risk scores
          are heuristics for research, not financial advice. Always verify on-chain
          before interacting with any token.
        </p>
      </footer>
    </main>
  );
}
