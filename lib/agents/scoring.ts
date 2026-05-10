/**
 * Scoring Engine
 *
 * Simulated PnL tracking and performance metrics for agents.
 * Tracks each agent's historical signals and computes returns
 * based on price movements between rounds.
 */

export interface AgentDecision {
  agentId: string;
  signal: 'BUY' | 'SELL' | 'HOLD';
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  reason: string;
  stopLoss: string;
  takeProfit: string;
  riskScore: number;
  price: number;
  timestamp: string;
  storageRootHash?: string;
  storageUri?: string;
  chainTxHash?: string;
  chainBlockNumber?: number;
}

export interface AgentPerformance {
  agentId: string;
  totalRounds: number;
  pnlPercent: number;
  winRate: number;
  sharpeRatio: number;
  maxDrawdown: number;
  currentPosition: 'LONG' | 'SHORT' | 'FLAT';
  lastSignal?: AgentDecision;
}

interface PositionState {
  side: 'LONG' | 'SHORT' | 'FLAT';
  entryPrice: number;
  returns: number[];
}

const positions: Map<string, PositionState> = new Map();

function getOrCreatePosition(agentId: string): PositionState {
  if (!positions.has(agentId)) {
    positions.set(agentId, { side: 'FLAT', entryPrice: 0, returns: [] });
  }
  return positions.get(agentId)!;
}

export function updateScore(agentId: string, signal: AgentDecision['signal'], currentPrice: number): void {
  const pos = getOrCreatePosition(agentId);

  if (pos.side === 'LONG' && (signal === 'SELL' || signal === 'HOLD')) {
    const ret = ((currentPrice - pos.entryPrice) / pos.entryPrice) * 100;
    pos.returns.push(ret);
    pos.side = signal === 'SELL' ? 'SHORT' : 'FLAT';
    pos.entryPrice = signal === 'SELL' ? currentPrice : 0;
  } else if (pos.side === 'SHORT' && (signal === 'BUY' || signal === 'HOLD')) {
    const ret = ((pos.entryPrice - currentPrice) / pos.entryPrice) * 100;
    pos.returns.push(ret);
    pos.side = signal === 'BUY' ? 'LONG' : 'FLAT';
    pos.entryPrice = signal === 'BUY' ? currentPrice : 0;
  } else if (pos.side === 'FLAT' && signal === 'BUY') {
    pos.side = 'LONG';
    pos.entryPrice = currentPrice;
  } else if (pos.side === 'FLAT' && signal === 'SELL') {
    pos.side = 'SHORT';
    pos.entryPrice = currentPrice;
  }
}

export function getPerformance(agentId: string): Omit<AgentPerformance, 'agentId' | 'lastSignal'> {
  const pos = getOrCreatePosition(agentId);
  const returns = pos.returns;

  const totalRounds = returns.length;
  const pnlPercent = returns.reduce((a, b) => a + b, 0);
  const wins = returns.filter((r) => r > 0).length;
  const winRate = totalRounds > 0 ? (wins / totalRounds) * 100 : 0;

  let sharpeRatio = 0;
  if (returns.length > 1) {
    const mean = pnlPercent / returns.length;
    const variance = returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    sharpeRatio = stdDev > 0 ? mean / stdDev : 0;
  }

  let maxDrawdown = 0;
  let peak = 0;
  let cumulative = 0;
  for (const r of returns) {
    cumulative += r;
    if (cumulative > peak) peak = cumulative;
    const drawdown = peak - cumulative;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  }

  return {
    totalRounds,
    pnlPercent: Math.round(pnlPercent * 100) / 100,
    winRate: Math.round(winRate * 10) / 10,
    sharpeRatio: Math.round(sharpeRatio * 100) / 100,
    maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    currentPosition: pos.side,
  };
}

export function resetAllScores(): void {
  positions.clear();
}
