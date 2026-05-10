import { getLeaderboard } from '@/lib/arena-state';

export async function GET() {
  try {
    const leaderboard = await getLeaderboard();
    return Response.json({ leaderboard });
  } catch (err) {
    console.error('[leaderboard] Error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to get leaderboard' },
      { status: 500 },
    );
  }
}
