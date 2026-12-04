import { createHmac, timingSafeEqual } from 'node:crypto';

const commands = new Map([
  ['/guardian', 'guardian.report'],
  ['/sentinel', 'sentinel.status'],
  ['/tester', 'tester.latest'],
]);
const numberPattern = /^\d{5,20}$/;
const verified = (actual, expected) => {
  const a = Buffer.from(actual ?? '');
  const b = Buffer.from(expected ?? '');
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
};

export function verifySubscription(url, token) {
  const { searchParams } = new URL(url);
  if (searchParams.get('hub.mode') !== 'subscribe'
    || !verified(searchParams.get('hub.verify_token'), token)) return null;
  return searchParams.get('hub.challenge');
}

export function readCommands(rawBody, signature, { appSecret, phoneId, allowedSenders }) {
  if (!appSecret) throw new Error('WhatsApp app secret required');
  const digest = createHmac('sha256', appSecret).update(rawBody).digest('hex');
  if (!verified(signature, 'sha256=' + digest)) return null;
  const event = JSON.parse(rawBody);
  const accepted = new Map();
  if (event?.object !== 'whatsapp_business_account') return [];
  for (const entry of event.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== 'messages' || change.value?.metadata?.phone_number_id !== phoneId) continue;
      for (const message of change.value.messages ?? []) {
        if (!numberPattern.test(message.from ?? '') || !allowedSenders.has(message.from)
          || message.type !== 'text' || typeof message.id !== 'string' || !message.id
          || typeof message.text?.body !== 'string') continue;
        const command = commands.get(message.text.body.trim().toLowerCase());
        if (command) accepted.set(message.id, { id: message.id, from: message.from, command });
      }
    }
  }
  return [...accepted.values()];
}

export function createWhatsAppClient({ phoneId, version, accessToken, allowedRecipients, request = fetch }) {
  if (!numberPattern.test(phoneId) || !/^v\d+\.\d+$/.test(version) || !accessToken) {
    throw new Error('Invalid WhatsApp Cloud API configuration');
  }
  const base = 'https://graph.facebook.com/' + version + '/' + phoneId;
  async function post(path, body, contentType) {
    const headers = { Authorization: 'Bearer ' + accessToken };
    if (contentType) headers['Content-Type'] = contentType;
    const response = await request(base + path, {
      method: 'POST', headers, body, redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('WhatsApp Cloud API HTTP ' + response.status);
    return response.json();
  }
  return {
    uploadMedia(file, name, type) {
      if (!(file instanceof Blob) || file.type !== type || !['image/jpeg','image/png','video/mp4'].includes(type)) {
        throw new Error('Unsupported WhatsApp media type');
      }
      const form = new FormData();
      form.set('messaging_product', 'whatsapp');
      form.set('type', type);
      form.set('file', file, name);
      return post('/media', form);
    },
    send(to, type, content) {
      if (!numberPattern.test(to) || !allowedRecipients.has(to)) throw new Error('Recipient not allowed');
      if (!['text','image','video','template'].includes(type)) throw new Error('Unsupported message type');
      if (['image','video'].includes(type) && (typeof content?.id !== 'string' || !content.id)) {
        throw new Error('Uploaded WhatsApp media ID required');
      }
      return post('/messages', JSON.stringify({
        messaging_product: 'whatsapp', to, type, [type]: content,
      }), 'application/json');
    },
  };
}

export function createWhatsAppWebhook(config, enqueue) {
  if (!config.verifyToken || !config.appSecret || !numberPattern.test(config.phoneId)
    || !(config.allowedSenders instanceof Set) || typeof enqueue !== 'function') {
    throw new Error('Invalid WhatsApp webhook configuration');
  }
  return async request => {
    if (request.method === 'GET') {
      const challenge = verifySubscription(request.url, config.verifyToken);
      return challenge === null ? new Response(null, { status: 403 }) : new Response(challenge);
    }
    if (request.method !== 'POST') return new Response(null, { status: 405 });
    const signature = request.headers.get('x-hub-signature-256');
    if (!/^sha256=[a-f0-9]{64}$/.test(signature ?? '')) return new Response(null, { status: 403 });
    if (!request.body) return new Response(null, { status: 400 });
    const reader = request.body.getReader();
    const chunks = [];
    let size = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 512 * 1024) {
          await reader.cancel();
          return new Response(null, { status: 413 });
        }
        chunks.push(value);
      }
    } catch {
      return new Response(null, { status: 400 });
    }
    let batch;
    try {
      batch = readCommands(Buffer.concat(chunks, size), signature, config);
    } catch {
      return new Response(null, { status: 400 });
    }
    if (batch === null) return new Response(null, { status: 403 });
    // The worker's queue must persist inbound message IDs as unique keys across retries.
    if (batch.length) {
      try {
        await enqueue(batch);
      } catch {
        return new Response(null, { status: 503 });
      }
    }
    return new Response(null, { status: 200 });
  };
}
