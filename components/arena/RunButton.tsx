'use client';

import { useState } from 'react';

export default function RunButton({ onRun }: { onRun: () => Promise<void> }) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    try {
      await onRun();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`
        w-full py-4 px-6 rounded-xl font-bold text-lg transition-all
        ${loading
          ? 'bg-white/10 text-white/40 cursor-wait'
          : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40'
        }
      `}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-3">
          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Running Arena Round...
        </span>
      ) : (
        <span className="flex items-center justify-center gap-2">
          <span>⚔️</span>
          Run Arena Round
        </span>
      )}
    </button>
  );
}
