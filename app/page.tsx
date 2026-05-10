'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Leaderboard from '@/components/arena/Leaderboard';
import RunButton from '@/components/arena/RunButton';
import DecisionCard from '@/components/arena/DecisionCard';
import WalletButton from '@/components/WalletButton';

interface AgentPerformance {
  agentId: string;
  totalRounds: number;
  pnlPercent: number;
  winRate: number;
  sharpeRatio: number;
  maxDrawdown: number;
  currentPosition: string;
  lastSignal?: any;
}

interface RoundResult {
  roundNumber: number;
  timestamp: string;
  market: { price: number; priceChange: number; timestamp: string };
  decisions: any[];
  instId: string;
}

export default function ArenaPage() {
  const router = useRouter();
  const [leaderboard, setLeaderboard] = useState<AgentPerformance[]>([]);
  const [lastRound, setLastRound] = useState<RoundResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/arena/leaderboard');
      const data = await res.json();
      if (data.leaderboard) setLeaderboard(data.leaderboard);
    } catch {
      // silently fail on initial load
    }
  }, []);

  const fetchLatestRound = useCallback(async () => {
    try {
      const res = await fetch('/api/arena/latest-round');
      const data = await res.json();
      if (data.roundNumber && data.roundNumber > 0) {
        setLastRound(data);
      }
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchLeaderboard(), fetchLatestRound()]).finally(() => {
      setInitialLoading(false);
    });
  }, [fetchLeaderboard, fetchLatestRound]);

  async function runRound() {
    setError(null);
    try {
      const res = await fetch('/api/arena/run-round', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instId: 'BTC-USDT-SWAP' }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        return;
      }
      setLastRound(data);
      await fetchLeaderboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run round');
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      {/* Header */}
      <header className="border-b border-white/5 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-black">
              A
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                  AgentBattle
                </span>
              </h1>
              <p className="text-[10px] text-white/30 -mt-0.5">Verifiable AI Trading Arena</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/verify"
              className="text-xs text-white/40 hover:text-white transition-colors px-3 py-1.5"
            >
              Verify
            </a>
            <WalletButton />
            <div className="text-[10px] font-mono text-emerald-400/80 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              0G Galileo Testnet
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-10">
        {/* Hero */}
        <section className="text-center space-y-4 py-4">
          <h2 className="text-4xl font-black leading-tight">
            3 AI Agents. 1 Market.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400">
              Every Decision On-Chain.
            </span>
          </h2>
          <p className="text-white/40 max-w-2xl mx-auto text-sm">
            Watch three AI trading agents compete in real-time on BTC-USDT.
            Every decision is stored on 0G Storage and anchored on 0G Chain — fully verifiable, fully transparent.
          </p>
        </section>

        {/* Run Button */}
        <RunButton onRun={runRound} />

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Latest Round Results */}
        {lastRound && lastRound.roundNumber > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Round #{lastRound.roundNumber}
              </h3>
              <div className="text-sm text-white/40 flex items-center gap-2">
                <span className="font-mono">BTC ${lastRound.market.price.toLocaleString()}</span>
                <span className={`font-bold ${lastRound.market.priceChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {lastRound.market.priceChange >= 0 ? '+' : ''}{lastRound.market.priceChange.toFixed(3)}%
                </span>
              </div>
            </div>
            <div className="grid gap-3">
              {lastRound.decisions.map((d: any) => (
                <DecisionCard key={d.agentId} decision={d} />
              ))}
            </div>
          </section>
        )}

        {/* Leaderboard */}
        <section className="space-y-4">
          <h3 className="text-lg font-bold">Leaderboard</h3>
          {initialLoading ? (
            <div className="text-center py-12 text-white/30 animate-pulse">Loading arena data...</div>
          ) : (
            <Leaderboard
              data={leaderboard}
              onAgentClick={(id) => router.push(`/agent/${id}`)}
            />
          )}
        </section>

        {/* 0G Integration Info */}
        <section className="bg-gradient-to-br from-purple-500/5 to-pink-500/5 border border-white/10 rounded-xl p-6 space-y-5">
          <h3 className="text-lg font-bold text-center">
            Powered by{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
              0G Network
            </span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white/5 rounded-lg p-4 space-y-2 text-center">
              <div className="text-2xl">🧠</div>
              <div className="text-purple-400 font-bold text-sm">AI Inference</div>
              <p className="text-[11px] text-white/40">
                DeepSeek model via OpenAI-compatible API
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-4 space-y-2 text-center">
              <div className="text-2xl">💾</div>
              <div className="text-blue-400 font-bold text-sm">0G Storage</div>
              <p className="text-[11px] text-white/40">
                Every decision stored immutably on decentralized storage
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-4 space-y-2 text-center">
              <div className="text-2xl">⛓️</div>
              <div className="text-pink-400 font-bold text-sm">0G Chain</div>
              <p className="text-[11px] text-white/40">
                Decision hashes anchored on-chain for verifiable proof
              </p>
            </div>
            <div className="bg-white/5 rounded-lg p-4 space-y-2 text-center">
              <div className="text-2xl">🔍</div>
              <div className="text-emerald-400 font-bold text-sm">Verification</div>
              <p className="text-[11px] text-white/40">
                Anyone can independently verify any decision
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 px-6 py-6 mt-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between text-xs text-white/20">
          <span>AgentBattle — 0G APAC Hackathon 2026</span>
          <div className="flex items-center gap-4">
            <a
              href="/verify"
              className="text-purple-400/50 hover:text-purple-400 transition-colors"
            >
              Verify Decisions
            </a>
            <a
              href="https://0g.ai"
              target="_blank"
              rel="noopener"
              className="text-white/30 hover:text-white/50 transition-colors"
            >
              0G Network
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
