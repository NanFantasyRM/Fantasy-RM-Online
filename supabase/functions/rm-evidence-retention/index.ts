const bucket = 'rm-bot-evidence';
const project = 'https://syowzuezyhpowklpyntl.supabase.co';
const retentionMs = 7 * 24 * 60 * 60 * 1000;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!serviceKey) return new Response(null, { status: 403 });
  const headers = { apikey: serviceKey, authorization: 'Bearer ' + serviceKey,
    'content-type': 'application/json' };
  let dryRun = false;
  if (request.headers.get('authorization') !== 'Bearer ' + serviceKey) {
    const ticket = request.headers.get('x-rm-cleanup-ticket') ?? '';
    if (!/^[a-f0-9]{64}$/.test(ticket)) return new Response(null, { status: 403 });
    try {
      const response = await fetch(project + '/rest/v1/rpc/rm_evidence_cleanup_redeem', {
        method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ p_token: ticket }),
      });
      if (!response.ok) return new Response(null, { status: 403 });
      const [authorization] = await response.json();
      if (typeof authorization?.dry_run !== 'boolean') return new Response(null, { status: 403 });
      dryRun = authorization.dry_run;
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  const storage = project + '/storage/v1/object';
  const cutoff = Date.now() - retentionMs;
  let deleted = 0;
  let eligible = 0;
  try {
    for (const bot of ['sentinel', 'tester']) {
      const pending = [bot];
      while (pending.length) {
        const prefix = pending.pop()!;
        let offset = 0;
        const expired: string[] = [];
        while (true) {
          const response = await fetch(storage + '/list/' + bucket, {
            method: 'POST', headers, redirect: 'error',
            body: JSON.stringify({ prefix, limit: 100, offset, sortBy: { column: 'name', order: 'asc' } }),
          });
          if (!response.ok) throw new Error('List returned HTTP ' + response.status);
          const entries = await response.json();
          for (const entry of entries) {
            const path = prefix + '/' + entry.name;
            if (!entry.id && /^(sentinel|tester)\/[0-9]+(?:\/[0-9]+)?$/.test(path)) {
              pending.push(path);
            } else if (entry.id && /^(sentinel|tester)\/[0-9]+\/[0-9]+\/(?:entry|request)\.(png|webm)$/.test(path)
              && Date.parse(entry.created_at) < cutoff) {
              expired.push(path);
            }
          }
          if (entries.length < 100) break;
          offset += entries.length;
        }
        eligible += expired.length;
        if (dryRun) continue;
        for (let index = 0; index < expired.length; index += 100) {
          const prefixes = expired.slice(index, index + 100);
          const response = await fetch(storage + '/' + bucket, {
            method: 'DELETE', headers, redirect: 'error', body: JSON.stringify({ prefixes }),
          });
          if (!response.ok) throw new Error('Delete returned HTTP ' + response.status);
          const removed = await response.json();
          deleted += Array.isArray(removed) ? removed.length : 0;
        }
      }
    }
    return Response.json({ deleted, eligible, dryRun });
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Storage request failed');
    return Response.json({ error: 'retention_failed', deleted }, { status: 502 });
  }
});
