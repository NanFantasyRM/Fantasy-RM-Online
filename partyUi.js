/* FantasyRM — Grupos online (Dungeons e Boss Mundial).
   - Integrantes com retrato/moldura, nível e PC; líder remove ou passa a liderança
   - Privacidade: Aberto • Aprovação • Convite
   - Chamar jogadores no Chat Mundial ou por Sussurro: a mensagem vira botão "Entrar"
   - Pedidos de entrada (toque no retrato para ver o status) e convites de amigos
   - FRMParty = grupo das Dungeons (até 4) • FRMRaid = Raid do Boss Mundial (até 6) */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('pt-BR');
const PRIV={open:['🔓','Aberto','Qualquer jogador entra direto.'],approval:['✋','Aprovação','Jogadores pedem e você aceita.'],invite:['✉️','Convite','Só entra quem você convidar.']};
const TOKEN=/\[(grupo|raid):([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]/gi;
const online=()=>typeof sb!=='undefined'&&sb&&typeof onlineUser!=='undefined'&&onlineUser;
const me=()=>onlineUser&&onlineUser.id;
const WB_ART='assets/bosses/Boss Mundiall.png',WB_BG='assets/bosses/Fundo Boss mundial.png';
function avatarOf(){try{const a=P.avatar||{},o={};['skin','hair','hairStyle','eyes','face','brow','accent'].forEach(k=>{const n=Number(a[k]);if(Number.isFinite(n))o[k]=Math.max(0,Math.min(20,Math.floor(n)))});return o}catch(e){return null}}
const slotNo=()=>{const n=Number(typeof activeCharacterSlot!=='undefined'?activeCharacterSlot:1);return n>=1&&n<=3?n:1};
const clsName=()=>{try{return currentClassName()}catch(e){return P.cls}};
const pwr=()=>{try{return partyPower()}catch(e){return 0}};
let baseMap=null;
function baseOf(name){if(!baseMap){baseMap={};try{Object.keys(classBranches||{}).forEach(b=>{baseMap[b]=b;(classBranches[b]||[]).forEach(x=>{baseMap[x.name]=b;(classEvo40[x.name]||[]).forEach(e=>baseMap[e.name]=b)})})}catch(e){}}return baseMap[name]||(['Guerreiro','Mago','Arqueiro','Assassino'].includes(name)?name:'Guerreiro')}
function portrait(row,size){try{return rmPortraitHtml({cls:baseOf(row.class_name),avatar:row.avatar||null},{size,frame:row.frame_id||'iniciante'})}catch(e){return '<span class="frp-ph">'+esc(String(row.character_name||'?').charAt(0))+'</span>'}}
const dgOf=i=>{try{return (i===null||i===undefined||i==='')?null:dungeonBosses[Number(i)]||null}catch(e){return null}};
const dgArt=i=>{try{const b=dungeonBosses[Number(i)]||{},a=(typeof RM_DG_ART!=='undefined'&&RM_DG_ART[Number(i)])||{};return a.art||b.image||''}catch(e){return ''}};
const thumb=(src,fallback,cls)=>'<span class="frp-bt '+(cls||'')+'">'+(src?'<img src="'+esc(src)+'" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode(\''+fallback+'\'))">':fallback)+'</span>';
const dgLabel=b=>b?(b.expDungeon?'Câmara da Ascensão (EXP)':b.name):'';
const wbName=()=>{try{return worldBoss.name.split(',')[0]}catch(e){return 'Azrathor'}};

const css=`
.frp{border-radius:16px;border:1px solid rgba(233,196,106,.3);background:radial-gradient(90% 120% at 100% 0,rgba(91,140,255,.14),transparent 60%),linear-gradient(170deg,#15223f,#0b1328);padding:12px;display:flex;flex-direction:column;gap:10px;font-family:'Nunito Sans',system-ui,sans-serif;color:#e8eefc}
.frp-h{display:flex;align-items:center;justify-content:space-between;gap:8px}
.frp-h b{font:700 15px Cinzel,serif;color:#f6d886}
.frp-h small{color:#9fb0cf;font-size:11.5px}
.frp-priv{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;background:rgba(6,11,25,.6);padding:4px;border-radius:12px;border:1px solid rgba(255,255,255,.06)}
.frp-priv button{border:0;border-radius:9px;padding:7px 4px;font:800 11.5px 'Nunito Sans';color:#9fb0cf;background:transparent;cursor:pointer}
.frp-priv button.on{color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743)}
.frp-priv button[disabled]{cursor:default}
.frp-hint{font-size:11.5px;color:#9fb0cf;margin-top:-4px}
.frp-mem{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.frp-m{position:relative;display:flex;gap:8px;align-items:center;padding:8px;border-radius:12px;background:rgba(6,11,25,.55);border:1px solid rgba(255,255,255,.07);min-width:0}
.frp-m.lead{border-color:rgba(233,196,106,.5)}
.frp-m.me{background:linear-gradient(170deg,rgba(91,140,255,.15),rgba(6,11,25,.55))}
.frp-m .pf{flex:0 0 50px;width:50px;height:50px;display:grid;place-items:center;cursor:pointer}
.frp-m .pf .rmPortrait{--portrait-size:46px!important}
.frp-m .tx{min-width:0;flex:1}
.frp-m .tx b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.frp-m .tx small{display:block;font-size:10.5px;color:#9fb0cf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.frp-m .tx em{font-style:normal;font-weight:800;font-size:11px;color:#7cc4ff}
.frp-m .ops{position:absolute;top:4px;right:4px;display:flex;gap:3px}
.frp-m:has(.ops) .tx{padding-right:50px}
.frp-m .ops button{width:24px;height:24px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(6,11,25,.85);color:#e8eefc;font-size:12px;cursor:pointer;padding:0}
.frp-empty{display:flex;align-items:center;justify-content:center;gap:6px;min-height:66px;border-radius:12px;border:1px dashed rgba(233,196,106,.35);color:#f6d886;font:800 12px 'Nunito Sans';background:transparent;cursor:pointer}
.frp-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.frp-btn{border:0;border-radius:12px;padding:10px 8px;font:800 12.5px 'Nunito Sans';cursor:pointer;color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);box-shadow:0 3px 0 #8a6420}
.frp-btn.ghost{color:#e8eefc;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(233,196,106,.3)}
.frp-btn.red{color:#fff;background:linear-gradient(180deg,#ff7a6b,#c0303a);box-shadow:0 3px 0 #7a1820}
.frp-btn.full{grid-column:1/-1}
.frp-req{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:12px;background:rgba(233,196,106,.07);border:1px solid rgba(233,196,106,.3)}
.frp-req>b{font-size:12.5px;color:#f6d886}
.frp-r{display:grid;grid-template-columns:50px 1fr auto;gap:8px;align-items:center}
.frp-r .pf{width:50px;height:50px;display:grid;place-items:center;cursor:pointer}
.frp-r .pf .rmPortrait{--portrait-size:46px!important}
.frp-r .tx b{display:block;font-size:13px}.frp-r .tx small{font-size:10.5px;color:#9fb0cf}
.frp-r .bt{display:flex;gap:5px}
.frp-r .bt button{border:0;border-radius:9px;padding:7px 9px;font:800 11.5px 'Nunito Sans';cursor:pointer}
.frp-r .ok{color:#1c1203;background:linear-gradient(180deg,#8ef0b4,#2fa36b)}
.frp-r .no{color:#fff;background:rgba(255,90,90,.3)}
.frp-ph{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#1a2a52;border:2px solid rgba(233,196,106,.45);font:800 18px Cinzel,serif;color:#f6d886}
#frpModal{position:fixed;inset:0;z-index:2147482500;background:rgba(2,6,18,.7);display:grid;place-items:center;padding:16px}
#frpModal .box{width:min(400px,100%);max-height:80vh;overflow:auto;border-radius:18px;border:1px solid rgba(233,196,106,.4);background:linear-gradient(170deg,#1a2a52,#0a1228);padding:16px;color:#e8eefc;font-family:'Nunito Sans',system-ui,sans-serif;display:flex;flex-direction:column;gap:10px}
#frpModal h3{margin:0;font:700 17px Cinzel,serif;color:#f6d886}
#frpModal p{margin:0;font-size:12.5px;color:#9fb0cf}
#frpModal .opt{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(6,11,25,.55);color:#fff;font:800 13.5px 'Nunito Sans';cursor:pointer;text-align:left}
#frpModal .opt span{font-size:20px}
#frpModal .opt small{display:block;font-weight:600;color:#9fb0cf;font-size:11px}
#frpModal .fr{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:rgba(6,11,25,.55)}
.frp-dg{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:linear-gradient(90deg,rgba(239,68,68,.16),rgba(6,11,25,.55));border:1px solid rgba(239,68,68,.35)}
.frp-bt{flex:0 0 auto;display:grid;place-items:center;width:46px;height:46px;border-radius:12px;overflow:hidden;background:radial-gradient(circle at 50% 35%,rgba(239,68,68,.35),#0a1228 75%);border:1.5px solid rgba(233,196,106,.55);box-shadow:0 0 10px rgba(239,68,68,.25);font-size:22px}
.frp-bt img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.frp-bt.lg{width:58px;height:58px;border-radius:14px}
.frp-bt.none{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.15);box-shadow:none}
#frpModal .opt .frp-bt{font-size:22px}
.frp-dg .tx{flex:1;min-width:0}
.frp-dg .tx small{display:block;font-size:10.5px;color:#9fb0cf;font-weight:700;letter-spacing:.04em}
.frp-dg .tx b{display:block;font:700 14px Cinzel,serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.frp-dg .tx b.none{color:#9fb0cf;font:700 12.5px 'Nunito Sans'}
.frp-dg button{border:0;border-radius:9px;padding:7px 10px;font:800 11.5px 'Nunito Sans';color:#e8eefc;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(233,196,106,.35);cursor:pointer}
.frp-join{display:inline-flex;align-items:center;gap:5px;margin-top:6px;border:0;border-radius:10px;padding:7px 12px;font:800 12px 'Nunito Sans',sans-serif;color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);box-shadow:0 2px 0 #8a6420;cursor:pointer}
.frp-hero{position:relative;border-radius:16px;overflow:hidden;border:1px solid rgba(233,196,106,.35);min-height:150px;display:flex;align-items:flex-end;background:#0a1228 center/cover no-repeat}
.frp-hero img{position:absolute;right:-6%;bottom:0;height:118%;object-fit:contain;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}
.frp-hero .in{position:relative;padding:12px;background:linear-gradient(90deg,rgba(6,11,25,.92),rgba(6,11,25,.55) 65%,transparent);width:100%}
.frp-hero small{color:#f6d886;font:800 10.5px 'Nunito Sans';letter-spacing:.12em}
.frp-hero b{display:block;font:700 18px Cinzel,serif;color:#fff;max-width:65%}
.frp-hero p{margin:4px 0 0;font-size:11.5px;color:#c9d4ec;max-width:78%}
#frpWorld{display:flex;flex-direction:column;gap:12px}
`;
function inject(){if(document.getElementById('frpCSS'))return;const s=document.createElement('style');s.id='frpCSS';s.textContent=css;document.head.appendChild(s)}
let modalOwner=null;
function modal(inner,owner){closeModal();modalOwner=owner;const m=document.createElement('div');m.id='frpModal';m.innerHTML='<div class="box">'+inner+'<button type="button" class="frp-btn ghost" onclick="document.getElementById(\'frpModal\')?.remove()">Fechar</button></div>';m.onclick=e=>{if(e.target===m)closeModal()};document.body.appendChild(m)}
function closeModal(){document.getElementById('frpModal')?.remove()}
async function friends(){
  const {data}=await sb.from('player_friends').select('user_id,friend_id,status').or('user_id.eq.'+me()+',friend_id.eq.'+me()).eq('status','accepted');
  const ids=[...new Set((data||[]).map(f=>f.user_id===me()?f.friend_id:f.user_id))].slice(0,40);
  if(!ids.length)return [];
  const {data:saves}=await sb.from('player_saves').select('user_id,character_name,class_name,level').in('user_id',ids);
  return ids.map(id=>Object.assign({user_id:id,character_name:'Amigo'},(saves||[]).find(s=>s.user_id===id)||{}));
}
const noFriends='<p>Você ainda não tem amigos adicionados. Toque no nome de um jogador (Chat ou Ranking) para adicionar.</p>';

function makeGroup(C){
  const NS=C.ns,FK=C.fk;
  let st={mine:null,group:null,members:[],requests:[]},timer=null,lastReqIds='',busy=false,mountEl=null;
  const isLeader=()=>st.group&&st.group.leader_id===me();
  const target=()=>C.fixedTarget?C.fixedTarget():(()=>{const b=dgOf(st.group&&st.group.target_boss);return b?{name:dgLabel(b),level:b.level,art:dgArt(st.group.target_boss),icon:b.icon,start:'startCoopDungeon('+Number(st.group.target_boss)+')'}:null})();
  async function getMine(){const {data}=await sb.from(C.mem).select('*').eq('user_id',me()).maybeSingle();return data||null}
  async function load(){
    if(!online())return st;
    const mine=await getMine();
    st={mine,group:null,members:[],requests:[]};
    if(!mine)return st;
    const [{data:g},{data:members}]=await Promise.all([sb.from(C.group).select('*').eq('id',mine[FK]).maybeSingle(),sb.from(C.mem).select('*').eq(FK,mine[FK]).order('joined_at')]);
    st.group=g||null;st.members=members||[];
    if(g&&g.leader_id===me()&&mine.role!=='leader')sb.from(C.mem).update({role:'leader'}).eq('user_id',me()).then(()=>{},()=>{});
    if(g&&g.leader_id!==me()&&mine.role==='leader')sb.from(C.mem).update({role:'member'}).eq('user_id',me()).then(()=>{},()=>{});
    if(g&&g.leader_id===me()){const {data:rq}=await sb.from(C.req).select('*').eq(FK,g.id).eq('status','pending').order('created_at');st.requests=rq||[]}
    if(!mine.avatar||mine.char_slot==null)sb.from(C.mem).update({avatar:avatarOf(),char_slot:slotNo()}).eq('user_id',me()).then(()=>{},()=>{});
    return st;
  }
  function memberCard(m){
    const lead=st.group&&m.user_id===st.group.leader_id,mine=m.user_id===me(),q=esc(m.character_name).replaceAll("'","&#39;");
    const ops=isLeader()&&!mine?'<div class="ops"><button title="Tornar líder" onclick="'+NS+'.promote(\''+esc(m.user_id)+'\')">👑</button><button title="Remover" onclick="'+NS+'.kick(\''+esc(m.user_id)+'\',\''+q+'\')">✕</button></div>':'';
    return '<div class="frp-m'+(lead?' lead':'')+(mine?' me':'')+'"><div class="pf" onclick="'+(mine?'showTab(\'character\')':'openPlayerMenu(\''+esc(m.user_id)+'\',\''+q+'\')')+'">'+portrait(m,46)+'</div><div class="tx"><b>'+(lead?'👑 ':'')+esc(m.character_name)+(mine?' (você)':'')+'</b><small>'+esc(m.class_name||'')+' • Nv.'+(Number(m.level)||1)+'</small><em>⚡ PC '+fmt(m.power)+'</em></div>'+ops+'</div>';
  }
  function html(){
    if(!online())return '<div class="frp"><div class="frp-h"><b>'+C.title+'</b></div><div class="frp-hint">Entre em uma conta online para jogar em grupo.</div></div>';
    if(!st.mine){
      return '<div class="frp"><div class="frp-h"><b>'+C.title+'</b><small>'+C.sub+'</small></div><div class="frp-hint">Crie '+C.a+' e chame jogadores pelo chat ou convide seus amigos.</div><div class="frp-priv" id="'+NS+'NewPriv">'+Object.entries(PRIV).map(([k,v])=>'<button type="button" class="'+(k==='approval'?'on':'')+'" data-priv="'+k+'" onclick="'+NS+'.pickNew(this)">'+v[0]+' '+v[1]+'</button>').join('')+'</div><div class="frp-hint" id="'+NS+'NewHint">'+PRIV.approval[2]+'</div><button type="button" class="frp-btn full" onclick="'+NS+'.create()">'+C.createLabel+'</button></div>';
    }
    const g=st.group||{},priv=PRIV[g.privacy]?g.privacy:'approval',n=st.members.length,lead=isLeader(),tb=target();
    let h='<div class="frp"><div class="frp-h"><b>'+C.titleMine+' • '+n+'/'+C.max+'</b><small>'+(lead?'Você é o líder':'Líder: '+esc((st.members.find(m=>m.user_id===g.leader_id)||{}).character_name||'—'))+'</small></div>';
    h+='<div class="frp-dg">'+(tb?thumb(tb.art,tb.icon):thumb('','🎯','none'))+'<div class="tx"><small>'+C.targetKick+'</small>'+(tb?'<b>'+esc(tb.name)+' • Nv. '+tb.level+'+</b>':'<b class="none">'+(lead?'Escolha qual Dungeon o grupo vai fazer':'O líder ainda não escolheu')+'</b>')+'</div>'+(lead&&!C.fixedTarget?'<button type="button" onclick="'+NS+'.dgModal()">'+(tb?'Trocar':'Escolher')+'</button>':'')+'</div>';
    const low=tb?st.members.filter(m=>(Number(m.level)||1)<tb.level).map(m=>m.character_name):[];
    if(low.length)h+='<div class="frp-hint" style="color:#ffb4a8">⚠️ Nível baixo para essa Dungeon: '+low.map(esc).join(', ')+'</div>';
    h+='<div class="frp-priv">'+Object.entries(PRIV).map(([k,v])=>'<button type="button" class="'+(k===priv?'on':'')+'" '+(lead?'onclick="'+NS+'.setPrivacy(\''+k+'\')"':'disabled')+'>'+v[0]+' '+v[1]+'</button>').join('')+'</div><div class="frp-hint">'+PRIV[priv][2]+(lead?'':' (só o líder altera)')+'</div>';
    h+='<div class="frp-mem">'+st.members.map(memberCard).join('')+Array.from({length:Math.max(0,C.max-n)},()=>'<button type="button" class="frp-empty" onclick="'+NS+'.inviteModal()">＋ Convidar</button>').join('')+'</div>';
    if(lead&&st.requests.length)h+='<div class="frp-req"><b>✋ Pedidos para entrar ('+st.requests.length+') • toque no retrato para ver o status</b>'+st.requests.map(r=>{const q=esc(r.character_name).replaceAll("'","&#39;");return '<div class="frp-r"><div class="pf" onclick="openPlayerMenu(\''+esc(r.user_id)+'\',\''+q+'\')">'+portrait(r,46)+'</div><div class="tx"><b>'+esc(r.character_name)+'</b><small>'+esc(r.class_name||'')+' • Nv.'+(Number(r.level)||1)+' • ⚡ PC '+fmt(r.power)+'</small></div><div class="bt"><button class="ok" onclick="'+NS+'.accept(\''+esc(r.id)+'\')">Aceitar</button><button class="no" onclick="'+NS+'.reject(\''+esc(r.id)+'\')">✕</button></div></div>'}).join('')+'</div>';
    h+='<div class="frp-acts">'+(lead&&tb&&!C.hideStart?'<button type="button" class="frp-btn red full" style="background:linear-gradient(180deg,#ff8a5b,#d1452f)" onclick="'+tb.start+'">⚔️ Iniciar '+esc(tb.name)+'</button>':'')+'<button type="button" class="frp-btn" onclick="'+NS+'.callModal()">📣 Chamar jogadores</button><button type="button" class="frp-btn ghost" onclick="'+NS+'.inviteModal()">➕ Convidar amigos</button>'+(lead?'<button type="button" class="frp-btn red full" onclick="'+NS+'.disband()">Desfazer '+C.noun+'</button>':'<button type="button" class="frp-btn red full" onclick="'+NS+'.leave()">Sair '+C.de+'</button>')+'</div></div>';
    return h;
  }
  async function mount(el){
    inject();mountEl=el;if(!el)return;
    el.innerHTML='<div class="frp"><div class="frp-hint">Carregando...</div></div>';
    try{await load()}catch(e){console.warn(NS+' load:',e)}
    if(mountEl===el&&el.isConnected)el.innerHTML=html();
    clearInterval(timer);timer=setInterval(async()=>{if(!mountEl||!mountEl.isConnected){clearInterval(timer);timer=null;return}if(busy||document.getElementById('frpModal'))return;try{await load();if(mountEl.isConnected)mountEl.innerHTML=html()}catch(e){}},6000);
  }
  async function refresh(){if(mountEl&&mountEl.isConnected){await load();mountEl.innerHTML=html()}else C.rerender()}
  async function act(fn,okMsg){if(busy)return;busy=true;try{const r=await fn();if(r&&r.error){toast('Não foi possível: '+(r.error.message||'erro'));return}if(okMsg)toast(okMsg)}catch(e){toast('Não foi possível: '+(e.message||e))}finally{busy=false;refresh()}}
  function callText(){const tb=target();return '📣 '+(P.name||P.cls)+' procura jogadores para '+(tb?tb.name+' (Nv. '+tb.level+'+)':'Dungeon')+'! '+C.Noun+' '+st.members.length+'/'+C.max+' • '+PRIV[st.group?.privacy||'approval'][1]+' ['+C.token+':'+st.group.id+']'}
  const info=()=>({character_name:P.name||P.cls,class_name:clsName(),level:P.level,power:pwr(),avatar:avatarOf(),char_slot:slotNo()});
  const api={
    mount,refresh,closeModal,load:()=>load(),
    pickNew(btn){btn.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===btn));const h=document.getElementById(NS+'NewHint');if(h)h.textContent=PRIV[btn.dataset.priv][2]},
    async create(){
      const priv=document.querySelector('#'+NS+'NewPriv .on')?.dataset.priv||'approval';
      if(P.level<20)return toast('Requer nível 20.');
      await act(async()=>{
        if(await getMine())return {error:{message:'você já está '+C.em}};
        const r=await sb.from(C.group).insert({leader_id:me(),code:C.code(),privacy:priv}).select().single();if(r.error)return r;
        const m=await sb.from(C.mem).insert(Object.assign({[FK]:r.data.id,user_id:me(),role:'leader'},info()));
        if(m.error){await sb.from(C.group).delete().eq('id',r.data.id);return m}
        try{C.onCreate&&C.onCreate()}catch(e){}
      },C.createdMsg);
    },
    setPrivacy(k){if(!isLeader()||!PRIV[k])return;act(()=>sb.from(C.group).update({privacy:k}).eq('id',st.group.id),PRIV[k][0]+' '+C.Noun+' agora: '+PRIV[k][1])},
    dgModal(){
      if(!isLeader()||C.fixedTarget)return;
      const cur=st.group&&st.group.target_boss;let list=[];try{list=dungeonBosses.map((b,i)=>({b,i})).filter(o=>!o.b.petDungeon)}catch(e){}
      modal('<h3>🎯 Dungeon do grupo</h3><p>Aparece no painel e nas chamadas do chat. Jogadores abaixo do nível não conseguem entrar pela chamada.</p>'+list.map(({b,i})=>'<button type="button" class="opt" onclick="'+NS+'.setDg('+i+')"'+(Number(cur)===i&&cur!==null?' style="border-color:#f6d886"':'')+'>'+thumb(dgArt(i),b.icon,'lg')+'<div>'+esc(dgLabel(b))+'<small>Nv. '+b.level+'+'+(b.expDungeon?' • 4 entradas por dia':' • 5 fases')+'</small></div></button>').join('')+'<button type="button" class="opt" onclick="'+NS+'.openWorld()">'+thumb(WB_ART,'🌑','lg')+'<div>Boss Mundial • '+esc(wbName())+'<small>Nv. 20+ • Raid de até 6 jogadores (grupo separado)</small></div></button>'+(cur!==null&&cur!==undefined?'<button type="button" class="opt" onclick="'+NS+'.setDg(null)"><span class="frp-bt lg none">✖️</span><div>Sem Dungeon definida</div></button>':''));
    },
    openWorld(){closeModal();showTab('world')},
    setDg(i){if(!isLeader())return;closeModal();const b=dgOf(i);act(()=>sb.from(C.group).update({target_boss:b?Number(i):null}).eq('id',st.group.id),b?'🎯 Dungeon do grupo: '+dgLabel(b):'Dungeon do grupo removida.')},
    kick(uid,name){if(!isLeader()||!confirm('Remover '+name+' '+C.de+'?'))return;act(()=>sb.from(C.mem).delete().eq(FK,st.group.id).eq('user_id',uid),name+' saiu '+C.de+'.')},
    promote(uid){if(!isLeader())return;const m=st.members.find(x=>x.user_id===uid);if(!m||!confirm('Passar a liderança para '+m.character_name+'?'))return;act(async()=>{const r=await sb.from(C.group).update({leader_id:uid}).eq('id',st.group.id);if(!r.error)await sb.from(C.mem).update({role:'member'}).eq('user_id',me());return r},'👑 '+m.character_name+' agora é o líder.')},
    leave(){Promise.resolve(C.leave()).then(refresh)},
    disband(){Promise.resolve(C.disband()).then(refresh)},
    accept(id){act(()=>sb.rpc(C.rpc,{p_request:id}),'✅ Jogador entrou '+C.no+'!')},
    reject(id){act(()=>sb.from(C.req).update({status:'rejected'}).eq('id',id),'Pedido recusado.')},
    callModal(){
      if(!st.group)return;
      modal('<h3>📣 Chamar jogadores</h3><p>A mensagem vira um botão "Entrar" para quem receber.'+(st.group.privacy==='invite'?' '+C.Noun+' em <b>Convite</b>: quem tocar não vai conseguir entrar. Mude para Aberto ou Aprovação.':'')+'</p><button type="button" class="opt" onclick="'+NS+'.callWorld()"><span>🌐</span><div>Chat Mundial<small>Todos os jogadores online veem</small></div></button><button type="button" class="opt" onclick="'+NS+'.callWhisperList()"><span>🤫</span><div>Sussurro para amigos<small>Escolha quem vai receber</small></div></button>');
    },
    async callWorld(){
      closeModal();if(!st.group)return;const msg=callText();
      let r=await sb.from('world_chat').insert({user_id:me(),character_name:P.name||P.cls,level:P.level||1,message:msg,is_admin:typeof isAdmin!=='undefined'&&!!isAdmin,class_name:P.cls,avatar:avatarOf(),char_slot:slotNo()});
      if(r.error&&/column|schema cache/i.test(r.error.message||''))r=await sb.from('world_chat').insert({user_id:me(),character_name:P.name||P.cls,level:P.level||1,message:msg,is_admin:typeof isAdmin!=='undefined'&&!!isAdmin});
      toast(r.error?(String(r.error.message).includes('CHAT_MUTED')?'Você está silenciado no chat.':'Não foi possível enviar.'):'📣 Chamada enviada no Chat Mundial!');
    },
    async callWhisperList(){
      const list=await friends();
      modal('<h3>🤫 Sussurro para amigos</h3>'+(list.length?list.map(f=>'<div class="fr"><div><b>'+esc(f.character_name)+'</b><br><small style="color:#9fb0cf">'+esc(f.class_name||'')+(f.level?' • Nv.'+f.level:'')+'</small></div><button type="button" class="frp-btn" onclick="'+NS+'.callWhisper(\''+esc(f.user_id)+'\',this)">Enviar</button></div>').join(''):noFriends));
    },
    async callWhisper(uid,btn){if(!st.group)return;const r=await sb.from('private_messages').insert({sender_id:me(),receiver_id:uid,message:callText()});if(btn){btn.disabled=true;btn.textContent=r.error?'Falhou':'Enviado ✓'}},
    async inviteModal(){
      if(!st.group)return;
      if(!isLeader())return toast('Só o líder convida jogadores.');
      const list=await friends(),ids=new Set(st.members.map(m=>m.user_id));
      modal('<h3>➕ Convidar amigos</h3><p>Eles recebem o convite e, ao aceitar, entram direto '+C.no+'.</p>'+(list.length?list.map(f=>'<div class="fr"><div><b>'+esc(f.character_name)+'</b><br><small style="color:#9fb0cf">'+esc(f.class_name||'')+(f.level?' • Nv.'+f.level:'')+'</small></div>'+(ids.has(f.user_id)?'<small>Já está</small>':'<button type="button" class="frp-btn" onclick="'+NS+'.invite(\''+esc(f.user_id)+'\',this)">Convidar</button>')+'</div>').join(''):noFriends));
    },
    async invite(uid,btn){
      const {data:other}=await sb.from(C.mem).select(FK).eq('user_id',uid).maybeSingle();
      if(other){if(btn){btn.disabled=true;btn.textContent='Já tem '+C.noun}return}
      const r=await sb.from(C.inv).insert({[FK]:st.group.id,sender_id:me(),receiver_id:uid});
      if(btn){btn.disabled=true;btn.textContent=r.error?'Falhou':'Convite enviado ✓'}
    },
    async joinFromCall(gid){
      if(!online())return toast('Entre em uma conta online para jogar em grupo.');
      if(P&&P.level<20)return toast('Requer nível 20.');
      const mine=await getMine();if(mine)return toast(mine[FK]===gid?'Você já está '+C.em_this+'.':'Saia '+C.do_atual+' antes de entrar em outro.');
      const {data:g}=await sb.from(C.group).select('*').eq('id',gid).maybeSingle();if(!g)return toast(C.Noun+' não existe mais.');
      st.group=st.group||null;
      const tb=C.fixedTarget?C.fixedTarget():(()=>{const b=dgOf(g.target_boss);return b?{name:dgLabel(b),level:b.level}:null})();
      if(tb&&P.level<tb.level)return toast('Esse grupo vai fazer '+tb.name+' (Nv. '+tb.level+'+). Você ainda é Nv. '+P.level+'.');
      const {count}=await sb.from(C.mem).select('user_id',{count:'exact',head:true}).eq(FK,gid);if(count>=C.max)return toast(C.Noun+' está cheio.');
      if(g.privacy==='open'){const r=await sb.from(C.mem).insert(Object.assign({[FK]:gid,user_id:me(),role:'member'},info()));if(r.error)return toast(/FULL/.test(String(r.error.message))?C.Noun+' está cheio.':'Não foi possível entrar.');toast('👥 Você entrou '+C.no+'!');showTab(C.tab);return}
      if(g.privacy==='approval'){await sb.from(C.req).delete().eq(FK,gid).eq('user_id',me());const r=await sb.from(C.req).insert(Object.assign({[FK]:gid,user_id:me()},info()));toast(r.error?'Não foi possível enviar o pedido.':'✋ Pedido enviado! Aguarde o líder aceitar.');return}
      toast('✉️ '+C.Noun+' só aceita jogadores convidados.');
    },
    async acceptInvite(id,gid){
      if(await getMine())return toast('Você já está '+C.em+'.');
      const r=await sb.from(C.mem).insert(Object.assign({[FK]:gid,user_id:me(),role:'member'},info()));
      await sb.from(C.inv).update({status:r.error?'declined':'accepted'}).eq('id',id);closeModal();
      if(r.error)return toast(/FULL/.test(String(r.error.message))?C.Noun+' está cheio.':'Não foi possível entrar.');
      toast('👥 Você entrou '+C.no+'!');showTab(C.tab);
    },
    async declineInvite(id){await sb.from(C.inv).update({status:'declined'}).eq('id',id);closeModal()}
  };
  /* Aviso de pedidos para o líder (fora da tela) e convites recebidos (Raid) */
  let seenInv=new Set();
  setInterval(async()=>{
    try{
      if(!online()||typeof P==='undefined'||!P||document.hidden)return;
      if(C.inviteInbox&&!document.getElementById('frpModal')){
        const {data:inv}=await sb.from(C.inv).select('*').eq('receiver_id',me()).eq('status','pending').order('created_at',{ascending:false}).limit(1);
        const x=inv&&inv[0];
        if(x&&!seenInv.has(x.id)){seenInv.add(x.id);const {data:who}=await sb.from(C.mem).select('character_name').eq('user_id',x.sender_id).maybeSingle();
          modal('<h3>✉️ Convite</h3><p><b style="color:#fff">'+esc(who?.character_name||'Um jogador')+'</b> convidou você para '+C.inviteWhat+'.</p><button type="button" class="frp-btn" onclick="'+NS+'.acceptInvite(\''+esc(x.id)+'\',\''+esc(x[FK])+'\')">✅ Aceitar e entrar</button><button type="button" class="frp-btn red" onclick="'+NS+'.declineInvite(\''+esc(x.id)+'\')">Recusar</button>')}
      }
      if(mountEl&&mountEl.isConnected)return;
      const mine=await getMine();if(!mine)return;
      const {data:rq}=await sb.from(C.req).select('id,character_name').eq(FK,mine[FK]).eq('status','pending');
      const ids=(rq||[]).map(r=>r.id).join(',');
      if(ids&&ids!==lastReqIds&&rq.length)toast('✋ '+rq[rq.length-1].character_name+' quer entrar '+C.no+'. Abra '+C.where+' para aceitar.');
      lastReqIds=ids;
    }catch(e){}
  },20000);
  return api;
}

