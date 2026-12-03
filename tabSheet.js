/* FantasyRM — telas em página própria (celular).
   As abas (Herói, Mochila, Skills, Cidade, Loja...) abrem numa tela cheia por cima do combate,
   com rolagem própria e botão "Voltar ao combate". O combate continua rodando por baixo.
   O botão Voltar do Android também fecha a tela. No PC (> 900px) nada muda. */
(function(){
'use strict';
const MQ=window.matchMedia('(max-width:900px)');
const TITLES={character:'⚔️ Herói',status:'📊 Status',bag:'🎒 Mochila',skills:'✨ Skills',town:'🏰 Cidade do Reino',shop:'🛒 Loja',summons:'🎲 Sorteios',goddesses:'👼 Deusas',goddessCollection:'👼 Coleção de Deusas',dungeon:'🏰 Dungeons',world:'🌍 Boss Mundial',ranking:'🏆 Ranking',pvp:'⚔️ Arena PvP',chat:'💬 Chat',admin:'🛠️ Admin',guild:'🛡️ Guilda',party:'👥 Grupo',friends:'🤝 Amigos',quests:'📜 Missões',monthly:'📅 Calendário',loginRewards:'🎁 Recompensas',class:'🌟 Evolução de Classe',titles:'🏅 Títulos',mail:'✉️ Correio',divineTower:'🗼 Torre Divina'};
let lastInput=0,open=false,pushed=false,current='';

const css=`
#frsLauncher{display:none}
@media (max-width:900px){
 body:not(.frs-sheet-open) #tab{display:none!important}
 body.frs-sheet-open{overflow:hidden!important}
 body.frs-sheet-open #tab{position:fixed!important;inset:0!important;z-index:8000!important;margin:0!important;max-width:none!important;width:auto!important;height:auto!important;border-radius:0!important;border:0!important;overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top,0px) + 64px) 12px calc(env(safe-area-inset-bottom,0px) + 24px)!important;background:radial-gradient(120% 60% at 50% 0,#16244a 0,#0a1020 55%,#070c18 100%)!important;animation:frsSheetIn .22s ease-out}
 #frsSheetBar{position:fixed;left:0;right:0;top:0;z-index:8001;display:none;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:linear-gradient(180deg,rgba(10,16,32,.98),rgba(10,16,32,.92));border-bottom:1px solid rgba(233,196,106,.25);box-shadow:0 6px 18px rgba(0,0,0,.45)}
 body.frs-sheet-open #frsSheetBar{display:flex}
 #frsSheetBar button{appearance:none;border:1px solid rgba(233,196,106,.45);background:rgba(233,196,106,.1);color:#f6d886;border-radius:12px;padding:8px 12px;font:800 13px 'Nunito Sans',system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap}
 #frsSheetBar b{flex:1;min-width:0;font:700 16px Cinzel,serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}
 #frsLauncher{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0 18px}
 body.frs-sheet-open #frsLauncher{display:none}
 #frsLauncher button{appearance:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:68px;padding:8px 4px;border-radius:14px;border:1px solid rgba(233,196,106,.22);background:linear-gradient(170deg,#15223f,#0e1830);color:#e8eefc;font:800 11px 'Nunito Sans',system-ui,sans-serif;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
 #frsLauncher button span{font-size:22px;line-height:1}
 #frsLauncher button:active{transform:translateY(1px);border-color:rgba(233,196,106,.6)}
 @keyframes frsSheetIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
}`;
function inject(){
  if(!document.getElementById('frsSheetCSS')){const st=document.createElement('style');st.id='frsSheetCSS';st.textContent=css;document.head.appendChild(st)}
  if(!document.getElementById('frsSheetBar')){const b=document.createElement('div');b.id='frsSheetBar';b.innerHTML='<button type="button" aria-label="Voltar ao combate">‹ ⚔️ Combate</button><b></b>';b.querySelector('button').onclick=()=>close(true);document.body.appendChild(b)}
}
const LAUNCH=[['character','⚔️','Herói'],['bag','🎒','Mochila'],['skills','✨','Skills'],['quests','📜','Missões'],['dungeon','🏰','Dungeons'],['world','🌍','Boss Mundial'],['pvp','🤺','Arena PvP'],['shop','🛒','Loja'],['summons','🎲','Sorteios'],['goddesses','👼','Deusas'],['class','🌟','Evolução'],['guild','🛡️','Guilda'],['town','🏘️','Cidade'],['ranking','🏆','Ranking'],['mail','✉️','Correio'],['chat','💬','Chat']];
function launcher(){
  if(document.getElementById('frsLauncher'))return;const tab=document.getElementById('tab');if(!tab)return;
  const g=document.createElement('nav');g.id='frsLauncher';g.setAttribute('aria-label','Menu do jogo');
  g.innerHTML=LAUNCH.map(([t,i,l])=>'<button type="button" data-tab="'+t+'"><span>'+i+'</span>'+l+'</button>').join('');
  g.addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b){lastInput=Date.now();window.showTab(b.dataset.tab)}});
  tab.after(g);
}
function busyInDungeon(){
  try{if(typeof coopDungeonViewing!=='undefined'&&coopDungeonViewing)return 'Use Sair / Resetar DG antes de voltar ao combate.'}catch(e){}
  try{if(typeof raidArenaSessionId!=='undefined'&&raidArenaSessionId)return 'Saia da Raid antes de voltar ao combate.'}catch(e){}
  return '';
}
function openSheet(t){
  if(!MQ.matches)return;inject();current=t;
  const bar=document.getElementById('frsSheetBar');bar.querySelector('b').textContent=TITLES[t]||'';
  if(!open){open=true;document.body.classList.add('frs-sheet-open');try{history.pushState({frsSheet:1},'');pushed=true}catch(e){pushed=false}}
  const tab=document.getElementById('tab');if(tab)tab.scrollTop=0;
}
function close(fromButton){
  if(!open)return true;
  const why=busyInDungeon();if(why){try{toast('🚪 '+why)}catch(e){}return false}
  try{if(current==='divineTower'&&typeof divineStop==='function')divineStop()}catch(e){}
  open=false;document.body.classList.remove('frs-sheet-open');window.scrollTo(0,0);
  if(fromButton&&pushed){pushed=false;try{history.back()}catch(e){}}else pushed=false;
  return true;
}
['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{lastInput=Date.now()},{capture:true,passive:true}));
window.addEventListener('popstate',()=>{if(!open)return;pushed=false;if(!close(false)){try{history.pushState({frsSheet:1},'');pushed=true}catch(e){}}});
function install(){
  const legacy=window.showTab;if(typeof legacy!=='function'||legacy._frsSheet)return;
  const wrapped=function(t){
    const r=legacy.apply(this,arguments);
    try{
      const tab=typeof rmLastGameTab!=='undefined'?rmLastGameTab:t;
      if(Date.now()-lastInput<1500||open||busyInDungeon()||tab==='divineTower')openSheet(tab||t);   // só abre quando o jogador tocou em algo
    }catch(e){console.warn('tabSheet:',e)}
    return r;
  };
  wrapped._frsSheet=true;window.showTab=wrapped;
}
MQ.addEventListener?.('change',()=>{if(!MQ.matches&&open){open=false;document.body.classList.remove('frs-sheet-open')}});
inject();install();launcher();if(!document.getElementById('frsLauncher'))document.addEventListener('DOMContentLoaded',launcher);
window.FRMSheet={open:openSheet,close:()=>close(true),isOpen:()=>open};
})();
