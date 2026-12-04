/* FantasyRM — área de combate ocupa o espaço livre da tela no celular.
   A batalha cresce para baixo até o painel de Skills encostar no fim da tela (entre 410px e 640px).
   Não mexe nas arenas especiais (Pets, Câmara EXP, Guilda) nem no computador. */
(function(){
'use strict';
const BASE=410,MAX=640;
let raf=0;
function apply(){
  raf=0;
  const bt=document.querySelector('main > .battle');if(!bt)return;
  const dock=document.getElementById('rmSkillDock');
  const skip=innerWidth>900||document.body.classList.contains('rmGuildBattleMode')||bt.classList.contains('petSoloArena')||bt.classList.contains('expSoloArena')||document.getElementById('game')?.classList.contains('hidden');
  if(skip||!dock||!dock.getClientRects().length){if(bt.style.height){bt.style.removeProperty('height')}return}
  const cur=bt.getBoundingClientRect().height||BASE;
  const dockBottom=dock.getBoundingClientRect().bottom+scrollY-(cur-BASE);   // onde o painel ficaria com a altura padrão
  const free=innerHeight-dockBottom-12-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab'))||0);
  const h=Math.round(Math.max(BASE,Math.min(MAX,BASE+free)));
  const v=h+'px';if(bt.style.height!==v)bt.style.setProperty('height',v,'important');
}
const req=()=>{if(!raf)raf=requestAnimationFrame(apply)};
addEventListener('resize',req);addEventListener('orientationchange',req);
setInterval(req,1000);
new MutationObserver(req).observe(document.body,{attributes:true,attributeFilter:['class']});
req();
window.FRMCombatLayout={apply};
})();
