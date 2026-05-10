/**
 * OKX Market Data Fetcher
 *
 * Fetches OHLCV candlestick data from OKX public API (no auth required).
 * Ported from deep-trade Python: advice_core/core.py MarketDataFetcher
 */

export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d';

const OKX_BAR_MAP: Record<string, string> = {
  '1m': '1m',
  '3m': '3m',
  '5m': '5m',
  '15m': '15m',
  '30m': '30m',
  '1h': '1H',
  '2h': '2H',
  '4h': '4H',
  '6h': '6H',
  '12h': '12H',
  '1d': '1D',
  '1w': '1W',
};

export async function fetchOHLCV(
  instId: string = 'BTC-USDT-SWAP',
  timeframe: Timeframe = '15m',
  limit: number = 100,
): Promise<Candle[]> {
  const bar = OKX_BAR_MAP[timeframe];
  if (!bar) throw new Error(`Unsupported timeframe: ${timeframe}`);

  const url = new URL('https://www.okx.com/api/v5/market/candles');
  url.searchParams.set('instId', instId);
  url.searchParams.set('bar', bar);
  url.searchParams.set('limit', String(limit));

  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`OKX API error: ${res.status}`);

  const payload = await res.json();
  if (payload.code !== '0' || !payload.data?.length) {
    throw new Error(`OKX response error: ${JSON.stringify(payload)}`);
  }

  const candles: Candle[] = payload.data.map((c: string[]) => ({
    timestamp: parseInt(c[0]),
    open: parseFloat(c[1]),
    high: parseFloat(c[2]),
    low: parseFloat(c[3]),
    close: parseFloat(c[4]),
    volume: parseFloat(c[5]),
  }));

  return candles.sort((a, b) => a.timestamp - b.timestamp);
}

export function formatPrice(price: number): string {
  return price >= 1 ? price.toFixed(2) : price.toFixed(6);
}
