import { runArenaRound } from '@/lib/agents/arena-engine';

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const instId = body.instId || 'BTC-USDT-SWAP';

    const result = await runArenaRound(instId);

    return Response.json(result);
  } catch (err) {
    console.error('[run-round] Error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Arena round failed' },
      { status: 500 },
    );
  }
}
