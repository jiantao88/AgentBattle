'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DecisionCard from '@/components/arena/DecisionCard';

const AGENT_META: Record<string, { name: string; emoji: string; color: string; strategy: string; description: string }> = {
  momentum_alpha: {
    name: 'Momentum Alpha',
    emoji: '🚀',
    color: '#EF4444',
    strategy: 'Trend Following',
    description: 'Aggressive trend-following agent. Buys strength, sells weakness. Follows SMA crossovers with RSI confirmation.',
  },
  mean_revert: {
    name: 'Mean Revert',
    emoji: '🎯',
    color: '#3B82F6',
    strategy: 'Mean Reversion',
    description: 'Conservative contrarian agent. Buys oversold conditions, sells overbought. Waits for RSI and Bollinger Band extremes.',
  },
  sentiment_hawk: {
    name: 'Sentiment Hawk',
    emoji: '🦅',
    color: '#8B5CF6',
    strategy: 'Sentiment + Technical',
    description: 'Balanced agent combining sentiment signals with technical confirmation. Focuses on volume divergences and trend shifts.',
  },
};

export default function AgentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const agentId = params.agentId as string;
  const meta = AGENT_META[agentId];

  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/arena/agent/${agentId}/history`);
        const data = await res.json();
        setHistory(data.history || []);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [agentId]);

  if (!meta) {
    return (
      <div className="min-h-screen bg-[#0A0A0F] text-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-xl">Agent not found</p>
          <button onClick={() => router.push('/')} className="text-purple-400 hover:underline">
            Back to Arena
          </button>
        </div>
      </div>
    );
  }

  const signals = history.map((d: any) => d.signal);
  const buys = signals.filter((s: string) => s === 'BUY').length;
  const sells = signals.filter((s: string) => s === 'SELL').length;
  const holds = signals.filter((s: string) => s === 'HOLD').length;

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <header className="border-b border-white/5 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            onClick={() => router.push('/')}
            className="text-white/40 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
              style={{ backgroundColor: meta.color + '20' }}
            >
              {meta.emoji}
            </div>
            <div>
              <h1 className="text-xl font-black">{meta.name}</h1>
              <p className="text-xs text-white/40">{meta.strategy}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Agent Info */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-6">
          <p className="text-sm text-white/60">{meta.description}</p>
          {history.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/5">
              <div className="text-center">
                <div className="text-emerald-400 font-bold text-lg">{buys}</div>
                <div className="text-xs text-white/40">BUY signals</div>
              </div>
              <div className="text-center">
                <div className="text-red-400 font-bold text-lg">{sells}</div>
                <div className="text-xs text-white/40">SELL signals</div>
              </div>
              <div className="text-center">
                <div className="text-amber-400 font-bold text-lg">{holds}</div>
                <div className="text-xs text-white/40">HOLD signals</div>
              </div>
            </div>
          )}
        </div>

        {/* Decision History */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Decision History</h2>
          {loading ? (
            <div className="text-center py-12 text-white/30 animate-pulse">Loading...</div>
          ) : history.length > 0 ? (
            <div className="space-y-2">
              {history.map((d: any, i: number) => (
                <DecisionCard key={i} decision={d} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-white/30">
              <p>No decisions yet</p>
              <button
                onClick={() => router.push('/')}
                className="text-purple-400 hover:underline mt-2 text-sm"
              >
                Run an arena round first
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
