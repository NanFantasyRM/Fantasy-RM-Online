import { createHandler } from './handler.mjs';

const env = (key: string) => Deno.env.get(key) ?? '';
const projectUrl = env('SUPABASE_URL');
const key = env('SUPABASE_SERVICE_ROLE_KEY');
const testProject = 'https://syowzuezyhpowklpyntl.supabase.co';

Deno.serve(createHandler({
  verifyToken: projectUrl === testProject ? env('WHATSAPP_VERIFY_TOKEN') : '',
  appSecret: env('WHATSAPP_APP_SECRET'),
  phoneId: env('WHATSAPP_PHONE_NUMBER_ID'),
  allowedSenders: new Set(env('WHATSAPP_ALLOWED_SENDERS').split(',').map(s => s.trim()).filter(Boolean)),
}, async (batch: unknown[]) => {
  if (!key || projectUrl !== testProject) throw new Error('Test queue unavailable');
  const response = await fetch(projectUrl + '/rest/v1/rpc/bot_whatsapp_enqueue', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({p_batch: batch}),
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Queue unavailable');
}));
