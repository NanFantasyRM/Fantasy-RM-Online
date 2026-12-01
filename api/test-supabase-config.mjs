const expectedUrl = "https://syowzuezyhpowklpyntl.supabase.co";

export default function handler(req, res) {
  const url = process.env.RM_TEST_SUPABASE_URL;
  const anonKey = process.env.RM_TEST_SUPABASE_PUBLISHABLE_KEY || '';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') return res.status(405).end();
  if (url !== expectedUrl || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(anonKey)) {
    return res.status(503).end('// Preview database configuration unavailable.');
  }
  return res.status(200).end('window.RM_TEST_SUPABASE_CONFIG = ' + JSON.stringify({ url, anonKey }) + ';');
}
