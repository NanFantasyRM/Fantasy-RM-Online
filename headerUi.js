/* FantasyRM — barra do topo do jogo.
   Linha 1: retrato com moldura + nome, nível e EXP do herói, botões de Som e Sair.
   Linha 2: Ouro, Cristais e Pedras em cápsulas.
   Linha 3 (celular): Herói, Mochila, Skills, Cidade e + com ícone, nome e destaque na aba aberta.
   Mantém os mesmos IDs (#gold, #crystals, #stones) e os mesmos botões do jogo. */
(function(){
'use strict';
const css=`
body.game-mode #game>.top{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;grid-template-areas:"hero act" "cur cur"!important;align-items:center!important;gap:10px 10px!important;padding:10px 12px 12px!important;border-radius:20px!important;border:1px solid rgba(233,196,106,.35)!important;background:radial-gradient(120% 140% at 0 0,rgba(233,196,106,.16),transparent 55%),radial-gradient(90% 120% at 100% 0,rgba(91,140,255,.14),transparent 60%),linear-gradient(170deg,#16254c,#0a1228 70%)!important;box-shadow:0 10px 28px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.07)!important;position:relative!important;overflow:hidden!important;height:auto!important;min-height:0!important;max-height:none!important;flex-wrap:nowrap!important}
body.game-mode #game>.top:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 22px,rgba(255,255,255,.015) 22px 23px);pointer-events:none}
body.game-mode #game>.top>b{display:none!important}
#frsHdrHero{grid-area:hero;display:flex;align-items:center;gap:10px;min-width:0;position:relative;z-index:1}
#frsHdrHero .pf{flex:0 0 50px;width:50px;height:50px;display:grid;place-items:center;cursor:pointer}
#frsHdrHero .pf .rmPortrait{--portrait-size:46px!important}
#frsHdrHero .tx{min-width:0;flex:1}
#frsHdrHero .k{font:700 9px Cinzel,serif;letter-spacing:.24em;color:#e9c46a;opacity:.9;white-space:nowrap}
#frsHdrHero .nm{display:flex;align-items:baseline;gap:6px;min-width:0}
#frsHdrHero .nm b{font:700 16px Cinzel,serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 8px rgba(0,0,0,.6)}
#frsHdrHero .nm span{flex:0 0 auto;padding:1px 7px;border-radius:999px;font:800 10.5px 'Nunito Sans',sans-serif;color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743)}
#frsHdrHero .xp{margin-top:5px;height:5px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden;max-width:190px}
#frsHdrHero .xp i{display:block;height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,#b8893a,#f6d886);box-shadow:0 0 8px rgba(246,216,134,.6);transition:width .4s}
body.game-mode #game>.top .currency{display:contents!important}
body.game-mode #game>.top .currency>span{grid-area:auto;display:none}
#frsHdrCur{grid-area:cur;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;position:relative;z-index:1}
#frsHdrCur>span{display:flex!important;align-items:center;justify-content:center;gap:6px;min-width:0;height:36px;padding:0 10px!important;border-radius:999px!important;background:rgba(6,11,25,.7)!important;border:1px solid rgba(var(--hc),.45)!important;box-shadow:inset 0 0 12px rgba(var(--hc),.12)!important;font:800 15px 'Nunito Sans',sans-serif!important;color:#fff!important;font-variant-numeric:tabular-nums;white-space:nowrap}
#frsHdrCur>span b{font:inherit!important;color:inherit!important;overflow:hidden;text-overflow:ellipsis}
#frsHdrCur>span img,#frsHdrCur>span .ic{width:20px;height:20px;flex:0 0 20px;object-fit:contain;font-size:16px;line-height:20px;text-align:center;filter:drop-shadow(0 0 6px rgba(var(--hc),.6))}
#frsHdrAct{grid-area:act;display:flex;gap:6px;position:relative;z-index:1}
body.game-mode #game>.top #frsHdrAct .smallbtn{width:44px!important;height:44px!important;min-width:0!important;padding:0!important;border-radius:14px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:1px!important;font-size:17px!important;line-height:1!important;background:rgba(6,11,25,.6)!important;border:1px solid rgba(233,196,106,.3)!important;color:#e8eefc!important}
body.game-mode #game>.top #frsHdrAct .smallbtn small{font:800 8.5px 'Nunito Sans',sans-serif;color:#9fb0cf;letter-spacing:.04em}
body.game-mode #game>.top #frsHdrAct .smallbtn.out{border-color:rgba(255,120,120,.4)!important}
@media(min-width:901px){
 body.game-mode #game>.top{grid-template-columns:minmax(0,1fr) minmax(360px,460px) auto!important;grid-template-areas:"hero cur act"!important}
}
@media(max-width:900px){
 body.game-mode #game .mobileNav{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr)) 52px!important;gap:6px!important;margin:8px 0 10px!important;padding:5px!important;border-radius:18px!important;background:linear-gradient(180deg,rgba(14,24,48,.95),rgba(8,13,28,.95))!important;border:1px solid rgba(233,196,106,.22)!important;box-shadow:0 6px 18px rgba(0,0,0,.35)!important}
 body.game-mode #game .mobileNav>.smallbtn,body.game-mode #game .mobileNav .moreBtn{position:relative!important;height:54px!important;min-width:0!important;padding:4px 2px!important;border-radius:13px!important;border:1px solid transparent!important;background:transparent!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:2px!important;font:800 11px 'Nunito Sans',sans-serif!important;color:#9fb0cf!important;box-shadow:none!important;width:100%!important}
 body.game-mode #game .mobileNav .fi{font-size:21px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.5))}
 body.game-mode #game .mobileNav>.smallbtn.on{color:#f6d886!important;background:radial-gradient(80% 90% at 50% 100%,rgba(233,196,106,.28),transparent 70%),rgba(233,196,106,.08)!important;border-color:rgba(233,196,106,.45)!important}
 body.game-mode #game .mobileNav>.smallbtn.on:after{content:'';position:absolute;left:28%;right:28%;bottom:3px;height:3px;border-radius:3px;background:#f6d886;box-shadow:0 0 8px #f6d886}
 body.game-mode #game .mobileNav .moreWrap{min-width:0}
 body.game-mode #game .mobileNav .moreBtn{font-size:24px!important;color:#f6d886!important;background:rgba(233,196,106,.1)!important;border-color:rgba(233,196,106,.35)!important}
}
`;
let built=false,lastKey='';
const fmt=n=>{n=Number(String(n).replace(/\D/g,''))||0;return n>=1e7?(n/1e6).toFixed(1).replace('.',',')+'M':n.toLocaleString('pt-BR')};
function build(){
  const top=document.querySelector('#game>.top');if(!top||built)return!!built;
  const st=document.createElement('style');st.id='frsHdrCSS';st.textContent=css;document.body.appendChild(st);
  const hero=document.createElement('div');hero.id='frsHdrHero';
  hero.innerHTML='<div class="pf" title="Herói" onclick="showTab(\'character\')"></div><div class="tx"><div class="k">✦ FANTASYRM ONLINE</div><div class="nm"><b></b><span></span></div><div class="xp"><i></i></div></div>';
  top.insertBefore(hero,top.firstChild);
  const cur=document.createElement('div');cur.id='frsHdrCur';
  const tint={Ouro:'233,196,106',Cristais:'96,200,255','Pedras de Encantamento':'96,140,255'};
  top.querySelectorAll('.currency>span').forEach(sp=>{sp.style.setProperty('--hc',tint[sp.title]||'233,196,106');
    [...sp.childNodes].forEach(n=>{if(n.nodeType===3&&n.textContent.trim()){const i=document.createElement('span');i.className='ic';i.textContent=n.textContent.trim();n.replaceWith(i)}});cur.appendChild(sp)});
  top.appendChild(cur);
  new MutationObserver(fmtCur).observe(cur,{subtree:true,childList:true,characterData:true});fmtCur();
  const act=document.createElement('div');act.id='frsHdrAct';
  top.querySelectorAll('.currency>button').forEach(b=>{const t=b.textContent.trim(),ic=t.split(' ')[0],lb=t.slice(ic.length).trim();b.innerHTML=ic+'<small>'+lb+'</small>';b.title=lb;if(/sair/i.test(lb))b.classList.add('out');act.appendChild(b)});
  top.appendChild(act);
  document.querySelectorAll('#game .mobileNav>.smallbtn').forEach(b=>{const t=b.textContent.trim(),ic=t.split(' ')[0],lb=t.slice(ic.length).trim();b.innerHTML='<span class="fi">'+ic+'</span>'+lb;const m=/showTab\('(\w+)'\)/.exec(b.getAttribute('onclick')||'');if(m)b.dataset.tab=m[1]});
  built=true;return true;
}
function fmtBtns(){document.querySelectorAll('#frsHdrAct .smallbtn').forEach(b=>{if(b.querySelector('small'))return;const t=b.textContent.trim(),ic=t.split(' ')[0],lb=t.slice(ic.length).trim();b.innerHTML=ic+'<small>'+lb+'</small>'})}
function fmtCur(){document.querySelectorAll('#frsHdrCur b[id]').forEach(b=>{const t=b.textContent.trim();if(/^\d{4,}$/.test(t))b.textContent=Number(t).toLocaleString('pt-BR')})}
function tick(){
  try{fmtBtns();
    if(!build()||typeof P==='undefined'||!P)return;
    const hero=document.getElementById('frsHdrHero');
    hero.querySelector('.nm b').textContent=P.name||P.cls||'Herói';
    hero.querySelector('.nm span').textContent='Nv. '+(Number(P.level)||1);
    const bar=document.getElementById('xpbar');if(bar)hero.querySelector('.xp i').style.width=bar.style.width||'0%';
    const frame=document.querySelector('#rmCurrentPortrait .rmPortrait')?.dataset.frame||'nivel-30';
    const key=JSON.stringify([P.cls,P.avatar,frame]);
    if(key!==lastKey&&typeof window.rmPortraitHtml==='function'){lastKey=key;hero.querySelector('.pf').innerHTML=rmPortraitHtml(P,{size:46,frame})}
    const tab=typeof rmLastGameTab!=='undefined'?rmLastGameTab:'',open=!window.FRMSheet||FRMSheet.isOpen();
    document.querySelectorAll('#game .mobileNav>.smallbtn').forEach(b=>b.classList.toggle('on',open&&b.dataset.tab===tab));
  }catch(e){console.warn('headerUi:',e)}
}
setInterval(tick,1000);
const legacyAudio=window.updateAudioButton;if(typeof legacyAudio==='function')window.updateAudioButton=function(){const r=legacyAudio.apply(this,arguments);try{fmtBtns()}catch(e){}return r};
document.addEventListener('click',()=>setTimeout(tick,60),true);
tick();
})();
