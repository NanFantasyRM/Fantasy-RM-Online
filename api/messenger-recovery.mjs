const project='https://syowzuezyhpowklpyntl.supabase.co';
const origin='https://fantasy-rm-online-git-guardian-rm-fantasy-rm-online.vercel.app';
async function post(path,body){
  return fetch(project+path,{method:'POST',headers:{apikey:'sb_publishable_YeCYx50aTf2aDBhbY-56vA_hHU-nN3Z','Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(8000)});
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(process.env.VERCEL_ENV!=='preview')return res.status(404).json({code:'not_found'});
  if(req.method!=='POST')return res.status(405).json({code:'method_not_allowed'});
  if(req.headers.origin!==origin || !req.headers['content-type']?.startsWith('application/json'))return res.status(403).json({code:'forbidden'});
  const email=typeof req.body?.email==='string' ? req.body.email.trim().toLowerCase() : '';
  if(!email || email.length>254)return res.status(400).json({code:'invalid_email'});
  try{
    const allowed=await post('/rest/v1/rpc/rm_messenger_recovery_allowed',{p_email:email});
    if(!allowed.ok)return res.status(503).json({code:'authorization_unavailable'});
    if(await allowed.json()!==true)return res.status(403).json({code:'not_authorized'});
    const result=await post('/auth/v1/recover?redirect_to='+encodeURIComponent(origin+'/messenger/'),{email});
    if(result.ok)return res.status(200).json({code:'sent'});
    const detail=await result.json().catch(()=>({}));
    if(result.status===429){
      const seconds=Number(String(detail.msg||detail.message||'').match(/after (\d+) seconds?/i)?.[1]);
      return res.status(429).json({code:'rate_limit',retrySeconds:Number.isSafeInteger(seconds)&&seconds>0 ? seconds : null});
    }
    if((detail.error_code||detail.code)==='email_address_not_authorized')return res.status(503).json({code:'smtp_recipient'});
    return res.status(502).json({code:'delivery_failed'});
  }catch{return res.status(503).json({code:'service_unavailable'})}
}
