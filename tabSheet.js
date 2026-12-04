/* FantasyRM — telas em página própria (celular).
   As abas (Herói, Mochila, Skills, Cidade, Loja...) abrem numa tela cheia por cima do combate,
   com rolagem própria e botão "Voltar ao combate". O combate continua rodando por baixo.
   O botão Voltar do Android também fecha a tela. No PC (> 900px) nada muda. */
(function(){
'use strict';
const MQ=window.matchMedia('(max-width:900px)');
const TITLES={character:'⚔️ Herói',status:'📊 Status',bag:'🎒 Mochila',skills:'✨ Skills',town:'🏰 Cidade do Reino',shop:'🛒 Loja',summons:'🎲 Sorteios',goddesses:'👼 Deusas',goddessCollection:'👼 Coleção de Deusas',dungeon:'🏰 Dungeons',world:'🌍 Boss Mundial',ranking:'🏆 Ranking',pvp:'⚔️ Arena PvP',chat:'💬 Chat',admin:'🛠️ Admin',guild:'🛡️ Guilda',party:'👥 Grupo',friends:'🤝 Amigos',quests:'📜 Missões',monthly:'📅 Calendário',loginRewards:'🎁 Recompensas',class:'🌟 Evolução de Classe',titles:'🏅 Títulos',mail:'✉️ Correio',divineTower:'🗼 Torre Divina'};
let lastInput=0,open=false,pushed=0,current='',stack=[],goingBack=false;

const css=`
@media (max-width:900px){
 body:not(.frs-sheet-open) #tab{display:none!important}
 body.frs-sheet-open{overflow:hidden!important}
 body.frs-sheet-open #tab{position:fixed!important;inset:0!important;z-index:8000!important;margin:0!important;max-width:none!important;width:auto!important;height:auto!important;border-radius:0!important;border:0!important;overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top,0px) + 64px) 12px calc(env(safe-area-inset-bottom,0px) + 24px)!important;background:radial-gradient(120% 60% at 50% 0,#16244a 0,#0a1020 55%,#070c18 100%)!important;animation:frsSheetIn .22s ease-out}
 #frsSheetBar{position:fixed;left:0;right:0;top:0;z-index:8001;display:none;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:linear-gradient(180deg,rgba(10,16,32,.98),rgba(10,16,32,.92));border-bottom:1px solid rgba(233,196,106,.25);box-shadow:0 6px 18px rgba(0,0,0,.45)}
 body.frs-sheet-open #frsSheetBar{display:flex}
 body.frs-sheet-open #tab:has(#rmNewLayoutFrame){z-index:8002!important;padding:0!important}
 body.frs-sheet-open:has(#tab #rmNewLayoutFrame) #frsSheetBar{display:none!important}
 #frsSheetBar button{appearance:none;border:1px solid rgba(233,196,106,.45);background:rgba(233,196,106,.1);color:#f6d886;border-radius:12px;padding:8px 12px;font:800 13px 'Nunito Sans',system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap}
 #frsSheetBar .cx{padding:8px 10px}
 #frsSheetBar b{flex:1;min-width:0;font:700 16px Cinzel,serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}
 @keyframes frsSheetIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
}`;
function inject(){
  if(!document.getElementById('frsSheetCSS')){const st=document.createElement('style');st.id='frsSheetCSS';st.textContent=css;document.head.appendChild(st)}
  if(!document.getElementById('frsSheetBar')){const b=document.createElement('div');b.id='frsSheetBar';b.innerHTML='<button type="button" class="bk">‹ Combate</button><b></b><button type="button" class="cx" aria-label="Voltar ao combate">⚔️</button>';b.querySelector('.bk').onclick=()=>back(true);b.querySelector('.cx').onclick=()=>close(true);document.body.appendChild(b)}
}
function busyInDungeon(){
  try{if(typeof coopDungeonViewing!=='undefined'&&coopDungeonViewing)return 'Use Sair / Resetar DG antes de voltar ao combate.'}catch(e){}
  try{if(typeof raidArenaSessionId!=='undefined'&&raidArenaSessionId)return 'Saia da Raid antes de voltar ao combate.'}catch(e){}
  return '';
}
function label(){const bar=document.getElementById('frsSheetBar');if(!bar)return;bar.querySelector('b').textContent=TITLES[current]||'';const prev=stack[stack.length-1];bar.querySelector('.bk').textContent='‹ '+(prev?(TITLES[prev]||'Voltar').replace(/^\S+\s/,''):'Combate');bar.querySelector('.cx').style.display=prev?'':'none'}
function openSheet(t){
  if(!MQ.matches)return;inject();
  if(!open){open=true;stack=[];document.body.classList.add('frs-sheet-open');try{history.pushState({frsSheet:1},'');pushed=1}catch(e){pushed=0}}
  else if(t!==current&&!goingBack&&current){stack.push(current);if(stack.length>12)stack.shift();try{history.pushState({frsSheet:1},'');pushed++}catch(e){}}
  current=t;goingBack=false;label();
  const tab=document.getElementById('tab');if(tab)tab.scrollTop=0;
}
function back(fromButton){
  if(!open)return;
  if(stack.length&&!busyInDungeon()){const t=stack.pop();goingBack=true;if(fromButton&&pushed>1){pushed--;ignorePop=true;try{history.back()}catch(e){}}window.showTab(t);return}
  close(fromButton);
}
let ignorePop=false;
function close(fromButton){
  if(!open)return true;
  const why=busyInDungeon();if(why){try{toast('🚪 '+why)}catch(e){}return false}
  try{if(current==='divineTower'&&typeof divineStop==='function')divineStop()}catch(e){}
  open=false;stack=[];current='';document.body.classList.remove('frs-sheet-open');window.scrollTo(0,0);
  if(fromButton&&pushed>0){const n=pushed;pushed=0;ignorePop=true;try{history.go(-n)}catch(e){}}else pushed=0;
  return true;
}
// Toques nas telas de login / escolha de personagem não contam: entrar no jogo começa no combate
let fromMenu=false;
['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,e=>{lastInput=Date.now();try{fromMenu=!!(e.target&&e.target.closest&&e.target.closest('#login,#select'))}catch(x){fromMenu=false}},{capture:true,passive:true}));
window.addEventListener('popstate',()=>{
  if(ignorePop){ignorePop=false;return}
  if(!open)return;
  pushed=Math.max(0,pushed-1);
  if(busyInDungeon()){try{toast('🚪 '+busyInDungeon())}catch(e){}try{history.pushState({frsSheet:1},'');pushed++}catch(e){}return}
  if(stack.length){const t=stack.pop();goingBack=true;window.showTab(t)}else close(false);
});
function install(){
  const legacy=window.showTab;if(typeof legacy!=='function'||legacy._frsSheet)return;
  const wrapped=function(t){
    const r=legacy.apply(this,arguments);
    try{
      const tab=typeof rmLastGameTab!=='undefined'?rmLastGameTab:t;
      if((Date.now()-lastInput<1500&&!fromMenu)||open||busyInDungeon()||tab==='divineTower')openSheet(tab||t);   // só abre quando o jogador tocou em algo
    }catch(e){console.warn('tabSheet:',e)}
    return r;
  };
  wrapped._frsSheet=true;window.showTab=wrapped;
}
MQ.addEventListener?.('change',()=>{if(!MQ.matches&&open){open=false;document.body.classList.remove('frs-sheet-open')}});
inject();install();
/* DG solo (EXP/Pets) acontece na arena de combate: fecha a tela cheia para o jogador ver a luta */
// Ao sair para a tela de seleção/login, a tela cheia fecha sozinha (não pode ficar por cima com '‹ Combate')
function offGame(){const g=document.getElementById('game');const sel=document.getElementById('select'),lg=document.getElementById('login');return (g&&g.classList.contains('hidden'))||(sel&&!sel.classList.contains('hidden')&&sel.offsetParent!==null)||(lg&&!lg.classList.contains('hidden')&&lg.offsetParent!==null)}
setInterval(()=>{try{if(open&&offGame()){open=false;stack=[];current='';pushed=0;document.body.classList.remove('frs-sheet-open')}}catch(e){}},250);
let dWas=false;setInterval(()=>{try{const on=typeof D!=='undefined'&&!!D&&!!D.active;if(on&&!dWas&&open&&!busyInDungeon())close(true);dWas=on}catch(e){}},300);
window.FRMSheet={open:openSheet,close:()=>close(true),isOpen:()=>open};
})();
