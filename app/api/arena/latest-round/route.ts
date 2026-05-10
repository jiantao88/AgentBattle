import { getLatestRound } from '@/lib/arena-state';

export async function GET() {
  try {
    const round = await getLatestRound();
    return Response.json(round || { roundNumber: 0 });
  } catch (err) {
    console.error('[latest-round] Error:', err);
    return Response.json({ roundNumber: 0 });
  }
}
