/* FantasyRM — HUD do combate: Estágio, cartão do inimigo (mobs, chefes, bosses de DG e Boss Mundial) e Ataque Carregado.
   Os elementos originais (#stage, #kill, #enemyName, #enemyCast, #statusEffects) continuam recebendo os textos do jogo;
   aqui só reorganizamos e desenhamos por cima. */
(function(){
'use strict';
const CSS=`
#game .battle .hud{z-index:41!important;left:10px!important;right:10px!important;top:10px!important;justify-content:flex-start!important;align-items:flex-start!important;pointer-events:none}
#game .battle .hud #enemyName{display:none!important}
#game .battle .hud .hudbox.frh-stage{display:flex!important;flex-direction:column;gap:5px;min-width:112px;padding:7px 10px 8px!important;border-radius:14px!important;background:linear-gradient(160deg,rgba(18,30,58,.92),rgba(6,11,25,.92))!important;border:1px solid rgba(233,196,106,.45)!important;box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08)!important;font-family:'Nunito Sans',system-ui,sans-serif!important;color:#e8eefc}
.frh-stage .r1{display:flex;align-items:baseline;gap:6px;line-height:1}
.frh-stage .r1 small{font:800 9.5px 'Nunito Sans';letter-spacing:.16em;color:#f6d886}
.frh-stage .r1 b{font:700 20px Cinzel,serif!important;color:#fff;text-shadow:0 0 10px rgba(233,196,106,.45)}
.frh-stage .r2{display:flex;align-items:center;gap:6px}
.frh-stage .segs{display:flex;gap:2px;flex:1}
.frh-stage .segs i{flex:1;height:5px;border-radius:2px;background:rgba(255,255,255,.12)}
.frh-stage .segs i.on{background:linear-gradient(180deg,#f6d886,#d9a743);box-shadow:0 0 6px rgba(246,216,134,.55)}
.frh-stage .cnt{font:800 10.5px 'Nunito Sans';color:#c9d4ec;white-space:nowrap}
.frh-stage .cnt span{color:#fff}
#frhRight{position:absolute;right:10px;top:10px;z-index:41;width:min(232px,58%);display:flex;flex-direction:column;align-items:stretch;gap:6px;pointer-events:none}
#frhEnemy{display:flex;align-items:center;gap:8px;padding:6px 9px 7px 6px;border-radius:14px;background:linear-gradient(160deg,rgba(18,30,58,.92),rgba(6,11,25,.92));border:1px solid rgba(255,255,255,.16);box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.08);font-family:'Nunito Sans',system-ui,sans-serif;color:#e8eefc}
#frhEnemy .th{flex:0 0 38px;width:38px;height:38px;border-radius:11px;overflow:hidden;display:grid;place-items:center;font-size:20px;background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.14),rgba(6,11,25,.9) 75%);border:1.5px solid rgba(255,255,255,.25)}
#frhEnemy .th img{width:100%;height:100%;object-fit:cover;object-position:50% 18%}
#frhEnemy .tx{flex:1;min-width:0}
#frhEnemy .tg{display:inline-block;margin-bottom:2px;padding:1px 6px;border-radius:999px;font:900 8.5px 'Nunito Sans';letter-spacing:.12em;color:#c9d4ec;background:rgba(255,255,255,.08)}
#frhEnemy .nm{display:block;font:800 13.5px 'Nunito Sans';color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.15}
#frhEnemy .sb{font-weight:700;font-size:10.5px;color:#9fb0cf;margin-left:4px}
#frhEnemy .hp{position:relative;height:9px;margin-top:4px;border-radius:5px;background:rgba(0,0,0,.45);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
#frhEnemy .hp i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:linear-gradient(180deg,#ff8a7a,#e0344a);transition:width .25s}
#frhEnemy .hp em{position:absolute;inset:0;display:grid;place-items:center;font:900 7.5px 'Nunito Sans';font-style:normal;color:#fff;text-shadow:0 1px 2px #000;letter-spacing:.04em}
#frhEnemy.fb-boss{border-color:rgba(255,92,115,.65);box-shadow:0 6px 16px rgba(0,0,0,.45),0 0 14px rgba(255,92,115,.3),inset 0 1px 0 rgba(255,255,255,.08)}
#frhEnemy.fb-boss .th{border-color:#ff5c73;box-shadow:0 0 10px rgba(255,92,115,.5)}
#frhEnemy.fb-boss .tg{color:#fff;background:linear-gradient(90deg,#d1452f,#ff5c73)}
#frhEnemy.fb-dg .tg{background:linear-gradient(90deg,#7c3aed,#c084fc)}
#frhEnemy.fb-dg{border-color:rgba(192,132,252,.6);box-shadow:0 6px 16px rgba(0,0,0,.45),0 0 14px rgba(192,132,252,.3)}
#frhEnemy.fb-dg .th{border-color:#c084fc}
#frhEnemy.fb-world .tg{color:#1c1203;background:linear-gradient(90deg,#f6d886,#d9a743)}
#frhEnemy.fb-world{border-color:rgba(246,216,134,.7);box-shadow:0 6px 16px rgba(0,0,0,.45),0 0 16px rgba(246,216,134,.35)}
#frhEnemy.fb-world .th{border-color:#f6d886}
#frhRight #statusEffects{position:static!important;top:auto!important;right:auto!important;max-width:none!important;justify-content:flex-end}
#frhRight #statusEffects:empty{display:none}
#frhRight #enemyCast{position:relative!important;left:auto!important;right:auto!important;top:auto!important;transform:none!important;width:auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;text-align:left!important}
#frhRight #enemyCast.hidden{display:none!important}
#frhRight #enemyCast .enemyCastName,#frhRight #enemyCast .enemyCastBar{display:none!important}
#frhCast{display:flex;gap:8px;align-items:center;padding:7px 9px;border-radius:14px;background:linear-gradient(160deg,rgba(70,12,24,.94),rgba(20,6,12,.94));border:1px solid #ff5c73;box-shadow:0 0 0 0 rgba(255,92,115,.6),0 6px 16px rgba(0,0,0,.5);animation:frhPulse 1s ease-in-out infinite;font-family:'Nunito Sans',system-ui,sans-serif}
@keyframes frhPulse{50%{box-shadow:0 0 18px 2px rgba(255,92,115,.55),0 6px 16px rgba(0,0,0,.5)}}
#frhCast .ci{flex:0 0 34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:18px;background:radial-gradient(circle,rgba(255,92,115,.35),rgba(20,6,12,.9) 70%);border:1.5px solid #ff8a9a}
#frhCast .cx{flex:1;min-width:0}
#frhCast .cl{display:flex;justify-content:space-between;gap:6px;font:900 8.5px 'Nunito Sans';letter-spacing:.14em;color:#ffb4c0}
#frhCast .cl b{color:#fff;letter-spacing:0;font-size:10.5px}
#frhCast .cn{font:800 13px 'Nunito Sans';color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}
#frhCast .cb{position:relative;height:7px;margin-top:4px;border-radius:4px;background:rgba(0,0,0,.5);overflow:hidden}
#frhCast .cb i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,#ffb347,#ff5c73,#ff2d55)}
#frhCast .cb i:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent);animation:frhShine .9s linear infinite}
@keyframes frhShine{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
#frhCast .ch{margin-top:3px;font:800 9.5px 'Nunito Sans';color:#8dffb0}
`;
function inject(){if(document.getElementById('frhCSS'))return;const s=document.createElement('style');s.id='frhCSS';s.textContent=CSS;document.head.appendChild(s)}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>{n=Math.max(0,Math.ceil(Number(n)||0));return n>=1e6?(n/1e6).toFixed(1).replace('.',',')+'M':n>=1e4?Math.round(n/1e3)+'k':n.toLocaleString('pt-BR')};
let built=false,lastThumb='',lastCastKey='',lastName='',lastThumbAt=0,curThumb='';
function build(){
  const bt=document.querySelector('#game .battle'),hud=bt&&bt.querySelector('.hud'),st=document.getElementById('stage'),kl=document.getElementById('kill');
  if(!bt||!hud||!st||!kl)return false;
  const box=st.closest('.hudbox');
  if(box&&!box.classList.contains('frh-stage')){
    box.classList.add('frh-stage');box.textContent='';
    const r1=document.createElement('div');r1.className='r1';r1.innerHTML='<small>ESTÁGIO</small>';r1.appendChild(st);
    const r2=document.createElement('div');r2.className='r2';r2.innerHTML='<div class="segs">'+'<i></i>'.repeat(10)+'</div>';
    const cnt=document.createElement('span');cnt.className='cnt';cnt.appendChild(kl);cnt.append('/10');r2.appendChild(cnt);
    box.append(r1,r2);
  }
  let right=document.getElementById('frhRight');
  if(!right){
    right=document.createElement('div');right.id='frhRight';
    right.innerHTML='<div id="frhEnemy"><span class="th"></span><div class="tx"><span class="tg"></span><span class="nm"></span><div class="hp"><i></i><em></em></div></div></div>';
    bt.appendChild(right);
  }
  const se=document.getElementById('statusEffects'),ec=document.getElementById('enemyCast');
  if(ec&&ec.parentElement!==right)right.appendChild(ec);
  if(se&&se.parentElement!==right)right.appendChild(se);
  if(ec&&!document.getElementById('frhCast')){const c=document.createElement('div');c.id='frhCast';c.innerHTML='<span class="ci"></span><div class="cx"><div class="cl"><span>⚠️ ATAQUE CARREGADO</span><b></b></div><div class="cn"></div><div class="cb"><i></i></div><div class="ch">🛡️ Use uma skill COUNTER para interromper!</div></div>';ec.appendChild(c)}
  built=true;return true;
}
function mobThumb(){
  const mob=document.getElementById('mob');if(!mob)return '';
  const img=mob.querySelector('img');if(img&&img.src)return img.src;
  let best=null,area=0;[mob,...mob.querySelectorAll('*')].forEach(e=>{const m=/url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(e).backgroundImage);if(m){const r=e.getBoundingClientRect(),a=r.width*r.height;if(a>=area){area=a;best=m[1]}}});
  return best||'';
}
function sync(){
  try{
    if(!document.querySelector('#game .battle'))return;
    if(!built||!document.getElementById('frhRight')||!document.querySelector('.frh-stage'))build();
    const right=document.getElementById('frhRight');if(!right)return;
    const hud=document.querySelector('#game .battle .hud');if(hud){const t=hud.offsetTop;if(right.style.top!==t+'px')right.style.top=t+'px'}
    /* Estágio */
    const k=Math.max(0,Math.min(10,Number(document.getElementById('kill')?.textContent)||0));
    document.querySelectorAll('.frh-stage .segs i').forEach((i,n)=>i.classList.toggle('on',n<k));
    /* Inimigo */
    const raw=(document.getElementById('enemyName')?.textContent||'').trim();
    const e=typeof E!=='undefined'&&E?E:null;
    let txt=raw.replace(/\s*⚠️\s*$/,'').replace(/^[^\p{L}\p{N}]+/u,'').trim(),sub='';
    const parts=txt.split(' • ');if(parts.length>1){txt=parts[0];sub=parts.slice(1).join(' • ')}
    let kind='',tag='MONSTRO',ico='👾';
    if(e&&e.world){kind='world';tag='BOSS MUNDIAL';ico='🌍'}
    else if(e&&e.guildDungeon){kind='dg';tag='BOSS DA GUILDA';ico='🏰'}
    else if(e&&(e.dungeon||e.coop)){kind='dg';tag='BOSS DE DUNGEON';ico='🏰'}
    else if(e&&e.boss||/⚠️/.test(raw)){kind='boss';tag='CHEFE';ico='💀'}
    const card=document.getElementById('frhEnemy');
    const cls=kind?('fb-'+kind+(kind!=='boss'?' fb-boss':'')):'';if(card.dataset.k!==cls){card.className=cls.trim();card.dataset.k=cls}
    card.querySelector('.tg').textContent=tag;
    const nm=card.querySelector('.nm'),nh=esc(txt)+(sub?'<span class="sb">'+esc(sub)+'</span>':'');if(nm.innerHTML!==nh)nm.innerHTML=nh;
    const now=Date.now();if(raw!==lastName||now-lastThumbAt>400){lastName=raw;lastThumbAt=now;curThumb=mobThumb()}const th=curThumb,tk=th||ico;if(tk!==lastThumb){lastThumb=tk;card.querySelector('.th').innerHTML=th?'<img src="'+esc(th)+'" alt="">':ico}
    const hp=e?Math.max(0,Number(e.hp)||0):0,mx=e?Math.max(1,Number(e.hpMax||e.maxHp)||1):1;
    card.querySelector('.hp i').style.width=Math.max(0,Math.min(100,hp/mx*100))+'%';
    card.querySelector('.hp em').textContent=e?fmt(hp)+' / '+fmt(mx):'';
    card.style.display=raw?'':'none';
    /* Ataque carregado */
    const c=typeof enemyCast!=='undefined'?enemyCast:null,box=document.getElementById('frhCast');
    if(c&&box){
      const key=(c.icon||'')+c.name+c.start;if(key!==lastCastKey){lastCastKey=key;box.querySelector('.ci').textContent=c.icon||'⚠️';box.querySelector('.cn').textContent=c.name||'Ataque especial'}
      const dur=Math.max(1,c.end-c.start),left=Math.max(0,c.end-Date.now());
      box.querySelector('.cb i').style.width=Math.min(100,(1-left/dur)*100)+'%';
      box.querySelector('.cl b').textContent=(left/1000).toFixed(1)+'s';
    }
  }catch(err){}
}
inject();
setInterval(()=>{if(!document.hidden)sync()},80);
window.FRMCombatHud={sync,build};
/* Proteção: o combate nunca roda 2x no mesmo ritmo (evita o mob atacar em dobro se um timer duplicar) */
(function(){const orig=window.tick;if(typeof orig!=='function'||orig._frhGuard)return;let last=0;const g=function(){const n=Date.now();if(n-last<650)return;last=n;return orig.apply(this,arguments)};g._frhGuard=1;window.tick=g})();
})();
