/**
 * Technical Indicators
 *
 * Pure TypeScript implementations of SMA, RSI, MACD, Bollinger Bands.
 * Ported from deep-trade Python: advice_core/core.py TechnicalAnalyzer
 */

import type { Candle } from './okx-fetcher';

export interface TechnicalData {
  sma5: number;
  sma20: number;
  sma50: number;
  rsi: number;
  macd: number;
  macdSignal: number;
  macdHistogram: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  bbPosition: number;
  volumeRatio: number;
  resistance: number;
  support: number;
}

export interface TrendProfile {
  shortTerm: 'bullish' | 'bearish';
  mediumTerm: 'bullish' | 'bearish';
  macd: 'bullish' | 'bearish';
  overall: 'strong_bullish' | 'strong_bearish' | 'ranging';
  rsiLevel: number;
}

export interface MarketSnapshot {
  price: number;
  timestamp: string;
  high: number;
  low: number;
  volume: number;
  priceChange: number;
  technical: TechnicalData;
  trend: TrendProfile;
  recentCandles: Candle[];
}

function sma(values: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - period + 1);
    const window = values.slice(start, i + 1);
    result.push(window.reduce((a, b) => a + b, 0) / window.length);
  }
  return result;
}

function ema(values: number[], span: number): number[] {
  const k = 2 / (span + 1);
  const result: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    result.push(values[i] * k + result[i - 1] * (1 - k));
  }
  return result;
}

function computeRSI(closes: number[], period: number = 14): number[] {
  const result: number[] = new Array(closes.length).fill(50);
  if (closes.length < period + 1) return result;

  const deltas: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    deltas.push(closes[i] - closes[i - 1]);
  }

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 0; i < period; i++) {
    if (deltas[i] > 0) avgGain += deltas[i];
    else avgLoss += Math.abs(deltas[i]);
  }
  avgGain /= period;
  avgLoss /= period;

  if (avgLoss === 0) result[period] = 100;
  else result[period] = 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period; i < deltas.length; i++) {
    const gain = deltas[i] > 0 ? deltas[i] : 0;
    const loss = deltas[i] < 0 ? Math.abs(deltas[i]) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    if (avgLoss === 0) result[i + 1] = 100;
    else result[i + 1] = 100 - 100 / (1 + avgGain / avgLoss);
  }

  return result;
}

function rollingStd(values: number[], period: number): number[] {
  const means = sma(values, period);
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - period + 1);
    const window = values.slice(start, i + 1);
    const mean = means[i];
    const variance = window.reduce((sum, v) => sum + (v - mean) ** 2, 0) / window.length;
    result.push(Math.sqrt(variance));
  }
  return result;
}

function rollingMax(values: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - period + 1);
    result.push(Math.max(...values.slice(start, i + 1)));
  }
  return result;
}

function rollingMin(values: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - period + 1);
    result.push(Math.min(...values.slice(start, i + 1)));
  }
  return result;
}

export function computeIndicators(candles: Candle[]): TechnicalData {
  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  const volumes = candles.map((c) => c.volume);
  const last = closes.length - 1;

  const sma5 = sma(closes, 5);
  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);

  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const macdSignalLine = ema(macdLine, 9);
  const macdHist = macdLine.map((v, i) => v - macdSignalLine[i]);

  const rsiValues = computeRSI(closes, 14);

  const bbMiddle = sma(closes, 20);
  const bbStd = rollingStd(closes, 20);
  const bbUpper = bbMiddle.map((m, i) => m + bbStd[i] * 2);
  const bbLower = bbMiddle.map((m, i) => m - bbStd[i] * 2);

  const bbRange = bbUpper[last] - bbLower[last];
  const bbPosition = bbRange > 0 ? (closes[last] - bbLower[last]) / bbRange : 0.5;

  const volumeMa = sma(volumes, 20);
  const volumeRatio = volumeMa[last] > 0 ? volumes[last] / volumeMa[last] : 1;

  const resistance = rollingMax(highs, 20);
  const support = rollingMin(lows, 20);

  return {
    sma5: sma5[last],
    sma20: sma20[last],
    sma50: sma50[last],
    rsi: rsiValues[last],
    macd: macdLine[last],
    macdSignal: macdSignalLine[last],
    macdHistogram: macdHist[last],
    bbUpper: bbUpper[last],
    bbMiddle: bbMiddle[last],
    bbLower: bbLower[last],
    bbPosition,
    volumeRatio,
    resistance: resistance[last],
    support: support[last],
  };
}

export function analyzeTrend(candles: Candle[], tech: TechnicalData): TrendProfile {
  const price = candles[candles.length - 1].close;

  const shortTerm = price > tech.sma20 ? 'bullish' : 'bearish';
  const mediumTerm = price > tech.sma50 ? 'bullish' : 'bearish';
  const macdTrend = tech.macd > tech.macdSignal ? 'bullish' : 'bearish';

  let overall: TrendProfile['overall'] = 'ranging';
  if (shortTerm === 'bullish' && mediumTerm === 'bullish') overall = 'strong_bullish';
  else if (shortTerm === 'bearish' && mediumTerm === 'bearish') overall = 'strong_bearish';

  return {
    shortTerm,
    mediumTerm,
    macd: macdTrend,
    overall,
    rsiLevel: tech.rsi,
  };
}

export function buildSnapshot(candles: Candle[]): MarketSnapshot {
  const tech = computeIndicators(candles);
  const trend = analyzeTrend(candles, tech);
  const current = candles[candles.length - 1];
  const previous = candles[candles.length - 2];
  const priceChange = ((current.close - previous.close) / previous.close) * 100;

  return {
    price: current.close,
    timestamp: new Date(current.timestamp).toISOString(),
    high: current.high,
    low: current.low,
    volume: current.volume,
    priceChange,
    technical: tech,
    trend,
    recentCandles: candles.slice(-10),
  };
}
