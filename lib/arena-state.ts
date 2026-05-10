/**
 * Arena State
 *
 * In-memory storage for the arena leaderboard and decision history.
 * Persisted to a JSON file for demo stability across restarts.
 */

import type { AgentDecision, AgentPerformance } from './agents/scoring';
import { getPerformance } from './agents/scoring';
import { AGENTS } from './agents/agent-config';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

const DATA_DIR = join(process.cwd(), '.arena-data');
const STATE_FILE = join(DATA_DIR, 'state.json');

interface RoundSnapshot {
  roundNumber: number;
  timestamp: string;
  market: { price: number; priceChange: number; timestamp: string };
  decisions: AgentDecision[];
  instId: string;
}

interface ArenaState {
  decisions: AgentDecision[];
  roundCount: number;
  latestRound?: RoundSnapshot;
}

let state: ArenaState = { decisions: [], roundCount: 0 };
let loaded = false;

async function ensureLoaded(): Promise<void> {
  if (loaded) return;
  try {
    const raw = await readFile(STATE_FILE, 'utf-8');
    state = JSON.parse(raw);
  } catch {
    state = { decisions: [], roundCount: 0 };
  }
  loaded = true;
}

async function persist(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify(state, null, 2));
}

export async function addDecisions(decisions: AgentDecision[]): Promise<void> {
  await ensureLoaded();
  state.decisions.push(...decisions);
  state.roundCount++;
  await persist();
}

export async function setLatestRound(round: RoundSnapshot): Promise<void> {
  await ensureLoaded();
  state.latestRound = round;
  await persist();
}

export async function getLatestRound(): Promise<RoundSnapshot | undefined> {
  await ensureLoaded();
  return state.latestRound;
}

export async function getLeaderboard(): Promise<AgentPerformance[]> {
  await ensureLoaded();
  return AGENTS.map((agent) => {
    const perf = getPerformance(agent.id);
    const history = state.decisions.filter((d) => d.agentId === agent.id);
    const lastSignal = history[history.length - 1] || undefined;
    return { agentId: agent.id, ...perf, lastSignal };
  }).sort((a, b) => b.pnlPercent - a.pnlPercent);
}

export async function getAgentHistory(agentId: string): Promise<AgentDecision[]> {
  await ensureLoaded();
  return state.decisions
    .filter((d) => d.agentId === agentId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function getRoundCount(): Promise<number> {
  await ensureLoaded();
  return state.roundCount;
}

export async function resetArena(): Promise<void> {
  state = { decisions: [], roundCount: 0 };
  loaded = true;
  await persist();
}
