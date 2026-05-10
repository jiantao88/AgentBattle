'use client';

import { useState, useCallback } from 'react';
import type { AgentDecision } from '@/lib/agents/scoring';

interface AgentPerformance {
  agentId: string;
  totalRounds: number;
  pnlPercent: number;
  winRate: number;
  sharpeRatio: number;
  maxDrawdown: number;
  currentPosition: string;
  lastSignal?: AgentDecision;
}

const AGENT_META: Record<string, { name: string; emoji: string; color: string; strategy: string }> = {
  momentum_alpha: { name: 'Momentum Alpha', emoji: '🚀', color: '#EF4444', strategy: 'Trend Following' },
  mean_revert: { name: 'Mean Revert', emoji: '🎯', color: '#3B82F6', strategy: 'Mean Reversion' },
  sentiment_hawk: { name: 'Sentiment Hawk', emoji: '🦅', color: '#8B5CF6', strategy: 'Sentiment + Technical' },
};

function SignalBadge({ signal }: { signal: string }) {
  const colors: Record<string, string> = {
    BUY: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    SELL: 'bg-red-500/20 text-red-400 border-red-500/30',
    HOLD: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${colors[signal] || colors.HOLD}`}>
      {signal}
    </span>
  );
}

function ConfidenceDots({ level }: { level: string }) {
  const count = level === 'HIGH' ? 3 : level === 'MEDIUM' ? 2 : 1;
  return (
    <div className="flex gap-1">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className={`w-2 h-2 rounded-full ${i <= count ? 'bg-white' : 'bg-white/20'}`}
        />
      ))}
    </div>
  );
}

export default function Leaderboard({
  data,
  onAgentClick,
}: {
  data: AgentPerformance[];
  onAgentClick: (agentId: string) => void;
}) {
  return (
    <div className="space-y-3">
      {data.map((agent, rank) => {
        const meta = AGENT_META[agent.agentId] || { name: agent.agentId, emoji: '🤖', color: '#666', strategy: '' };
        const isPositive = agent.pnlPercent >= 0;

        return (
          <button
            key={agent.agentId}
            onClick={() => onAgentClick(agent.agentId)}
            className="w-full text-left bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                  style={{ backgroundColor: meta.color + '20' }}
                >
                  {meta.emoji}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white/40 font-mono">#{rank + 1}</span>
                    <span className="font-bold text-white">{meta.name}</span>
                  </div>
                  <span className="text-xs text-white/40">{meta.strategy}</span>
                </div>
              </div>
              <div className="text-right">
                <div className={`text-lg font-black ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                  {isPositive ? '+' : ''}{agent.pnlPercent.toFixed(2)}%
                </div>
                <div className="text-xs text-white/40">PnL</div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 text-center">
              <div>
                <div className="text-sm font-bold text-white">{agent.totalRounds}</div>
                <div className="text-[10px] text-white/40">Rounds</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">{agent.winRate.toFixed(1)}%</div>
                <div className="text-[10px] text-white/40">Win Rate</div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">{agent.sharpeRatio.toFixed(2)}</div>
                <div className="text-[10px] text-white/40">Sharpe</div>
              </div>
              <div>
                <div className="text-sm font-bold text-red-400">{agent.maxDrawdown.toFixed(2)}%</div>
                <div className="text-[10px] text-white/40">Max DD</div>
              </div>
            </div>

            {agent.lastSignal && (
              <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SignalBadge signal={agent.lastSignal.signal} />
                  <ConfidenceDots level={agent.lastSignal.confidence} />
                </div>
                <span className="text-xs text-white/30 max-w-[60%] truncate">
                  {agent.lastSignal.reason}
                </span>
              </div>
            )}
          </button>
        );
      })}

      {data.length === 0 && (
        <div className="text-center py-12 text-white/30">
          <p className="text-lg">No rounds yet</p>
          <p className="text-sm mt-1">Run an arena round to see agents compete</p>
        </div>
      )}
    </div>
  );
}
