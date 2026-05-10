import { getAgentHistory } from '@/lib/arena-state';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ agentId: string }> },
) {
  try {
    const { agentId } = await params;
    const history = await getAgentHistory(agentId);
    return Response.json({ agentId, history });
  } catch (err) {
    console.error('[agent-history] Error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to get agent history' },
      { status: 500 },
    );
  }
}
