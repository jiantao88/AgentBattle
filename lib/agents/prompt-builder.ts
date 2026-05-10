/**
 * Prompt Builder
 *
 * Formats market data and technical indicators into a structured prompt
 * for AI agents. Ported from deep-trade Python prompt system.
 */

import type { MarketSnapshot } from '../market/indicators';
import { formatPrice } from '../market/okx-fetcher';

export function buildAnalysisPrompt(snapshot: MarketSnapshot, instId: string): string {
  const { price, priceChange, technical: tech, trend, recentCandles } = snapshot;

  const candleLines = recentCandles.slice(-5).map((c, i) => {
    const dir = c.close > c.open ? '▲ Bullish' : '▼ Bearish';
    const change = ((c.close - c.open) / c.open) * 100;
    return `  ${i + 1}. ${dir} | Open: ${formatPrice(c.open)} → Close: ${formatPrice(c.close)} (${change >= 0 ? '+' : ''}${change.toFixed(2)}%)`;
  }).join('\n');

  const rsiLabel = tech.rsi > 70 ? 'OVERBOUGHT' : tech.rsi < 30 ? 'OVERSOLD' : 'NEUTRAL';
  const bbLabel = tech.bbPosition > 0.8 ? 'UPPER ZONE' : tech.bbPosition < 0.2 ? 'LOWER ZONE' : 'MIDDLE ZONE';

  return `## Market Analysis for ${instId}

**Current Price**: ${formatPrice(price)} (${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)}% change)
**Timestamp**: ${snapshot.timestamp}

### Recent Candles
${candleLines}

### Technical Indicators
- SMA(5): ${formatPrice(tech.sma5)} | Price ${price > tech.sma5 ? 'ABOVE' : 'BELOW'}
- SMA(20): ${formatPrice(tech.sma20)} | Price ${price > tech.sma20 ? 'ABOVE' : 'BELOW'}
- SMA(50): ${formatPrice(tech.sma50)} | Price ${price > tech.sma50 ? 'ABOVE' : 'BELOW'}
- RSI(14): ${tech.rsi.toFixed(2)} — ${rsiLabel}
- MACD: ${tech.macd.toFixed(4)} | Signal: ${tech.macdSignal.toFixed(4)} | Histogram: ${tech.macdHistogram.toFixed(4)}
- Bollinger Position: ${(tech.bbPosition * 100).toFixed(1)}% — ${bbLabel}
  - Upper: ${formatPrice(tech.bbUpper)} | Middle: ${formatPrice(tech.bbMiddle)} | Lower: ${formatPrice(tech.bbLower)}
- Volume Ratio: ${tech.volumeRatio.toFixed(2)}x average

### Trend Analysis
- Short-term (SMA20): ${trend.shortTerm.toUpperCase()}
- Medium-term (SMA50): ${trend.mediumTerm.toUpperCase()}
- MACD Direction: ${trend.macd.toUpperCase()}
- Overall: ${trend.overall.replace('_', ' ').toUpperCase()}

### Support & Resistance
- Resistance (20-period high): ${formatPrice(tech.resistance)}
- Support (20-period low): ${formatPrice(tech.support)}
- Price to Resistance: ${(((tech.resistance - price) / price) * 100).toFixed(2)}%
- Price to Support: ${(((price - tech.support) / tech.support) * 100).toFixed(2)}%

Based on this data, provide your trading decision as a JSON object.`;
}
