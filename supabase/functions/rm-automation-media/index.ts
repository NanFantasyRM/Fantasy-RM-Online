const project = 'https://syowzuezyhpowklpyntl.supabase.co';
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const maximum = 10 * 1024 * 1024;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

async function rpc(name: string, args: Record<string, unknown>) {
  const response = await fetch(project + '/rest/v1/rpc/' + name, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(9000),
    headers: { apikey: key!, authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error('Database request rejected');
  return response.json();
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const token = request.headers.get('x-rm-worker-token');
  if (!key || !token || !/^[a-f0-9]{64}$/.test(token)) return new Response(null, { status: 403 });
  const action = request.headers.get('x-rm-action');
  try {
    if (action === 'session' || action === 'rotate') {
      const digest = request.headers.get('x-rm-next-digest');
      if (action === 'rotate' && !/^[a-f0-9]{64}$/.test(digest ?? '')) return new Response(null, { status: 400 });
      const [session] = await rpc('rm_automation_worker_session', {
        p_token: token, p_next_digest: action === 'rotate' ? digest : null,
      });
      return session ? Response.json(session) : new Response(null, { status: 403 });
    }
    if (action === 'game-roster') {
      const roster = await rpc('rm_automation_game_roster', { p_token: token });
      return roster.length ? Response.json(roster) : new Response(null, { status: 403 });
    }
    if (action === 'claim') return Response.json(await rpc('rm_automation_media_claim', { p_token: token }));

    const id = request.headers.get('x-rm-task') ?? '';
    const lease = request.headers.get('x-rm-lease') ?? '';
    if (!uuid.test(id) || !uuid.test(lease)) return new Response(null, { status: 400 });
    const args = { p_token: token, p_id: id, p_lease: lease };
    if (action === 'capture' || action === 'failed') {
      return Response.json(await rpc('rm_automation_media_update', { ...args, p_stage: action }));
    }
    if (action !== 'upload') return new Response(null, { status: 400 });
    const size = Number(request.headers.get('content-length'));
    if (!Number.isSafeInteger(size) || size < 1 || size > maximum || !request.body) {
      return new Response(null, { status: 413 });
    }
    if (await rpc('rm_automation_media_update', { ...args, p_stage: 'upload' }) !== true) {
      return new Response(null, { status: 409 });
    }
    const target = await rpc('rm_automation_media_upload', { ...args, p_complete: false });
    if (!target || !/^(sentinel|tester)\/0\/[1-9][0-9]*\/request\.(png|webm)$/.test(target)) {
      return new Response(null, { status: 403 });
    }
    const png = target.endsWith('.png');
    const mime = png ? 'image/png' : 'video/webm';
    const duration = request.headers.get('x-rm-duration');
    if (request.headers.get('content-type') !== mime ||
      (png ? duration !== null : !/^\d{2}\.\d{3}$/.test(duration ?? ''))) {
      return new Response(null, { status: 415 });
    }
    // Bound the body even if the caller supplies a misleading Content-Length.
    const reader = request.body.getReader();
    const bytes = new Uint8Array(size);
    let offset = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.length > size) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      bytes.set(value, offset);
      offset += value.length;
    }
    const magic = png ? [137, 80, 78, 71, 13, 10, 26, 10] : [26, 69, 223, 163];
    if (offset !== size || !magic.every((value, index) => bytes[index] === value)) {
      return new Response(null, { status: 415 });
    }
    const reservation = await rpc('rm_automation_media_reserve', { ...args, p_bytes: bytes.length });
    if (reservation !== target) return new Response(null, { status: 409 });
    const stored = await fetch(project + '/storage/v1/object/rm-bot-evidence/' + target, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: { apikey: key, authorization: 'Bearer ' + key, 'content-type': mime, 'x-upsert': 'false' },
      body: bytes,
    });
    if (!stored.ok) return new Response(null, { status: 502 });
    const completed = await rpc('rm_automation_media_upload', {
      ...args, p_complete: true, p_seconds: duration === null ? null : Number(duration),
    });
    return completed === target ? Response.json(true) : new Response(null, { status: 409 });
  } catch {
    return new Response(null, { status: 502 });
  }
});
