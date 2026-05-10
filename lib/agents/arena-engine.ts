/**
 * Arena Engine
 *
 * Orchestrates a full arena round:
 * 1. Fetch market data from OKX
 * 2. Compute technical indicators
 * 3. Run all 3 agents through 0G Compute (parallel)
 * 4. Store each decision on 0G Storage
 * 5. Anchor each decision hash on 0G Chain
 * 6. Update scoring and leaderboard
 */

import { fetchOHLCV } from '../market/okx-fetcher';
import { buildSnapshot, type MarketSnapshot } from '../market/indicators';
import { buildAnalysisPrompt } from './prompt-builder';
import { AGENTS, type AgentConfig } from './agent-config';
import { updateScore, type AgentDecision } from './scoring';
import { addDecisions } from '../arena-state';
import { setLatestRound } from '../arena-state';

import { publishJson, sha256Hex } from '../0g/storage';
import { anchorHash } from '../0g/chain';
import { isComputeConfigured } from '../0g/env';

import OpenAI from 'openai';

interface RoundResult {
  roundNumber: number;
  timestamp: string;
  market: MarketSnapshot;
  decisions: AgentDecision[];
  instId: string;
}

async function runAgentInference(
  agent: AgentConfig,
  prompt: string,
): Promise<{ signal: string; confidence: string; reason: string; stop_loss: string; take_profit: string; risk_score: number }> {
  const apiKey = process.env.ZERO_G_COMPUTE_API_KEY || process.env.OPENAI_API_KEY || process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('No AI API key configured');

  let baseURL: string | undefined;
  let model: string;

  if (process.env.ZERO_G_COMPUTE_BASE_URL && process.env.ZERO_G_COMPUTE_API_KEY) {
    baseURL = process.env.ZERO_G_COMPUTE_BASE_URL.replace(/\/+$/, '') + '/v1/proxy';
    model = process.env.ZERO_G_COMPUTE_MODEL || 'qwen3.6-plus';
  } else if (process.env.DEEPSEEK_API_KEY) {
    baseURL = 'https://api.deepseek.com';
    model = 'deepseek-chat';
  } else {
    model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  }

  const client = new OpenAI({
    apiKey,
    ...(baseURL && { baseURL }),
    timeout: 30_000,
  });

  const completion = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: agent.systemPrompt },
      { role: 'user', content: prompt },
    ],
    temperature: agent.temperature,
    max_tokens: 512,
  });

  const content = completion.choices[0]?.message?.content || '';

  const start = content.indexOf('{');
  const end = content.lastIndexOf('}') + 1;

  if (start === -1 || end === 0) {
    return {
      signal: 'HOLD',
      confidence: 'LOW',
      reason: 'Failed to parse model response',
      stop_loss: 'N/A',
      take_profit: 'N/A',
      risk_score: 5,
    };
  }

  try {
    const parsed = JSON.parse(content.slice(start, end));
    return {
      signal: (parsed.signal || 'HOLD').toUpperCase(),
      confidence: (parsed.confidence || 'LOW').toUpperCase(),
      reason: parsed.reason || 'No reason provided',
      stop_loss: String(parsed.stop_loss || 'N/A'),
      take_profit: String(parsed.take_profit || 'N/A'),
      risk_score: Number(parsed.risk_score) || 5,
    };
  } catch {
    return {
      signal: 'HOLD',
      confidence: 'LOW',
      reason: 'JSON parse error in model response',
      stop_loss: 'N/A',
      take_profit: 'N/A',
      risk_score: 5,
    };
  }
}

async function storeAndAnchor(decision: AgentDecision): Promise<{
  storageRootHash?: string;
  storageUri?: string;
  chainTxHash?: string;
  chainBlockNumber?: number;
}> {
  const result: {
    storageRootHash?: string;
    storageUri?: string;
    chainTxHash?: string;
    chainBlockNumber?: number;
  } = {};

  try {
    let storageResult;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        storageResult = await publishJson(decision);
        break;
      } catch (e) {
        if (attempt === 1) throw e;
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
    if (storageResult) {
      result.storageRootHash = storageResult.rootHash;
      result.storageUri = storageResult.storageUri;
    }
  } catch (err) {
    console.error(`[Storage] Failed for ${decision.agentId}:`, err);
  }

  try {
    const dataStr = JSON.stringify(decision);
    const hash = sha256Hex(dataStr);
    const chainResult = await anchorHash(hash);
    result.chainTxHash = chainResult.txHash;
    result.chainBlockNumber = chainResult.blockNumber;
  } catch (err) {
    console.error(`[Chain] Failed for ${decision.agentId}:`, err);
  }

  return result;
}

export async function runArenaRound(instId: string = 'BTC-USDT-SWAP'): Promise<RoundResult> {
  const candles = await fetchOHLCV(instId, '15m', 100);
  const snapshot = buildSnapshot(candles);
  const prompt = buildAnalysisPrompt(snapshot, instId);

  const inferenceResults = await Promise.all(
    AGENTS.map((agent) => runAgentInference(agent, prompt)),
  );

  const decisions: AgentDecision[] = AGENTS.map((agent, i) => ({
    agentId: agent.id,
    signal: inferenceResults[i].signal as AgentDecision['signal'],
    confidence: inferenceResults[i].confidence as AgentDecision['confidence'],
    reason: inferenceResults[i].reason,
    stopLoss: inferenceResults[i].stop_loss,
    takeProfit: inferenceResults[i].take_profit,
    riskScore: inferenceResults[i].risk_score,
    price: snapshot.price,
    timestamp: snapshot.timestamp,
  }));

  const storageEnabled =
    process.env.ZERO_G_CHAIN_PRIVATE_KEY && process.env.ZERO_G_STORAGE_INDEXER_URL;

  if (storageEnabled) {
    // Sequential execution to avoid nonce conflicts on chain
    for (const decision of decisions) {
      const proof = await storeAndAnchor(decision);
      Object.assign(decision, proof);
    }
  }

  for (const d of decisions) {
    updateScore(d.agentId, d.signal, d.price);
  }

  await addDecisions(decisions);

  const { getRoundCount } = await import('../arena-state');
  const roundNumber = await getRoundCount();

  const roundResult = {
    roundNumber,
    timestamp: snapshot.timestamp,
    market: snapshot,
    decisions,
    instId,
  };

  await setLatestRound(roundResult);

  return roundResult;
}

export function isZeroGComputeActive(): boolean {
  return isComputeConfigured();
}
