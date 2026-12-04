import { performance } from 'node:perf_hooks';
export async function checkHealth(url, request = fetch) {
  const target = new URL(url);
  if (target.protocol !== 'https:' || target.hostname !== 'fantasy-rm-online-1gthf5xyu-fantasy-rm-online.vercel.app') throw new Error('Only approved preview target allowed');
  const start = performance.now();
  try {
    const response = await request(target, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    const html = await response.text();
    const ok = response.ok && /<title>[^<]*Fantasy RM Online/i.test(html);
    return { bot: 'sentinel', ok, status: response.status, latencyMs: Math.round(performance.now()-start), checkedAt: new Date().toISOString(), reason: ok ? 'healthy' : 'unexpected_response' };
  } catch {
    return { bot: 'sentinel', ok: false, latencyMs: Math.round(performance.now()-start), checkedAt: new Date().toISOString(), reason: 'network_or_timeout' };
  }
}
if (process.argv[2]) {
  const result = await checkHealth(process.argv[2]);
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
}
