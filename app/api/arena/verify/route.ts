import { downloadJson, sha256Hex } from '@/lib/0g/storage';

export async function POST(req: Request) {
  try {
    const { rootHash } = await req.json();
    if (!rootHash) {
      return Response.json({ error: 'rootHash is required' }, { status: 400 });
    }

    const result = await downloadJson(rootHash);
    const contentHash = sha256Hex(JSON.stringify(result.data));

    return Response.json({
      data: result.data,
      byteSize: result.byteSize,
      durationMs: result.durationMs,
      storageRootHash: rootHash,
      contentHash,
      verified: true,
    });
  } catch (err) {
    console.error('[verify] Error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Verification failed' },
      { status: 500 },
    );
  }
}
