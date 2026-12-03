/* FantasyRM — Avisos do servidor.
   Quando alguém ganha equipamento, pet ou deusa Amarelo/Laranja/Abissal, todos os jogadores online
   veem um banner no topo. Detecta itens novos comparando o que o personagem tem (bag, equipados,
   pets e cartas de deusa), então funciona para drop, baú, invocação, missão, correio etc. */
(function(){
'use strict';
const HIGH={Amarelo:'Amarelo',legendary:'Amarelo',Laranja:'Laranja',orange:'Laranja',Abissal:'Abissal',abyssal:'Abissal',Vermelho:'Abissal'};
const LOOK={Amarelo:{c:'250,204,21',k:'✦ LENDÁRIO ✦'},Laranja:{c:'251,146,60',k:'✦ MÍTICO ✦'},Abissal:{c:'239,68,68',k:'✦ ABISSAL ✦'}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lastP=null,seen=new Set(),enabled=true,since=new Date(Date.now()-15000).toISOString(),shown=new Set(),queue=[],busy=false;

function goddessRarity(name){try{const r=gdNames.findIndex(row=>row.includes(name));return r>=0?gdRar[r]:''}catch(e){return ''}}
function owned(){
  const out=[];if(!P)return out;
  const gear=[...(Array.isArray(P.bag)?P.bag:[]),...Object.values(P.equip||{})].filter(x=>x&&typeof x==='object');
  gear.forEach(x=>{if(x.id==null)x.id=Date.now()+Math.random();out.push({key:'e:'+x.id,kind:'equip',name:x.name,rar:HIGH[x.rar]})});
  (Array.isArray(P.pets)?P.pets:[]).forEach(p=>{if(p&&p.id!=null)out.push({key:'p:'+p.id,kind:'pet',name:p.name,rar:HIGH[p.rar]})});
  (P.goddesses&&Array.isArray(P.goddesses.cards)?P.goddesses.cards:[]).forEach(c=>{if(c&&c.id!=null)out.push({key:'g:'+c.id,kind:'goddess',name:c.name,rar:HIGH[goddessRarity(c.name)]})});
  return out;
}
async function announce(list){
  if(!enabled||typeof sb==='undefined'||!sb||typeof onlineUser==='undefined'||!onlineUser)return;
  for(const it of list){
    const {error}=await sb.from('server_announcements').insert({user_id:onlineUser.id,character_name:String(P.name||P.cls||'Herói').slice(0,24),kind:it.kind,item_name:String(it.name||'Item').slice(0,60),rarity:it.rar});
    if(error){if(/relation|does not exist|schema cache/i.test(error.message||''))enabled=false;console.warn('Aviso do servidor:',error.message);break}
  }
  poll();
}
function scan(){
  try{
    if(typeof P==='undefined'||!P)return;
    const items=owned();
    if(P!==lastP){lastP=P;seen=new Set(items.map(x=>x.key));return}   // personagem novo/carregado: só registra
    const fresh=items.filter(x=>!seen.has(x.key));
    fresh.forEach(x=>seen.add(x.key));
    const high=fresh.filter(x=>x.rar).slice(0,5);
    if(high.length)announce(high);
  }catch(e){console.warn('serverNews scan:',e)}
}
async function poll(){
  if(!enabled||typeof sb==='undefined'||!sb||typeof onlineUser==='undefined'||!onlineUser||document.hidden)return;
  const {data,error}=await sb.from('server_announcements').select('id,character_name,kind,item_name,rarity,created_at').gt('created_at',since).order('created_at',{ascending:true}).limit(10);
  if(error){if(/relation|does not exist|schema cache/i.test(error.message||''))enabled=false;return}
  (data||[]).forEach(a=>{if(shown.has(a.id))return;shown.add(a.id);since=a.created_at>since?a.created_at:since;queue.push(a)});
  next();
}
function text(a){
  const n='<b>'+esc(a.character_name)+'</b>',i='<span class="sn-item">'+esc(a.item_name)+'</span>';
  if(a.kind==='pet')return n+' despertou o pet '+i+' com a bênção da Deusa de Aetheria!';
  if(a.kind==='goddess')return n+' recebeu a bênção da deusa '+i+'!';
  return n+' foi abençoado pela Deusa de Aetheria e ganhou '+i+'!';
}
function artFor(a){
  try{
    if(a.kind==='pet'){const f=typeof PET_IMAGE_FILES!=='undefined'&&PET_IMAGE_FILES[a.item_name];return f?'pets/'+encodeURIComponent(f):''}
    if(a.kind==='goddess')return typeof gdArt==='function'?gdArt(a.item_name):'';
    const n=String(a.item_name||''),type=/capuz|m[aá]scara|diadema|elmo|capacete|coroa/i.test(n)?'Elmo':/manto|armadura|traje|peitoral|t[uú]nica/i.test(n)?'Armadura':/sapato|bota|cal[cç]ado/i.test(n)?'Botas':/anel|an[eé]is/i.test(n)?'Anel':'Arma';
    return typeof equipArtPath==='function'?equipArtPath({name:n,rar:a.rarity,type}):'';
  }catch(e){return ''}
}
function css(){
  if(document.getElementById('snCSS'))return;const st=document.createElement('style');st.id='snCSS';
  st.textContent='#snBanner{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);z-index:2147483647;width:min(94vw,520px);transform:translate(-50%,-30px);opacity:0;pointer-events:none;transition:transform .45s cubic-bezier(.2,1.4,.4,1),opacity .35s}'+
  '#snBanner.on{transform:translate(-50%,0);opacity:1}'+
  '#snBanner .in{position:relative;overflow:hidden;display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:16px;border:1px solid rgba(var(--sc),.8);background:radial-gradient(120% 140% at 0 0,rgba(var(--sc),.35),transparent 60%),linear-gradient(160deg,#1a2a52,#0a1226);box-shadow:0 0 0 1px rgba(0,0,0,.4),0 10px 30px rgba(0,0,0,.55),0 0 26px rgba(var(--sc),.45);font-family:"Nunito Sans",system-ui,sans-serif;color:#eef3ff}'+
  '#snBanner .in:after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.22) 50%,transparent 65%);transform:translateX(-100%);animation:snShine 1.6s .3s ease-out}'+
  '@keyframes snShine{to{transform:translateX(100%)}}'+
  '#snBanner .ic{width:60px;height:60px;flex:0 0 60px;border-radius:14px;display:grid;place-items:center;font-size:30px;border:1.5px solid rgb(var(--sc));background:radial-gradient(circle at 50% 40%,rgba(var(--sc),.45),#0a0e22 72%);box-shadow:0 0 14px rgba(var(--sc),.6);overflow:hidden}'+
  '#snBanner .ic img{width:84%;height:84%;object-fit:contain;object-position:center;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6))}'+
  '#snBanner .ic.god{height:82px}#snBanner .ic.god img{width:96%;height:96%;object-fit:contain}'+
  '#snBanner .k{font:700 10px Cinzel,serif;letter-spacing:.22em;color:rgb(var(--sc))}'+
  '#snBanner .t{font-size:13.5px;line-height:1.35}#snBanner b{color:#fff}#snBanner .sn-item{font-weight:900;color:rgb(var(--sc))}';
  document.head.appendChild(st);
}
function next(){
  if(busy||!queue.length)return;busy=true;css();
  const a=queue.shift(),L=LOOK[a.rarity]||LOOK.Amarelo,icon=a.kind==='pet'?'🐾':a.kind==='goddess'?'👼':'⚔️';
  let el=document.getElementById('snBanner');if(!el){el=document.createElement('div');el.id='snBanner';el.setAttribute('role','status');document.body.appendChild(el)}
  el.style.setProperty('--sc',L.c);
  const art=artFor(a);
  el.innerHTML='<div class="in"><span class="ic'+(a.kind==='goddess'?' god':'')+'">'+(art?'<img src="'+esc(art)+'" alt="'+esc(a.item_name)+'" onerror="this.replaceWith(document.createTextNode(\''+icon+'\'))">':icon)+'</span><div><div class="k">'+L.k+'</div><div class="t">'+text(a)+'</div></div></div>';
  requestAnimationFrame(()=>el.classList.add('on'));
  setTimeout(()=>{el.classList.remove('on');setTimeout(()=>{busy=false;next()},450)},5500);
}
setInterval(scan,2000);
setInterval(poll,10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
window.FRMServerNews={scan,poll,test(a){queue.push(Object.assign({id:'t'+Date.now(),character_name:'Herói',kind:'equip',item_name:'Lâmina Celestial',rarity:'Amarelo'},a||{}));next()}};
})();
