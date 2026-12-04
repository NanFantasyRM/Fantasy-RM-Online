import test from 'node:test';
import assert from 'node:assert/strict';
import { checkHealth } from './health-check.mjs';
const url = 'https://fantasy-rm-online-1gthf5xyu-fantasy-rm-online.vercel.app';
test('healthy game', async () => {
 const r = await checkHealth(url, async () => new Response('<title>Fantasy RM Online</title>'));
 assert.equal(r.ok,true); assert.equal(r.status,200);
});
test('server unavailable', async () => {
 const r = await checkHealth(url, async () => new Response('Unavailable',{status:503}));
 assert.equal(r.ok,false); assert.equal(r.status,503);
});
test('wrong page', async () => {
 assert.equal((await checkHealth(url,async()=>new Response('<title>Login required</title>'))).ok,false);
});
test('network failure', async () => {
 assert.equal((await checkHealth(url,async()=>{throw new Error('network');})).reason,'network_or_timeout');
});
test('production forbidden', async () => {
 await assert.rejects(checkHealth('https://fantasy-rm-online.vercel.app',async()=>{throw new Error('must not call');}), /Only approved preview/);
});

test('uses the preview token only for the approved request and never follows redirects', async () => {
 const token = 'test-token';
 const result = await checkHealth(url, async (target, options) => {
  assert.equal(target.href, url + '/');
  assert.equal(options.headers['x-vercel-trusted-oidc-idp-token'], token);
  assert.equal(options.redirect, 'manual');
  return Response.redirect('https://vercel.com/sso-api?url=preview', 302);
 }, token);
 assert.equal(result.reason, 'preview_access_required');
 assert.ok(!JSON.stringify(result).includes(token));
});
