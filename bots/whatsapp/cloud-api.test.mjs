import { createHmac } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWhatsAppClient, createWhatsAppWebhook, readCommands, verifySubscription } from './cloud-api.mjs';

const phoneId = '1234567';
const from = '5511999999999';
const allow = new Set([from]);

test('verifies subscription only with the configured token', () => {
  const url = 'https://example.test/?hub.mode=subscribe&hub.challenge=abc&hub.verify_token=verify';
  assert.equal(verifySubscription(url, 'verify'), 'abc');
  assert.equal(verifySubscription(url, 'wrong'), null);
  assert.equal(verifySubscription('https://example.test/?hub.mode=subscribe', ''), null);
});

test('authenticates raw webhooks and only accepts allowlisted read-only commands', () => {
  const message = { from, id: 'same', type: 'text', text: { body: '/guardian' } };
  const raw = Buffer.from(JSON.stringify({ object: 'whatsapp_business_account', entry: [{ changes: [{
    field: 'messages', value: { metadata: { phone_number_id: phoneId }, messages: [
      message, message, { ...message, id: 'outside', from: '5511888888888' },
      { ...message, id: 'write', text: { body: '/block' } },
    ] },
  }] }] }));
  const appSecret = 'fixture-secret';
  const signature = 'sha256=' + createHmac('sha256', appSecret).update(raw).digest('hex');
  const config = { appSecret, phoneId, allowedSenders: allow };
  assert.equal(readCommands(raw, 'sha256=wrong', config), null);
  assert.deepEqual(readCommands(raw, signature, config), [{ id: 'same', from, command: 'guardian.report' }]);
  assert.deepEqual(readCommands(raw, signature, { ...config, phoneId: '9876543' }), []);
});

test('uploads media and builds outbound requests without following redirects', async () => {
  const calls = [];
  const client = createWhatsAppClient({
    phoneId, version: 'v99.0', accessToken: 'fixture-token', allowedRecipients: allow,
    request: async (url, options) => {
      calls.push({ url, options });
      return Response.json({ id: 'fixture-media' });
    },
  });
  assert.throws(() => client.send('5511888888888', 'text', { body: 'x' }), /Recipient not allowed/);
  assert.throws(() => client.send(from, 'video', { link: 'https://example.test/raw' }), /media ID/);
  const media = await client.uploadMedia(new Blob(['fixture'], {type: 'image/png'}), 'test.png', 'image/png');
  await client.send(from, 'image', { id: media.id });
  await client.send(from, 'video', { id: 'fixture-video' });
  await client.send(from, 'text', { body: 'Relatório' });
  await client.send(from, 'template', { name: 'status', language: { code: 'pt_BR' } });
  assert.equal(calls.length, 5);
  assert.equal(calls[0].url, 'https://graph.facebook.com/v99.0/' + phoneId + '/media');
  assert.equal(calls[1].options.redirect, 'error');
  assert.equal(JSON.parse(calls[1].options.body).image.id, 'fixture-media');
  assert.equal(calls[4].options.headers.Authorization, 'Bearer fixture-token');
});

test('webhook hands read-only commands to the queue and reports storage failures', async () => {
  const raw = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ changes: [{
    field: 'messages', value: { metadata: { phone_number_id: phoneId }, messages: [
      { from, id: 'test-message', type: 'text', text: { body: '/tester' } },
    ] },
  }] }] });
  const appSecret = 'fixture-secret';
  const signature = 'sha256=' + createHmac('sha256', appSecret).update(raw).digest('hex');
  const incoming = () => new Request('https://example.test/webhook', {
    method: 'POST', body: raw, headers: { 'x-hub-signature-256': signature },
  });
  const config = { appSecret, verifyToken: 'verify', phoneId, allowedSenders: allow };
  const jobs = [];
  const handler = createWhatsAppWebhook(config, batch => jobs.push(...batch));
  assert.equal((await handler(incoming())).status, 200);
  assert.deepEqual(jobs, [{ id: 'test-message', from, command: 'tester.latest' }]);
  assert.equal((await createWhatsAppWebhook(config, () => { throw new Error('queue down'); })(incoming())).status, 503);
});
