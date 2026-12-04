/* FantasyRM — Boas-vindas ao mundo (passo a passo do início) + lembrete das Missões Diárias.
   - Guia aparece uma vez por personagem novo (até Nv. 10); pode ser reaberto pelo Quadro de Missões
   - Lembrete a cada 15 min de jogo enquanto houver missão diária incompleta; some quando todas forem concluídas */
(function(){
'use strict';
const BOT='/bot/bot-mensageiro.webp';
try{const im=new Image();im.src=BOT}catch(e){}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CSS=`
#frwModal{position:fixed;inset:0;z-index:2147482600;background:rgba(2,6,18,.78);display:grid;place-items:center;padding:14px;animation:frwFade .25s ease}
@keyframes frwFade{from{opacity:0}to{opacity:1}}
#frwModal .box{width:min(430px,100%);max-height:92vh;display:flex;flex-direction:column;border-radius:20px;border:1px solid rgba(233,196,106,.5);background:radial-gradient(120% 70% at 50% 0,rgba(233,196,106,.16),transparent 60%),linear-gradient(170deg,#1a2a52,#0a1228);box-shadow:0 20px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.06);color:#e8eefc;font-family:'Nunito Sans',system-ui,sans-serif;overflow:hidden}
#frwModal .top{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 0}
#frwModal .top small{font:800 10.5px 'Nunito Sans';letter-spacing:.16em;color:#f6d886}
#frwModal .skip{border:0;background:transparent;color:#9fb0cf;font:700 12px 'Nunito Sans';cursor:pointer;padding:4px}
#frwModal .pg{padding:8px 18px 4px;overflow:auto;flex:1}
#frwModal .ic{width:64px;height:64px;margin:6px auto 8px;border-radius:18px;display:grid;place-items:center;font-size:34px;background:radial-gradient(circle at 50% 35%,rgba(233,196,106,.3),rgba(6,11,25,.8) 75%);border:1.5px solid rgba(233,196,106,.55);box-shadow:0 0 18px rgba(233,196,106,.25)}
#frwModal .ic.pt{width:auto;height:auto;background:none;border:0;box-shadow:none;margin:14px auto 22px}
#frwModal .say{display:flex;align-items:flex-end;gap:6px;margin:4px 0 12px}
#frwModal .bot{flex:0 0 104px;width:104px;height:98px;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,.5)) drop-shadow(0 0 12px rgba(91,200,255,.25));animation:frwBob 2.6s ease-in-out infinite;transform-origin:50% 100%}
@keyframes frwBob{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-5px) rotate(2deg)}}
#frwModal .bubble{position:relative;flex:1;min-width:0;padding:10px 12px;border-radius:16px 16px 16px 4px;background:linear-gradient(170deg,rgba(255,255,255,.1),rgba(255,255,255,.04));border:1px solid rgba(233,196,106,.45);margin-bottom:10px}
#frwModal .bubble:before{content:'';position:absolute;left:-8px;bottom:10px;border:8px solid transparent;border-right-color:rgba(233,196,106,.45);border-left:0}
#frwModal .bubble h2{text-align:left;font-size:17px;margin:0 0 4px}
#frwModal .bubble .lead{text-align:left;margin:0;font-size:12.5px}
#frwModal .hero{display:flex;justify-content:center;margin:2px 0 8px}
#frwModal h2{margin:0 0 6px;text-align:center;font:700 20px Cinzel,serif;color:#f6d886}
#frwModal .lead{margin:0 0 10px;text-align:center;font-size:13px;color:#c9d4ec;line-height:1.45}
#frwModal ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
#frwModal li{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border-radius:12px;background:rgba(6,11,25,.55);border:1px solid rgba(255,255,255,.07);font-size:12.5px;line-height:1.4;color:#dbe4f7}
#frwModal li>span{flex:0 0 22px;font-size:17px;text-align:center}
#frwModal li b{color:#fff}
#frwModal .cls{margin-top:8px;padding:10px 12px;border-radius:12px;border:1px solid rgba(233,196,106,.45);background:linear-gradient(90deg,rgba(233,196,106,.14),rgba(6,11,25,.5));font-size:12.5px;line-height:1.55}
#frwModal .go{margin-top:9px;width:100%;border:0;border-radius:11px;padding:9px;font:800 12.5px 'Nunito Sans';color:#e8eefc;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(233,196,106,.35);cursor:pointer}
#frwModal .ft{display:flex;align-items:center;gap:8px;padding:12px 14px 14px}
#frwModal .dots{flex:1;display:flex;justify-content:center;gap:5px}
#frwModal .dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.2)}
#frwModal .dots i.on{width:18px;border-radius:5px;background:#f6d886}
#frwModal .nb{border:0;border-radius:12px;padding:10px 14px;font:800 13px 'Nunito Sans';cursor:pointer;min-width:92px}
#frwModal .nb.prev{color:#e8eefc;background:rgba(255,255,255,.07)}
#frwModal .nb.prev[disabled]{opacity:.35;cursor:default}
#frwModal .nb.next{color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);box-shadow:0 3px 0 #8a6420}
#frwQuest{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translate(-50%,-140%);z-index:2147482400;width:min(420px,calc(100% - 20px));display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;border-radius:16px;border:1px solid rgba(233,196,106,.6);background:linear-gradient(170deg,#1f3163,#0b1430);box-shadow:0 12px 30px rgba(0,0,0,.55),0 0 20px rgba(233,196,106,.2);color:#e8eefc;font-family:'Nunito Sans',system-ui,sans-serif;transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}
#frwQuest.on{transform:translate(-50%,0)}
#frwQuest{padding-left:6px}
#frwQuest .qi{flex:0 0 62px;width:62px;height:58px;margin:-14px 0 -6px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5));animation:frwBob 2.4s ease-in-out infinite;transform-origin:50% 100%}
@keyframes frwBob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-4px) rotate(3deg)}}
#frwQuest .qt{flex:1;min-width:0}
#frwQuest .qt>b{display:block;font:700 13.5px Cinzel,serif;color:#f6d886}
#frwQuest .qt small{display:block;font-size:11.5px;color:#c9d4ec}
#frwQuest .bar{height:5px;margin-top:5px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}
#frwQuest .bar i{display:block;height:100%;background:linear-gradient(90deg,#d9a743,#f6d886)}
#frwQuest .qb{border:0;border-radius:10px;padding:8px 10px;font:800 12px 'Nunito Sans';color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);cursor:pointer;white-space:nowrap}
#frwQuest .qx{border:0;background:transparent;color:#9fb0cf;font-size:15px;cursor:pointer;padding:4px}
.frw-qguide{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:0 0 10px;border:0;border-radius:12px;padding:9px;font:800 12.5px 'Nunito Sans';color:#e8eefc;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(233,196,106,.35);cursor:pointer}
`;
function inject(){if(document.getElementById('frwCSS'))return;const s=document.createElement('style');s.id='frwCSS';s.textContent=CSS;document.head.appendChild(s)}
const ready=()=>{try{return typeof P!=='undefined'&&P&&P.cls&&!document.getElementById('game').classList.contains('hidden')}catch(e){return false}};
const busy=()=>{try{return (typeof coopDungeonViewing!=='undefined'&&coopDungeonViewing)||(typeof raidArenaSessionId!=='undefined'&&raidArenaSessionId)||(typeof D!=='undefined'&&D&&D.active)}catch(e){return false}};
const save=()=>{try{saveGame(true)}catch(e){}};

/* ---------- Status recomendados por classe (mesma orientação da tela de Status) ---------- */
const CLASS_TIPS={
  Guerreiro:{icon:'⚔️',role:'Tanque e dano corpo a corpo',main:[['💪','ATK','aumenta o dano físico.'],['🛡️','DEF ou ❤️ HP','escolha entre mais resistência ou mais vida.']]},
  Assassino:{icon:'🗡️',role:'Dano rápido e críticos',main:[['💪','ATK','aumenta o dano físico.'],['💨','AGI','favorece críticos e aumenta a velocidade de ataque.']]},
  Mago:{icon:'🧙',role:'Dano mágico',main:[['🔮','INT','aumenta o dano mágico e o MP.']]},
  Arqueiro:{icon:'🏹',role:'Dano à distância',main:[['🔮','INT','aumenta o dano mágico.'],['💨','AGI','aumenta a velocidade de ataque.']]}
};
function classBox(){
  const c=CLASS_TIPS[P.cls]||CLASS_TIPS.Guerreiro;
  return '<div class="cls"><b style="color:#f6d886">'+c.icon+' '+esc(P.cls)+'</b> • '+c.role+'<br>'+c.main.map(m=>m[0]+' <b>'+m[1]+'</b> — '+m[2]).join('<br>')+'<br><span style="color:#9fb0cf">Coloque a maior parte dos pontos no status principal. Se estiver morrendo muito, reforce ❤️ HP ou 🛡️ DEF.</span></div>';
}
function heroIcon(){try{return '<div class="ic pt">'+rmPortraitHtml({cls:P.cls,avatar:P.avatar||null},{size:72})+'</div>'}catch(e){return '<div class="ic">🛡️</div>'}}

function pages(){
  const nm=esc(P.name||P.cls);
  return [
    {ic:'👋',t:'Bem-vindo a Atheria!',l:'Olá, <b>'+nm+'</b>! Eu sou o <b>Mensageiro do Reino</b> e vou te mostrar como evoluir rápido.',items:[
      ['⚔️','<b>O combate é automático.</b> Seu herói enfrenta os monstros sozinho e avança de estágio.'],
      ['👑','A cada estágio aparece um <b>chefe</b>. Derrote-o para liberar os próximos.'],
      ['⭐','Ao subir de nível você ganha <b>5 pontos de status</b> e <b>1 ponto de skill</b>.']]},
    {ic:'✨',t:'Suas Skills',l:'Você já começa com as habilidades da sua classe. Elas causam muito mais dano que o ataque básico.',items:[
      ['🔁','Em <b>Herói → Skills</b>, deixe <b>Ataque automático</b> ligado para o herói usar as skills sozinho.'],
      ['🧩','Em <b>Montar build</b> você escolhe até <b>6 skills</b> para os slots de combate.'],
      ['🛡️','Skills marcadas como <b>COUNTER</b> interrompem os <b>ataques carregados</b> dos inimigos. Use antes da barra encher!'],
      ['💧','Cada skill gasta <b>MP</b> e tem tempo de recarga.']],go:['Abrir Skills',"showTab('character');setCharacterSubTab('skills')"]},
    {ic:'⬆️',t:'Upar Skills',l:'Cada nível que você sobe dá <b>1 ponto de skill</b>.',items:[
      ['👆','Em <b>Herói → Skills</b>, toque na skill e em <b>APRIMORAR</b> para gastar o ponto.'],
      ['🔟','Cada skill vai até o <b>nível 10</b>: mais dano e efeitos mais fortes.'],
      ['💎','Errou a escolha? A <b>Pedra de Reset de Skills</b> devolve todos os pontos.']],go:['Upar minhas Skills',"showTab('character');setCharacterSubTab('skills')"]},
    {ic:'📊',t:'Pontos de Status',l:'Cada nível dá <b>5 pontos</b>. Distribua em <b>Herói → Status</b> tocando no <b>＋</b> de cada atributo.',items:[],cls:true,go:['Distribuir pontos',"showTab('character');setCharacterSubTab('status')"]},
    {ic:'🎒',t:'Equipamentos',l:'Os monstros deixam itens. Eles são a maior fonte de poder do herói.',items:[
      ['🛡️','Abra a <b>Mochila</b> e equipe os itens da sua classe: Arma, Armadura, Elmo, Botas e Anel.'],
      ['🌈','A cor mostra a raridade: <b>Branco → Verde → Azul → Roxo → Amarelo</b> e acima.'],
      ['🔨','Use o <b>filtro de quebra</b> para transformar itens fracos em recursos automaticamente.']],go:['Abrir Mochila',"showTab('bag')"]},
    {ic:'🗺️',t:'Seu caminho',l:'Metas para os primeiros dias:',items:[
      ['📜','<b>Missões Diárias</b>: complete todo dia para ganhar recompensas. Vamos te lembrar!'],
      ['🏰','<b>Nv. 20</b>: Dungeons (sozinho ou em grupo), Boss Mundial e <b>Subclasse</b>.'],
      ['👑','<b>Nv. 40</b>: Evolução de classe • <b>Nv. 60</b>: Santuário das Deusas.'],
      ['📖','Use o botão <b>Tutorial</b> para missões guiadas passo a passo.']],go:['Ver Missões Diárias',"showTab('quests')"]}
  ];
}
let idx=0,list=[];
function render(){
  const m=document.getElementById('frwModal');if(!m)return;const p=list[idx],last=idx===list.length-1;
  m.querySelector('.pg').innerHTML='<div class="say"><img class="bot" src="'+BOT+'" alt="Mensageiro" onerror="this.style.display=\'none\'"><div class="bubble"><h2>'+p.ic+' '+p.t+'</h2><p class="lead">'+p.l+'</p></div></div>'+(p.hero?'<div class="hero">'+heroIcon().replace('class="ic pt"','')+'</div>':'')+(p.items.length?'<ul>'+p.items.map(x=>'<li><span>'+x[0]+'</span><div>'+x[1]+'</div></li>').join('')+'</ul>':'')+(p.cls?classBox():'')+(p.go?'<button type="button" class="go" data-go="'+esc(p.go[1])+'">'+esc(p.go[0])+' ›</button>':'');
  m.querySelector('.dots').innerHTML=list.map((_,i)=>'<i class="'+(i===idx?'on':'')+'"></i>').join('');
  m.querySelector('.prev').disabled=idx===0;m.querySelector('.next').textContent=last?'⚔️ Começar!':'Próximo ›';
  m.querySelector('.top small').textContent='PASSO '+(idx+1)+' DE '+list.length;
  const g=m.querySelector('.go');if(g)g.onclick=()=>{const code=g.dataset.go;close();try{(new Function(code))()}catch(e){}};
}
function close(){document.getElementById('frwModal')?.remove();if(P&&!P.welcomeSeen){P.welcomeSeen=true;save()}}
function open(){
  if(!ready())return;inject();document.getElementById('frwModal')?.remove();
  list=pages();idx=0;
  const m=document.createElement('div');m.id='frwModal';
  m.innerHTML='<div class="box" role="dialog" aria-label="Boas-vindas"><div class="top"><small></small><button type="button" class="skip">Pular ✕</button></div><div class="pg"></div><div class="ft"><button type="button" class="nb prev">‹ Voltar</button><div class="dots"></div><button type="button" class="nb next"></button></div></div>';
  document.body.appendChild(m);
  m.querySelector('.skip').onclick=close;
  m.querySelector('.prev').onclick=()=>{if(idx>0){idx--;render()}};
  m.querySelector('.next').onclick=()=>{if(idx<list.length-1){idx++;render()}else close()};
  render();
}
/* Mostra uma vez para personagens novos (até Nv. 10) */
let shownFor='';
setInterval(()=>{
  try{
    if(!ready()||P.welcomeSeen||document.getElementById('frwModal'))return;
    if(Number(P.level||1)>10){P.welcomeSeen=true;return}
    const key=(P.characterId||P.name||'')+'|'+P.cls;if(shownFor===key)return;
    if(busy()||document.getElementById('frpModal')||document.querySelector('.rmNewLayoutFrame,#rmNewLayoutFrame'))return;
    shownFor=key;setTimeout(()=>{if(ready()&&!P.welcomeSeen)open()},1200);
  }catch(e){}
},2000);

/* ---------- Lembrete das Missões Diárias (a cada 15 min de jogo) ---------- */
const EVERY=15*60*1000,FIRST=2*60*1000;
let played=0,nextAt=FIRST,lastTick=Date.now(),hideT=null;
function dailyState(){
  try{const qs=activeDailyQuestDefs();if(!qs||!qs.length)return null;const claimed=P.dailyQuests.claimed||[];const done=qs.filter(q=>claimed.includes(q.id)||dailyQuestProgress(q)>=q.goal).length;return {done,total:qs.length}}catch(e){return null}
}
function hideQuest(){const b=document.getElementById('frwQuest');if(!b)return;b.classList.remove('on');clearTimeout(hideT);setTimeout(()=>b.remove(),400)}
function showQuest(st){
  inject();document.getElementById('frwQuest')?.remove();
  const left=st.total-st.done,b=document.createElement('div');b.id='frwQuest';
  b.innerHTML='<img class="qi" src="'+BOT+'" alt="" onerror="this.replaceWith(document.createTextNode(\'📜\'))"><div class="qt"><b>📜 Missões Diárias</b><small>Faltam <em style="font-style:normal;font-weight:900;color:#f6d886">'+left+'</em> de '+st.total+' para pegar todas as recompensas de hoje!</small><div class="bar"><i style="width:'+Math.round(st.done/st.total*100)+'%"></i></div></div><button type="button" class="qb">Ver missões</button><button type="button" class="qx" aria-label="Fechar">✕</button>';
  document.body.appendChild(b);
  b.querySelector('.qb').onclick=()=>{hideQuest();showTab('quests')};
  b.querySelector('.qx').onclick=hideQuest;
  requestAnimationFrame(()=>requestAnimationFrame(()=>b.classList.add('on')));
  clearTimeout(hideT);hideT=setTimeout(hideQuest,14000);
}
setInterval(()=>{
  const now=Date.now(),dt=Math.min(10000,now-lastTick);lastTick=now;
  if(!ready()||document.hidden)return;
  played+=dt;
  const st=dailyState();
  if(st&&st.done>=st.total){hideQuest();return}   // tudo concluído: lembrete para
  if(played<nextAt)return;
  if(!st||busy()||document.getElementById('frwModal'))return;   // espera sair da dungeon / guia
  nextAt=played+EVERY;showQuest(st);
},5000);

/* Botão para reabrir o guia no Quadro de Missões */
function hookQuests(){
  const orig=window.renderQuests;if(typeof orig!=='function'||orig._frw)return;
  const w=function(){const r=orig.apply(this,arguments);try{const tab=document.getElementById('tab');if(tab&&!tab.querySelector('.frw-qguide')){inject();const b=document.createElement('button');b.type='button';b.className='frw-qguide';b.innerHTML='📖 Guia do início de jogo';b.onclick=open;tab.prepend(b)}}catch(e){}return r};
  w._frw=true;window.renderQuests=w;
}
hookQuests();setTimeout(hookQuests,1500);
window.FRMWelcome={open,close,remindNow:()=>{const st=dailyState();if(st&&st.done<st.total)showQuest(st)}};
})();
