const commands = new Map([
  ['/guardian','guardian.report'], ['/sentinel','sentinel.status'], ['/tester','tester.latest'],
  ['/status','bots.status'], ['/relatorio','bots.report'], ['/ajuda','bots.help'],
]);
const encoder = new TextEncoder();
const number = /^[0-9]{5,20}$/;

export function commandFor(input) {
  const normalized = input.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const name = normalized.replace(/\s+rm$/, '');
  if (['guardian','sentinel','tester'].includes(name)) return commands.get('/' + name);
  return commands.get(normalized);
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 512 * 1024) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.length;
  }
  return body;
}

export function createHandler({verifyToken, appSecret, phoneId, allowedSenders}, enqueue) {
  const configured = verifyToken && appSecret && number.test(phoneId)
    && allowedSenders.size > 0 && [...allowedSenders].every(sender => number.test(sender));
  const response = status => new Response(null, {status});
  return async request => {
    if (!configured) return response(503);
    if (request.method === 'GET') {
      const query = new URL(request.url).searchParams;
      const token = query.get('hub.verify_token') || '';
      const challenge = query.get('hub.challenge');
      const a = encoder.encode(token), b = encoder.encode(verifyToken);
      let difference = a.length ^ b.length;
      for (let i = 0; i < b.length; i++) difference |= (a[i] ?? 0) ^ b[i];
      return difference === 0 && query.get('hub.mode') === 'subscribe' && challenge
        ? new Response(challenge) : response(403);
    }
    if (request.method !== 'POST') return response(405);
    const header = request.headers.get('x-hub-signature-256') || '';
    if (!/^sha256=[0-9a-f]{64}$/.test(header)) return response(403);
    const body = await readBody(request).catch(() => null);
    if (!body) return response(400);
    const signature = Uint8Array.from(header.slice(7).match(/../g), hex => parseInt(hex,16));
    const key = await crypto.subtle.importKey('raw', encoder.encode(appSecret),
      {name:'HMAC', hash:'SHA-256'}, false, ['verify']);
    if (!await crypto.subtle.verify('HMAC', key, signature, body)) return response(403);

    const batch = new Map();
    try {
      const event = JSON.parse(new TextDecoder().decode(body));
      if (event?.object !== 'whatsapp_business_account') return response(200);
      for (const entry of event.entry ?? []) {
        for (const change of entry.changes ?? []) {
          if (change.field !== 'messages' || change.value?.metadata?.phone_number_id !== phoneId) continue;
          for (const message of change.value.messages ?? []) {
            if (message.type !== 'text' || !allowedSenders.has(message.from)
              || typeof message.id !== 'string' || !message.id || message.id.length > 255
              || typeof message.text?.body !== 'string') continue;
            const command = commandFor(message.text.body);
            if (command) batch.set(message.id, {id:message.id, from:message.from, command});
          }
        }
      }
    } catch {
      return response(400);
    }
    if (batch.size > 200) return response(413);
    if (batch.size) {
      try {
        await enqueue([...batch.values()]);
      } catch {
        return response(503);
      }
    }
    return response(200);
  };
}
