'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const AGENT_META: Record<string, { name: string; emoji: string; color: string }> = {
  momentum_alpha: { name: 'Momentum Alpha', emoji: '🚀', color: '#EF4444' },
  mean_revert: { name: 'Mean Revert', emoji: '🎯', color: '#3B82F6' },
  sentiment_hawk: { name: 'Sentiment Hawk', emoji: '🦅', color: '#8B5CF6' },
};

export default function VerifyPage() {
  const router = useRouter();
  const [rootHash, setRootHash] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verify() {
    if (!rootHash.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/arena/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rootHash: rootHash.trim() }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  const chainScanBase = process.env.NEXT_PUBLIC_0G_NETWORK === 'mainnet'
    ? 'https://chainscan-galileo.0g.ai'
    : 'https://chainscan-galileo.0g.ai';
  const storageScanBase = process.env.NEXT_PUBLIC_0G_NETWORK === 'mainnet'
    ? 'https://storagescan.0g.ai'
    : 'https://storagescan-galileo.0g.ai';

  const agentData = result?.data;
  const agentMeta = agentData ? AGENT_META[agentData.agentId] : null;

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
          <h1 className="text-xl font-black">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
              Verify Decision
            </span>
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        <section className="text-center space-y-4">
          <div className="text-4xl">🔍</div>
          <h2 className="text-2xl font-bold">Verify On-Chain Proof</h2>
          <p className="text-white/40 max-w-lg mx-auto text-sm">
            Enter a 0G Storage root hash to download and verify any agent decision.
            Data is fetched directly from 0G decentralized storage.
          </p>
        </section>

        <div className="flex gap-3">
          <input
            type="text"
            value={rootHash}
            onChange={(e) => setRootHash(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && verify()}
            placeholder="0x... (Storage Root Hash)"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-sm text-white placeholder-white/20 focus:border-purple-500 outline-none font-mono"
          />
          <button
            onClick={verify}
            disabled={loading || !rootHash.trim()}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 rounded-xl font-bold text-sm transition-colors whitespace-nowrap"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Fetching...
              </span>
            ) : 'Verify'}
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-red-400 text-sm">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-4">
            {/* Verification Success Banner */}
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-6 text-center">
              <div className="text-4xl mb-2">✓</div>
              <div className="text-emerald-400 font-bold text-lg">Data Retrieved & Verified</div>
              <p className="text-white/40 text-sm mt-1">
                Downloaded {result.byteSize} bytes from 0G Storage in {result.durationMs}ms
              </p>
            </div>

            {/* Agent Decision Summary */}
            {agentData && (
              <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {agentMeta && (
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                        style={{ backgroundColor: agentMeta.color + '20' }}
                      >
                        {agentMeta.emoji}
                      </div>
                    )}
                    <div>
                      <div className="font-bold">{agentMeta?.name || agentData.agentId}</div>
                      <div className="text-xs text-white/40">
                        {new Date(agentData.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                    agentData.signal === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' :
                    agentData.signal === 'SELL' ? 'bg-red-500/20 text-red-400' :
                    'bg-amber-500/20 text-amber-400'
                  }`}>
                    {agentData.signal}
                  </span>
                </div>
                <p className="text-sm text-white/60">{agentData.reason}</p>
                <div className="grid grid-cols-4 gap-3 text-xs text-white/40">
                  <div>
                    <div className="text-white font-mono">${agentData.price?.toLocaleString()}</div>
                    <div>Price</div>
                  </div>
                  <div>
                    <div className="text-white font-mono">{agentData.confidence}</div>
                    <div>Confidence</div>
                  </div>
                  <div>
                    <div className="text-white font-mono">{agentData.stopLoss}</div>
                    <div>Stop Loss</div>
                  </div>
                  <div>
                    <div className="text-white font-mono">{agentData.takeProfit}</div>
                    <div>Take Profit</div>
                  </div>
                </div>
              </div>
            )}

            {/* Proof Hashes */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
              <h3 className="font-bold text-sm">Cryptographic Proof</h3>
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-white/40 mb-1">Storage Root Hash (Merkle Tree)</div>
                  <code className="block text-xs text-purple-400 font-mono break-all bg-black/30 p-3 rounded-lg">
                    {result.storageRootHash}
                  </code>
                </div>
                <div>
                  <div className="text-xs text-white/40 mb-1">Content SHA-256 Hash</div>
                  <code className="block text-xs text-blue-400 font-mono break-all bg-black/30 p-3 rounded-lg">
                    {result.contentHash}
                  </code>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <a
                  href={`${storageScanBase}/tx/${result.storageRootHash}`}
                  target="_blank"
                  rel="noopener"
                  className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                  View on StorageScan
                </a>
              </div>
            </div>

            {/* Raw Data */}
            <details className="bg-white/5 border border-white/10 rounded-xl">
              <summary className="px-6 py-4 font-bold text-sm cursor-pointer hover:text-purple-400 transition-colors">
                Raw Decision Data
              </summary>
              <pre className="text-xs text-white/60 font-mono bg-black/30 p-4 mx-6 mb-6 rounded-lg overflow-auto max-h-96">
                {JSON.stringify(result.data, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </main>
    </div>
  );
}