window.FRMParty=makeGroup({
  ns:'FRMParty',group:'parties',mem:'party_members',req:'party_join_requests',inv:'party_invites',fk:'party_id',rpc:'approve_party_request',
  max:4,token:'grupo',tab:'dungeon',where:'Dungeons',title:'👥 Grupo',titleMine:'👥 Seu grupo',sub:'Dungeons de chefe: até 4 jogadores',
  noun:'grupo',Noun:'Grupo',a:'um grupo',de:'do grupo',no:'no grupo',em:'em um grupo',em_this:'neste grupo',do_atual:'do seu grupo atual',
  createLabel:'👥 Criar grupo',createdMsg:'👥 Grupo criado!',targetKick:'DUNGEON DO GRUPO',
  code:()=>typeof makePartyCode==='function'?makePartyCode():String(Date.now()).slice(-6),
  onCreate:()=>window.rmJourneyAction&&rmJourneyAction('party'),
  leave:()=>typeof leaveParty==='function'&&leaveParty(),disband:()=>typeof disbandParty==='function'&&disbandParty(),
  rerender:()=>{if(typeof window.renderDungeon==='function'&&typeof rmLastGameTab!=='undefined'&&rmLastGameTab==='dungeon')window.renderDungeon()}
});
window.FRMRaid=makeGroup({
  ns:'FRMRaid',group:'raids',mem:'raid_members',req:'raid_join_requests',inv:'raid_invites',fk:'raid_id',rpc:'approve_raid_request',
  max:6,token:'raid',tab:'world',where:'Boss Mundial',title:'🌍 Raid',titleMine:'🌍 Sua Raid',sub:'Boss Mundial: até 6 jogadores',
  noun:'Raid',Noun:'Raid',a:'uma Raid',de:'da Raid',no:'na Raid',em:'em uma Raid',em_this:'nesta Raid',do_atual:'da sua Raid atual',
  createLabel:'🌍 Criar Raid',createdMsg:'🌍 Raid criada!',targetKick:'BOSS DA RAID',inviteInbox:true,inviteWhat:'a Raid do Boss Mundial',
  fixedTarget:()=>({name:'Boss Mundial • '+wbName(),level:20,art:WB_ART,icon:'🌑',start:'startRaidBoss()'}),
  code:()=>typeof makeRaidCode==='function'?makeRaidCode():String(Date.now()).slice(-6),
  leave:()=>typeof leaveRaid==='function'&&leaveRaid(),disband:()=>typeof disbandRaid==='function'&&disbandRaid(),
  rerender:()=>{if(typeof rmLastGameTab!=='undefined'&&rmLastGameTab==='world'&&typeof window.renderWorld==='function')window.renderWorld()}
});

