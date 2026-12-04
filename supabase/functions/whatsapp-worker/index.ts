const env = (name: string) => Deno.env.get(name) ?? '';
const project = env('SUPABASE_URL');
const sandbox = 'https://syowzuezyhpowklpyntl.supabase.co';
const dbKey = env('SUPABASE_SERVICE_ROLE_KEY');
const workerToken = env('WHATSAPP_WORKER_TOKEN');
const metaToken = env('WHATSAPP_ACCESS_TOKEN');
const version = env('WHATSAPP_GRAPH_VERSION');
const phoneId = env('WHATSAPP_PHONE_NUMBER_ID');
const allowed = new Set(env('WHATSAPP_ALLOWED_SENDERS').split(',').map(s => s.trim()).filter(Boolean));
const encoder = new TextEncoder();

async function tokenMatches(header: string) {
  const [received, expected] = await Promise.all([header, 'Bearer ' + workerToken]
    .map(token => crypto.subtle.digest('SHA-256', encoder.encode(token))));
  const a = new Uint8Array(received), b = new Uint8Array(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function rpc(name: string, params = {}) {
  const response = await fetch(project + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {apikey:dbKey, Authorization:'Bearer ' + dbKey, 'Content-Type':'application/json'},
    body: JSON.stringify(params), redirect: 'error', signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Queue unavailable');
  return response.json();
}

Deno.serve(async request => {
  if (project !== sandbox || !dbKey || workerToken.length < 32 || !metaToken
    || !/^v\d+\.\d+$/.test(version) || !/^\d{5,20}$/.test(phoneId) || !allowed.size) {
    return new Response(null,{status:503});
  }
  if (request.method !== 'POST') return new Response(null,{status:405});
  if (!await tokenMatches(request.headers.get('Authorization') ?? '')) return new Response(null,{status:403});
  try {
    const [job] = await rpc('bot_whatsapp_claim');
    if (!job) return new Response(null,{status:204});
    let state = 'review';
    if (allowed.has(job.sender)) {
      try {
        const sent = await fetch('https://graph.facebook.com/' + version + '/' + phoneId + '/messages', {
          method:'POST', headers:{Authorization:'Bearer ' + metaToken,'Content-Type':'application/json'},
          body:JSON.stringify({messaging_product:'whatsapp',to:job.sender,type:'text',text:{body:job.reply}}),
          redirect:'error',signal:AbortSignal.timeout(8000),
        });
        if (sent.ok) state = 'sent';
      } catch {
        // An ambiguous transport result is left for review to avoid a duplicate send.
      }
    }
    if (!await rpc('bot_whatsapp_finish',{p_id:job.message_id,p_state:state})) throw new Error('Queue state changed');
    return new Response(null,{status:state === 'sent' ? 204 : 202});
  } catch {
    return new Response(null,{status:503});
  }
});
