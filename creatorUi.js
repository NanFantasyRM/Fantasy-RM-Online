/* FantasyRM — escolha de classe e criação de personagem com visual navy/dourado.
   As artes ficam inteiras dentro das molduras (cabeça e pés sem corte), com brilho na cor da classe. */
(function(){
'use strict';
const COLOR={Guerreiro:'239,68,68',Arqueiro:'74,222,128',Mago:'168,85,247',Assassino:'139,92,246'};
const ICON={Guerreiro:'⚔️',Arqueiro:'🏹',Mago:'🔮',Assassino:'🗡️'};
const ROLE={Guerreiro:'Tanque • Corpo a corpo',Arqueiro:'Dano • À distância',Mago:'Magia • Área',Assassino:'Crítico • Velocidade'};
const ART='[role="img"]';
const css=`
#chars.frs-cc-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important}
@media(min-width:900px){#chars.frs-cc-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important}}
.frs-cc{position:relative;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:18px;border:1px solid rgba(var(--cc),.45);background:linear-gradient(180deg,rgba(var(--cc),.10),rgba(9,15,32,.96) 45%),#0b1328;box-shadow:0 10px 26px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;font-family:'Nunito Sans',system-ui,sans-serif;color:#e8eefc;cursor:pointer;transition:transform .15s,box-shadow .15s}
.frs-cc:active{transform:scale(.98)}
.frs-cc .stage{position:relative;aspect-ratio:3/4;border-radius:14px;overflow:hidden;background:radial-gradient(70% 55% at 50% 62%,rgba(var(--cc),.45),transparent 70%),linear-gradient(180deg,#13214a,#070d1f);border:1px solid rgba(255,255,255,.06)}
.frs-cc .stage:after{content:'';position:absolute;left:12%;right:12%;bottom:5%;height:9%;border-radius:50%;border:1.5px solid rgba(233,196,106,.75);background:radial-gradient(closest-side,rgba(var(--cc),.35),transparent);box-shadow:0 0 16px rgba(var(--cc),.5)}
#chars .frs-cc .stage ${ART},#socialModal #socialCard .rmCreator .rmHeroBackdrop ${ART},#socialModal #socialCard .rmCreator .rmClassPreview span ${ART}{position:absolute!important;inset:6% 4% 8% 4%!important;width:auto!important;height:auto!important;aspect-ratio:auto!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;transform:none!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;z-index:1;filter:drop-shadow(0 8px 14px rgba(0,0,0,.55))}
#chars .frs-cc .stage .warriorArt,#socialModal #socialCard .rmCreator .rmClassPreview span .warriorArt{background-size:auto 86%!important;background-position:46% 100%!important}
.frs-cc .stage .ico{position:absolute;top:8px;left:8px;z-index:2;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:rgba(6,11,25,.75);border:1px solid rgba(var(--cc),.6);font-size:15px}
.frs-cc h3{margin:2px 2px 0!important;font:700 17px Cinzel,serif!important;color:#f6d886!important;letter-spacing:.02em}
.frs-cc .role{margin:-6px 2px 0;font-size:10.5px;color:#9fb0cf}
.frs-cc .st{display:grid;grid-template-columns:30px 1fr 28px;align-items:center;gap:6px;font-size:10.5px;color:#9fb0cf}
.frs-cc .st i{display:block;height:5px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}
.frs-cc .st i b{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,rgba(var(--cc),.75),rgb(var(--cc)))}
.frs-cc .st em{font-style:normal;font-weight:800;color:#fff;text-align:right}
.frs-cc .go{margin-top:2px;border:0;border-radius:12px;padding:10px 6px;font:800 12.5px 'Nunito Sans',sans-serif;color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);box-shadow:0 3px 0 #8a6420,0 6px 14px rgba(233,196,106,.25);cursor:pointer}
/* Criação de personagem */
.rmCreator{--cc:233,196,106}
#socialModal #socialCard:has(.rmCreator){overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain!important;touch-action:pan-y!important;padding:12px!important}
#socialModal #socialCard .rmCreator{width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important;margin:0!important;overflow-x:hidden!important;overflow-y:visible!important}
#socialModal #socialCard .rmCreator *{box-sizing:border-box}
#socialModal #socialCard .rmCreator .rmCreatorGrid,#socialModal #socialCard .rmCreator .rmHeroStage,#socialModal #socialCard .rmCreator .rmOptions,#socialModal #socialCard .rmCreator .rmCreatorFoot{max-width:100%!important;min-width:0!important}
.rmCreator .rmCreatorTitle{font-family:Cinzel,serif!important;color:#f6d886!important;letter-spacing:.06em!important}
.rmCreator .rmCreatorSub{color:#9fb0cf!important}
.rmCreator .rmHeroBackdrop{position:relative!important;height:clamp(260px,62vw,380px)!important;min-height:0!important;border-radius:18px!important;overflow:hidden!important;border:1px solid rgba(var(--cc),.5)!important;background:radial-gradient(60% 55% at 50% 60%,rgba(var(--cc),.42),transparent 70%),linear-gradient(180deg,#13214a,#060b1c)!important;box-shadow:inset 0 0 40px rgba(var(--cc),.18),0 10px 26px rgba(0,0,0,.4)!important}
.rmCreator .rmHeroBackdrop:after{content:'';position:absolute;left:18%;right:18%;bottom:4%;height:10%;border-radius:50%;border:1.5px solid rgba(233,196,106,.8);background:radial-gradient(closest-side,rgba(var(--cc),.4),transparent);box-shadow:0 0 22px rgba(var(--cc),.55);z-index:0}
#socialModal #socialCard .rmCreator .rmHeroBackdrop ${ART}{inset:5% 6% 7% 6%!important}
.rmCreator .rmHeroGlow{display:none!important}
.rmCreator .rmClassPreview{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px!important;margin-top:10px!important}
.rmCreator .rmClassPreview button{position:relative!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:4px!important;padding:6px 6px 8px!important;border-radius:14px!important;border:1px solid rgba(255,255,255,.08)!important;background:linear-gradient(180deg,#13214a,#0a1226)!important;overflow:hidden!important;min-height:0!important;height:auto!important}
#socialModal #socialCard .rmCreator .rmClassPreview button span{position:relative!important;display:block!important;height:clamp(78px,22vw,110px)!important;min-height:0!important;max-height:none!important;width:auto!important;overflow:hidden!important;border-radius:10px!important;background:radial-gradient(60% 60% at 50% 65%,rgba(var(--bc),.4),transparent 70%)!important}
#socialModal #socialCard .rmCreator .rmClassPreview span ${ART}{inset:4% 2% 2% 2%!important}
.rmCreator .rmClassPreview button b{font:800 11.5px 'Nunito Sans',sans-serif!important;color:#e8eefc!important;text-align:center!important}
.rmCreator .rmClassPreview button.active{border-color:rgb(var(--cc))!important;box-shadow:0 0 0 1px rgb(var(--cc)),0 0 16px rgba(var(--cc),.45)!important}
.rmCreator .rmClassPreview button.active b{color:#f6d886!important}
.rmCreator .rmTabs{border-color:rgba(233,196,106,.25)!important;background:rgba(6,11,25,.6)!important;border-radius:14px!important;padding:4px!important;gap:4px!important}
.rmCreator .rmTabs button{border-radius:10px!important;background:transparent!important;color:#9fb0cf!important;font-weight:800!important;border:0!important}
.rmCreator .rmTabs button.active{color:#1c1203!important;background:linear-gradient(180deg,#f6d886,#d9a743)!important;box-shadow:0 3px 10px rgba(233,196,106,.3)!important}
.rmCreator .rmOptions button.selected,.rmCreator .avatarChoice button.selected,.rmCreator .rmOptions .choices button.active{border-color:#f6d886!important;box-shadow:0 0 0 1px #f6d886,0 0 12px rgba(246,216,134,.4)!important;color:#f6d886!important}
.rmCreator .rmClassInfo strong{font-family:Cinzel,serif!important;color:#f6d886!important}
.rmCreator .creatorNameBox input{border-color:rgba(233,196,106,.35)!important;background:#0a1226!important}
.rmCreator .rmCreateBtn{color:#1c1203!important;background:linear-gradient(180deg,#f6d886,#d9a743)!important;box-shadow:0 4px 0 #8a6420,0 10px 24px rgba(233,196,106,.3)!important;border:0!important;font-family:Cinzel,serif!important;font-weight:900!important;letter-spacing:.06em!important}
.rmCreator .creatorClassList button{border-radius:14px!important}
.rmCreator .creatorClassList button.selected{border-color:#f6d886!important;box-shadow:0 0 14px rgba(246,216,134,.35)!important}

/* Carregamento das artes: brilho girando até a imagem chegar, depois aparece suavemente */
[role="img"].frs-ld{opacity:0!important}
#chars .frs-cc .stage [role="img"],#socialCard .rmCreator [role="img"],#rmHeroCarousel #heroImg [role="img"]{transition:opacity .3s ease}
#chars .frs-cc .stage:has(.frs-ld):before,#socialCard .rmCreator .rmHeroBackdrop:has(.frs-ld):before,#socialCard .rmCreator .rmClassPreview span:has(.frs-ld):before,#rmHeroCarousel #heroImg:has(.frs-ld):before{content:'';position:absolute;left:50%;top:45%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid rgba(233,196,106,.2);border-top-color:#f6d886;animation:frsSpin .8s linear infinite;z-index:3}
#rmHeroCarousel #heroImg{position:relative}
@keyframes frsSpin{to{transform:rotate(360deg)}}
`;
function inject(){if(document.getElementById('frsCreatorCSS'))return;const st=document.createElement('style');st.id='frsCreatorCSS';st.textContent=css;document.body.appendChild(st)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));


const loaded=new Set();
function urlOf(el){const m=/url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage||'');return m?m[1]:''}
function preload(u){if(!u||loaded.has(u))return Promise.resolve();return new Promise(res=>{const im=new Image();im.decoding='async';im.onload=im.onerror=()=>{loaded.add(u);res()};im.src=u})}
function watch(root){
  if(!root)return;
  root.querySelectorAll('[role="img"]').forEach(el=>{const u=urlOf(el);if(!u||loaded.has(u))return;
    const probe=new Image();probe.src=u;if(probe.complete&&probe.naturalWidth){loaded.add(u);return}
    el.classList.add('frs-ld');preload(u).then(()=>el.classList.remove('frs-ld'))});
}
function srcsFor(cls,max){const out=[];for(let h=0;h<=max;h++){try{const m=/url\('([^']+)'\)/.exec(avatarHtml(Object.assign(defaultAvatar(cls),{hairStyle:h}),cls));if(m&&!out.includes(m[1]))out.push(m[1])}catch(e){}}return out}
function preloadDefaults(){try{Object.keys(classes).forEach(n=>{const m=/url\('([^']+)'\)/.exec(avatarHtml(defaultAvatar(n),n,true));if(m)preload(m[1])})}catch(e){}}

const legacyChars=window.renderChars;
window.renderChars=function(){
  try{
    inject();const box=document.getElementById('chars');if(!box)return legacyChars&&legacyChars.apply(this,arguments);
    const list=Object.entries(classes),keys=['hp','mp','atk','def','agi'],max={};
    keys.forEach(k=>max[k]=Math.max(...list.map(([,c])=>Number(c[k])||0),1));
    box.classList.add('frs-cc-grid');
    setTimeout(()=>watch(box),0);
    box.innerHTML=list.map(([n,c])=>'<div class="frs-cc" style="--cc:'+(COLOR[n]||'233,196,106')+'" onclick="openAvatarCreator(\''+esc(n)+'\')"><div class="stage"><span class="ico">'+(ICON[n]||'✦')+'</span>'+avatarHtml(defaultAvatar(n),n,true)+'</div><h3>'+esc(n)+'</h3><div class="role">'+(ROLE[n]||'')+'</div>'+keys.map(k=>'<div class="st"><span>'+k.toUpperCase()+'</span><i><b style="width:'+Math.round((Number(c[k])||0)/max[k]*100)+'%"></b></i><em>'+(Number(c[k])||0)+'</em></div>').join('')+'<button type="button" class="go" onclick="event.stopPropagation();openAvatarCreator(\''+esc(n)+'\')">Personalizar ›</button></div>').join('');
  }catch(e){console.warn('creatorUi chars:',e);return legacyChars&&legacyChars.apply(this,arguments)}
};
const legacyCreator=window.renderAvatarCreator;
window.renderAvatarCreator=function(){
  const r=legacyCreator.apply(this,arguments);
  try{
    inject();const root=document.querySelector('.rmCreator');
    if(root&&typeof pendingClass!=='undefined')root.style.setProperty('--cc',COLOR[pendingClass]||'233,196,106');
    watch(root);if(typeof pendingClass!=='undefined')srcsFor(pendingClass,6).forEach(u=>preload(u));
    root&&root.querySelectorAll('.rmClassPreview button').forEach(b=>{const n=(b.querySelector('b')||{}).textContent;if(COLOR[n])b.style.setProperty('--bc',COLOR[n])});
  }catch(e){console.warn('creatorUi creator:',e)}
  return r;
};
const legacySlots=window.renderCharacterSlotCarousel;
if(typeof legacySlots==='function')window.renderCharacterSlotCarousel=function(){const r=legacySlots.apply(this,arguments);try{inject();watch(document.getElementById('heroImg'));
  [1,2,3].forEach(n=>{const p=typeof characterSlotRows!=='undefined'&&characterSlotRows[n]&&characterSlotRows[n].player;if(p){const m=/url\('([^']+)'\)/.exec(avatarHtml(p.avatar||defaultAvatar(p.cls),p.cls));if(m)preload(m[1])}})}catch(e){}return r};
inject();
if(window.requestIdleCallback)requestIdleCallback(preloadDefaults,{timeout:4000});else setTimeout(preloadDefaults,1500);
window.FRMImg={watch,preload};
try{if(document.getElementById('chars')&&document.querySelector('#chars .card.char'))window.renderChars()}catch(e){}
})();
