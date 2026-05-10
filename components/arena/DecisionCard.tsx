'use client';

import type { AgentDecision } from '@/lib/agents/scoring';

const AGENT_META: Record<string, { name: string; emoji: string; color: string }> = {
  momentum_alpha: { name: 'Momentum Alpha', emoji: '🚀', color: '#EF4444' },
  mean_revert: { name: 'Mean Revert', emoji: '🎯', color: '#3B82F6' },
  sentiment_hawk: { name: 'Sentiment Hawk', emoji: '🦅', color: '#8B5CF6' },
};

function SignalBadge({ signal }: { signal: string }) {
  const colors: Record<string, string> = {
    BUY: 'bg-emerald-500/20 text-emerald-400',
    SELL: 'bg-red-500/20 text-red-400',
    HOLD: 'bg-amber-500/20 text-amber-400',
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold ${colors[signal] || colors.HOLD}`}>
      {signal}
    </span>
  );
}

export default function DecisionCard({ decision }: { decision: AgentDecision }) {
  const meta = AGENT_META[decision.agentId] || { name: decision.agentId, emoji: '🤖', color: '#666' };
  const chainScanBase = process.env.NEXT_PUBLIC_0G_NETWORK === 'mainnet'
    ? 'https://chainscan.0g.ai'
    : 'https://chainscan-galileo.0g.ai';
  const storageScanBase = process.env.NEXT_PUBLIC_0G_NETWORK === 'mainnet'
    ? 'https://storagescan.0g.ai'
    : 'https://storagescan-galileo.0g.ai';

  return (
    <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span>{meta.emoji}</span>
          <span className="font-semibold text-white text-sm">{meta.name}</span>
          <SignalBadge signal={decision.signal} />
        </div>
        <span className="text-xs text-white/30 font-mono">
          {new Date(decision.timestamp).toLocaleString()}
        </span>
      </div>

      <p className="text-sm text-white/60">{decision.reason}</p>

      <div className="flex gap-4 text-xs text-white/40">
        <span>Price: ${decision.price.toLocaleString()}</span>
        <span>SL: {decision.stopLoss}</span>
        <span>TP: {decision.takeProfit}</span>
        <span>Risk: {decision.riskScore}/10</span>
      </div>

      {(decision.storageRootHash || decision.chainTxHash) && (
        <div className="flex gap-3 pt-2 border-t border-white/5 text-xs">
          {decision.storageRootHash && (
            <a
              href={`${storageScanBase}/tx/${decision.storageRootHash}`}
              target="_blank"
              rel="noopener"
              className="text-purple-400 hover:text-purple-300 flex items-center gap-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
              Storage Proof
            </a>
          )}
          {decision.chainTxHash && (
            <a
              href={`${chainScanBase}/tx/${decision.chainTxHash}`}
              target="_blank"
              rel="noopener"
              className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              Chain Anchor
            </a>
          )}
        </div>
      )}
    </div>
  );
}
