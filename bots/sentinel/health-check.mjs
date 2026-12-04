import { performance } from 'node:perf_hooks';
const approvedPreviewHosts = new Set([
  'fantasy-rm-online-1gthf5xyu-fantasy-rm-online.vercel.app',
  'fantasy-rm-online-mngkzaja7-fantasy-rm-online.vercel.app',
]);

export async function checkHealth(url, request = fetch, oidcToken) {
  const target = new URL(url);
  if (target.protocol !== 'https:' || !approvedPreviewHosts.has(target.host) || target.username || target.password) throw new Error('Only approved preview target allowed');
  const start = performance.now();
  try {
    const headers = oidcToken ? { 'x-vercel-trusted-oidc-idp-token': oidcToken } : undefined;
    const response = await request(target, {
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    const location = response.headers.get('location');
    const protectedPreview = [401, 403].includes(response.status)
      || (location && response.status >= 300 && response.status < 400
        && /^https:\/\/vercel\.com\/(?:sso-api|login)(?:[/?]|$)/i.test(location));
    const html = await response.text();
    const ok = response.ok && /<title>[^<]*Fantasy RM Online/i.test(html);
    return { bot: 'sentinel', ok, status: response.status, latencyMs: Math.round(performance.now()-start), checkedAt: new Date().toISOString(), reason: ok ? 'healthy' : protectedPreview ? 'preview_access_required' : 'unexpected_response' };
  } catch {
    return { bot: 'sentinel', ok: false, latencyMs: Math.round(performance.now()-start), checkedAt: new Date().toISOString(), reason: 'network_or_timeout' };
  }
}
if (process.argv[2]) {
  const result = await checkHealth(process.argv[2], fetch, process.env.VERCEL_OIDC_TOKEN);
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
}