/* Tela do Boss Mundial: arte do chefe + painel da Raid (a batalha em andamento continua igual) */
const legacyWorld=window.renderWorld;
window.renderWorld=async function(){
  const r=await legacyWorld.apply(this,arguments);
  try{
    if(!online())return r;
    const tab=document.getElementById('tab');if(!tab)return r;
    const sess=[...tab.querySelectorAll('.dungeonCard')].find(c=>/resumeRaidReady|openRaidBattle/.test(c.innerHTML));
    inject();
    tab.innerHTML='<div id="frpWorld"><div class="frp-hero" style="background-image:linear-gradient(180deg,rgba(6,11,25,.2),rgba(6,11,25,.75)),url(\''+encodeURI(WB_BG)+'\')"><img src="'+esc(WB_ART)+'" alt=""><div class="in"><small>✦ BOSS MUNDIAL ✦</small><b>'+esc(wbName())+'</b><p>Raid de até 6 jogadores • 7 fases • Nv. 20+</p></div></div><div id="frpWorldSess"></div><div id="frpRaidBox"></div></div>';
    if(sess)document.getElementById('frpWorldSess').replaceWith(sess);
    FRMRaid.mount(document.getElementById('frpRaidBox'));
  }catch(e){console.warn('raid ui:',e)}
  return r;
};

/* Mensagens com [grupo:ID] / [raid:ID] viram botão no Chat Mundial e nos Sussurros */
function linkify(){
  document.querySelectorAll('#worldChatList .tx,#whisperMessages div').forEach(el=>{
    if(el.dataset.frpDone||el.children.length&&!el.classList.contains('tx'))return;
    const t=el.textContent;if(!/\[(grupo|raid):/i.test(t))return;
    el.dataset.frpDone='1';
    el.innerHTML=esc(t.replace(TOKEN,'').trim())+[...t.matchAll(TOKEN)].slice(0,1).map(m=>{const raid=m[1].toLowerCase()==='raid';return '<br><button type="button" class="frp-join" onclick="'+(raid?'FRMRaid':'FRMParty')+'.joinFromCall(\''+m[2].toLowerCase()+'\')">'+(raid?'🌍 Entrar na Raid':'👥 Entrar no grupo')+'</button>'}).join('');
  });
}
inject();setInterval(linkify,800);
})();
