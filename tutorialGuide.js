/* FantasyRM — tutorial guiado.
   Em cima da "Jornada do Aventureiro" já existente (P.journeyTutorial), mostra exatamente onde tocar:
   escurece a tela, destaca o botão certo com um anel dourado, aponta com a mão e explica o passo.
   Acompanha a tela atual (combate, mochila, item aberto, janela de encantar, loja, cidade...).
   Se faltar material para o passo (pedras, ouro, um item), o tutorial dá de presente uma única vez. */
(function(){
'use strict';
const MILESTONES=[{lv:5,key:'enchant',title:'Encantamento'},{lv:15,key:'gems',title:'Gemas'},{lv:20,key:'dungeon',title:'Dungeons'},{lv:30,key:'pets',title:'Pets'},{lv:60,key:'goddess',title:'Deusas'}];
const css=`
#frsGuide{position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:none}
#frsGuide.on{display:block}
#frsGuide .hole{position:fixed;border-radius:14px;border:3px solid #f6d886;box-shadow:0 0 0 200vmax rgba(2,6,18,.55),0 0 22px 4px rgba(246,216,134,.85),inset 0 0 14px rgba(246,216,134,.5);transition:left .18s,top .18s,width .18s,height .18s;animation:frsGuidePulse 1.3s ease-in-out infinite}
#frsGuide.nohole .hole{display:none}
@keyframes frsGuidePulse{50%{box-shadow:0 0 0 200vmax rgba(2,6,18,.55),0 0 34px 8px rgba(246,216,134,1),inset 0 0 18px rgba(246,216,134,.7)}}
#frsGuide .hand{position:fixed;font-size:38px;line-height:1;filter:drop-shadow(0 4px 8px rgba(0,0,0,.7));transition:left .18s,top .18s;animation:frsGuideTap 1s ease-in-out infinite}
#frsGuide .hand.up{animation-name:frsGuideTapUp}
@keyframes frsGuideTap{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,10px)}}
@keyframes frsGuideTapUp{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,-10px)}}
#frsGuide.nohole .hand{display:none}
#frsGuide .tip{position:fixed;left:50%;transform:translateX(-50%);width:min(88vw,360px);padding:12px 14px 12px 14px;border-radius:16px;border:1.5px solid #f6d886;background:linear-gradient(170deg,#1b2b55,#0b1430);box-shadow:0 12px 30px rgba(0,0,0,.6),0 0 18px rgba(246,216,134,.35);font-family:'Nunito Sans',system-ui,sans-serif;color:#eef3ff;transition:top .18s}
#frsGuide .tip .k{font:700 9.5px Cinzel,serif;letter-spacing:.22em;color:#f6d886;display:flex;justify-content:space-between;gap:8px}
#frsGuide .tip .t{margin-top:5px;font-size:14.5px;font-weight:800;line-height:1.3}
#frsGuide .tip .s{margin-top:4px;font-size:11.5px;color:#9fb0cf}
#frsGuide .tip .dots{display:flex;gap:4px;margin-top:8px}
#frsGuide .tip .dots i{width:16px;height:4px;border-radius:4px;background:rgba(255,255,255,.15)}
#frsGuide .tip .dots i.on{background:#f6d886}
#frsGuide .tip{pointer-events:auto;padding-left:84px!important;min-height:78px}
#frsGuide .tip .bot{position:absolute;left:-10px;bottom:-8px;width:92px;height:92px;object-fit:contain;filter:drop-shadow(0 6px 12px rgba(0,0,0,.55)) drop-shadow(0 0 10px rgba(91,200,255,.3));animation:frsBotBob 2.4s ease-in-out infinite;transform-origin:50% 100%;pointer-events:none}
@keyframes frsBotBob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-5px) rotate(3deg)}}
.rmJourneyIcon.frsBot{position:relative;display:flex;justify-content:center;align-items:flex-end;height:118px;filter:none!important;font-size:0}
.rmJourneyIcon.frsBot img{width:118px;height:118px;object-fit:contain;filter:drop-shadow(0 8px 16px rgba(0,0,0,.55)) drop-shadow(0 0 14px rgba(91,200,255,.35));animation:frsBotBob 2.4s ease-in-out infinite;transform-origin:50% 100%}
.rmJourneyIcon.frsBot span{position:absolute;right:calc(50% - 72px);top:4px;font-size:30px;filter:drop-shadow(0 0 10px #66cfff)}
#frsGuide .tip .skip{position:absolute;right:10px;bottom:8px;border:0;background:none;color:#7f8fb0;font:700 11px 'Nunito Sans',sans-serif;text-decoration:underline;cursor:pointer;padding:4px}
body:has(#frsGuide.on) #rmJourneyObjective{display:none!important}
`;
const vis=e=>{if(!e||!e.isConnected||!e.getClientRects().length)return false;const w=e.ownerDocument.defaultView||window;return w.getComputedStyle(e).visibility!=='hidden'};
const q=(sel,root=document)=>[...root.querySelectorAll(sel)].find(vis)||null;
const byText=(sel,txt,root=document)=>[...root.querySelectorAll(sel)].find(e=>vis(e)&&(e.textContent||'').includes(txt))||null;
const tabNow=()=>typeof rmLastGameTab!=='undefined'?rmLastGameTab:'';
const sheetOn=t=>tabNow()===t&&(!window.FRMSheet||FRMSheet.isOpen()||innerWidth>900);
function nav(tab,label){return q('#game .mobileNav [data-tab="'+tab+'"]')||q('#game .mobileNav [onclick*="showTab(\''+tab+'\')"]')||byText('.navbtn',label)}
function goTab(tab,label,text){
  if(window.FRMSheet&&FRMSheet.isOpen()&&tabNow()!==tab&&innerWidth<=900){
    const cx=q('#frsSheetBar .cx'),bk=q('#frsSheetBar .bk');
    return {el:cx||bk,text:'Volte para o combate para abrir '+label+'.',sub:text};
  }
  return {el:nav(tab,label),text};
}
function town(key,label){
  if(sheetOn('town')){const b=q('[onclick*="kingdomTownGo(\''+key+'\'"]');if(b)return {el:b,text:'Toque em '+label+' na Cidade.'}}
  return goTab('town','a Cidade','Abra a Cidade do Reino.');
}
const gifts=()=>{const st=P.journeyTutorial=P.journeyTutorial||{};st.gifts=st.gifts||{};return st.gifts};
function gift(key,fn,msg){const g=gifts();if(g[key])return;g[key]=1;try{fn();toast('🎁 Presente do tutorial: '+msg);saveGame(false);update()}catch(e){}}
function itemOf(tile){const m=/'bag','?(\d+)'?/.exec(tile.getAttribute('onclick')||'');return m?P.bag[Number(m[1])]:null}
function bagTile(filter){
  const tiles=[...document.querySelectorAll('#tab .frs-tile,#tab .rm-bag-tile')].filter(vis);
  return (filter&&tiles.find(t=>{const x=itemOf(t);return x&&filter(x)}))||tiles[0]||null;
}
function ensureItem(){if(Array.isArray(P.bag)&&P.bag.length)return;gift('item',()=>{const it=buildDropItem(0,false);P.bag.push(it);setTimeout(()=>{try{window.renderBag()}catch(e){}},0)},'um equipamento para treinar.')}
const gemSlotFree=x=>{try{return normalizeRunes(x).length<runeSlots(x)}catch(e){return false}};
const overlayOpen=()=>vis(document.getElementById('equipArtOverlay'));
function gdFrame(){const f=document.getElementById('rmNewLayoutFrame');if(!f||f.dataset.kind!=='goddess'||!vis(f))return null;try{return f.contentDocument&&f.contentDocument.body?f:null}catch(e){return null}}
const inFrame=(f,sel)=>{try{return q(sel,f.contentDocument)}catch(e){return null}};

const FLOWS={
  enchant(){
    const act=q('#rmEnchantPanel .rm-ench-action');
    if(act){const x=window.rmEnchantSelected,c=x&&enchantCostInfo(x);if(c&&c.kind==='normal'&&Number(P.stones||0)<c.cost)gift('stones',()=>{P.stones=Number(P.stones||0)+c.cost;setTimeout(()=>{try{enchantPanel(x)}catch(e){}},0)},c.cost+' Pedras de Encantamento.');
      return {el:act,text:'Toque em ✦ ENCANTAR ✦ para deixar o item +1.',sub:'No +1 a chance é de 100%.',n:4}}
    if(overlayOpen()){const b=byText('#equipArtOverlay button','Encantar');if(b)return {el:b,text:'Toque em 💎 Encantar.',sub:'Aqui ficam todas as ações do equipamento.',n:3}}
    if(sheetOn('bag')){ensureItem();return {el:bagTile(),text:'Escolha um equipamento da mochila.',sub:'Pode ser qualquer item, de qualquer classe.',n:2}}
    return Object.assign(goTab('bag','a Mochila','Abra a Mochila.'),{sub:'É onde ficam seus equipamentos.',n:1});
  },
  gems(step){
    if(step<2){
      if(sheetOn('shop')){
        const buy=q('#tab .rm-gem-shop-buy');
        if(buy){const lv=1,price=typeof runePrice==='function'?runePrice(lv):0;if(price&&Number(P.gold||0)<price)gift('gold',()=>{P.gold=Number(P.gold||0)+price},price.toLocaleString('pt-BR')+' de ouro.');
          return {el:buy,text:'Toque em Comprar gemas.',sub:'Uma gema de nível 1 já serve.',n:3}}
        const tabBtn=byText('#tab .frs-tabs button','Gemas');if(tabBtn)return {el:tabBtn,text:'Abra a aba 💎 Gemas.',n:2};
      }
      const t=town('shop','Loja');return Object.assign(t,{n:1});
    }
    const apply=q('#rm-gem-picker .rm-gem-picker-apply:not([disabled])');
    if(apply)return {el:apply,text:'Toque em Aplicar para encaixar a gema.',n:7};
    const pick=q('#rm-gem-picker .rm-gem-picker-card');
    if(pick)return {el:pick,text:'Escolha a gema que você comprou.',n:6};
    if(overlayOpen()){const b=byText('#equipArtOverlay button','Aplicar gema');if(b)return {el:b,text:'Toque em 💎 Aplicar gema.',n:5};
      return {el:q('#equipArtOverlay .rm-legend-close,#equipArtOverlay [onclick*="closeEquipArtDetail"]'),text:'Este item não tem espaço para gema. Feche e escolha outro.',n:5}}
    if(sheetOn('bag')){ensureItem();return {el:bagTile(gemSlotFree),text:'Escolha um equipamento com espaço para gema.',n:4}}
    return Object.assign(goTab('bag','a Mochila','Agora abra a Mochila.'),{n:4});
  },
  dungeon(step){
    if(step===0)return Object.assign(town('dungeon','Dungeons'),{n:1});
    if(step===1){
      if(sheetOn('dungeon')){
        const c=q('#frsPartyBox [onclick="FRMParty.create()"]');
        if(c)return {el:c,text:'Toque em 👥 Criar grupo.',sub:'A Dungeon de chefe é jogada em grupo, com até 4 pessoas. Depois chame jogadores pelo chat ou convide amigos.',n:2};
        if(q('#frsPartyBox .frp-mem')){act('party');return {el:q('#frsPartyBox .frp-mem'),text:'Você já está em um grupo!',n:2}}
        return {el:q('#frsPartyBox'),text:'Entre na sua conta online para jogar em grupo.',n:2};
      }
      return Object.assign(town('dungeon','Dungeons'),{n:2});
    }
    if(sheetOn('dungeon')){const b=q('#frsPartyBox [onclick^="startCoopDungeon"]')||q('#tab .frs-dgc:not(.lock) .frs-btn.red')||q('#tab [onclick^="startCoopDungeon"]');return {el:b,text:q('#frsPartyBox [onclick^="startCoopDungeon"]')?'Toque em ⚔️ Iniciar para entrar na Dungeon.':'Escolha um chefe e toque em ⚔️ Iniciar / Entrar.',sub:'Vença a Dungeon para concluir o tutorial.',n:4}}
    return Object.assign(town('dungeon','Dungeons'),{n:4});
  },
  pets(step){
    if(step===0){
      if(sheetOn('dungeon')){const b=q('#tab [onclick="startPetDungeon()"]');return {el:b,text:'Toque em 🐾 Entrar no Santuário das Feras.',sub:'É a Dungeon dos Pets.',n:2}}
      return Object.assign(town('dungeon','Dungeons'),{n:1});
    }
    if(step===1){
      if(typeof D!=='undefined'&&D&&D.active)return {el:null,text:'Derrote o Guardião Primordial!',sub:'A vitória dá uma Essência de Invocação.',n:3};
      if(sheetOn('dungeon')){const b=q('#tab [onclick="startPetDungeon()"]');return {el:b,text:'Entre de novo e derrote o Guardião Primordial.',sub:'A vitória dá uma Essência de Invocação.',n:3}}
      return {el:null,text:'Derrote o Guardião Primordial.',sub:'A vitória dá uma Essência de Invocação.',n:3};
    }
    if(sheetOn('summons')){
      if(Number(P.petCoins||0)<1)gift('petCoin',()=>{P.petCoins=Number(P.petCoins||0)+1;setTimeout(()=>{try{renderSummons()}catch(e){}},0)},'1 Essência de Invocação.');
      return {el:q('#tab [onclick="summonPet(1)"]'),text:'Toque para invocar seu primeiro pet.',sub:'Cada invocação usa 1 Essência.',n:5};
    }
    return Object.assign(town('summons','Sorteios'),{n:4});
  },
  goddess(step){
    const f=gdFrame();
    if(step<=1){
      if(f){
        const cont=inFrame(f,'[data-acao="fechar"]');if(cont)return {el:cont,frame:f,text:'Toque em Continuar.',n:3};
        const b=inFrame(f,'[data-acao="inv1"]');
        if(b&&b.disabled){const g=gdState();if(!(g.invites>0))gift('invite',()=>{g.invites=Number(g.invites||0)+1;try{f.contentWindow.rmRefreshGoddess?.()}catch(e){}},'1 Convite de Deusa.')}
        return {el:b,frame:f,text:'Toque em Invocar ×1.',sub:'Sua primeira Deusa te espera!',n:3};
      }
      if(sheetOn('summons'))return {el:q('#tab [onclick*="showTab(\'goddesses\')"]'),text:'Toque em Santuário das Deusas.',n:2};
      return Object.assign(town('summons','Sorteios'),{n:1});
    }
    if(step===2){
      const slot=q('#gdManageModal [onclick^="gdEquipAt("]');if(slot)return {el:slot,text:'Escolha um espaço para a Deusa.',n:6};
      const eq=q('[onclick^="gdEquip("]');if(eq)return {el:eq,text:'Toque em Equipar.',n:5};
      const card=q('#gdCollectionOverlay [onclick^="gdInspect("]');if(card)return {el:card,text:'Escolha a Deusa que você invocou.',n:4};
      if(f){const cont=inFrame(f,'[data-acao="fechar"]');if(cont)return {el:cont,frame:f,text:'Toque em Continuar.',n:4};
        return {el:inFrame(f,'.btn-ic[data-acao="gerenciar"]')||inFrame(f,'[data-acao="gerenciar"]'),frame:f,text:'Toque no ícone de cartas para gerenciar suas Deusas.',n:4}}
      if(sheetOn('summons'))return {el:q('#tab [onclick*="showTab(\'goddesses\')"]'),text:'Abra o Santuário das Deusas.',n:4};
      return Object.assign(town('summons','Sorteios'),{n:4});
    }
    if(vis(document.getElementById('divineFull')))return {el:null,text:'Derrote os inimigos do 1º andar.',sub:'Suas Deusas equipadas lutam com você.',n:8};
    const insp=q('#gdInspect');if(insp){const x=q('#gdInspect [onclick*="remove()"]')||q('#gdInspect button');return {el:x,text:'Deusa equipada! Feche esta janela.',n:7}}
    if(vis(document.getElementById('gdCollectionOverlay'))){const x=q('#gdCollectionOverlay [onclick="gdCloseCollection()"]');return {el:x,text:'Deusa equipada! Feche a coleção.',n:7}}
    if(f)return {el:inFrame(f,'[data-acao="voltar"]'),frame:f,text:'Volte e vá para a Torre Divina.',n:7};
    if(sheetOn('divineTower'))return {el:q('#tab [onclick="divineStart()"]'),text:'Toque para entrar na Torre Divina.',n:8};
    if(sheetOn('dungeon'))return {el:q('#tab [onclick*="divineTower"]'),text:'Toque em Acessar Torre.',n:7};
    return Object.assign(town('dungeon','Dungeons'),{n:7});
  }
};
const TOTAL={enchant:4,gems:7,dungeon:4,pets:5,goddess:8};

function active(){
  if(typeof P==='undefined'||!P||!P.level)return null;
  const st=P.journeyTutorial;if(!st||st.skipped)return null;
  const intro=document.getElementById('rmJourney');if(intro&&!intro.hidden)return null;
  if(document.getElementById('frwModal')||document.getElementById('frpModal'))return null;
  if((typeof coopDungeonViewing!=='undefined'&&coopDungeonViewing)||(typeof raidArenaSessionId!=='undefined'&&raidArenaSessionId))return null;
  if(document.querySelector('.dgl.on,#readyOverlay:not(.hidden)'))return null;
  const m=MILESTONES.find(x=>P.level>=x.lv&&st[x.key]&&st[x.key].seen&&!st[x.key].done);
  return m?{m,step:Number(st[m.key].step||0)}:null;
}
let root,hole,hand,tip,lastEl=null;
function build(){
  if(root)return;const s=document.createElement('style');s.id='frsGuideCSS';s.textContent=css;document.head.appendChild(s);
  root=document.createElement('div');root.id='frsGuide';root.innerHTML='<div class="hole"></div><div class="hand">👆</div><div class="tip"><img class="bot" src="/bot/bot-mensageiro.webp" alt="" onerror="this.remove()"><div class="k"><span></span><span></span></div><div class="t"></div><div class="s"></div><div class="dots"></div><button type="button" class="skip">Pular tutorial</button></div>';
  document.body.appendChild(root);hole=root.querySelector('.hole');root.querySelector('.skip').onclick=()=>{const b=document.querySelector('#rmJourneyObjective .rmJourneySkip');if(b)b.click();else toast('Abra o livro do tutorial para pular.')};hand=root.querySelector('.hand');tip=root.querySelector('.tip');
}
function hide(){if(root)root.classList.remove('on');lastEl=null}
function frame(){
  try{
    const a=active();if(!a){hide();return}
    build();
    const g=FLOWS[a.m.key](a.step)||{};const el=vis(g.el)?g.el:null;
    root.classList.add('on');root.classList.toggle('nohole',!el);
    tip.querySelector('.k span').textContent='📖 TUTORIAL • '+a.m.title.toUpperCase();
    tip.querySelector('.k span+span').textContent='PASSO '+(g.n||1)+'/'+TOTAL[a.m.key];
    tip.querySelector('.t').textContent=g.text||'';
    const s=tip.querySelector('.s');s.textContent=g.sub||'';s.style.display=g.sub?'':'none';
    tip.querySelector('.dots').innerHTML=Array.from({length:TOTAL[a.m.key]},(_,i)=>'<i class="'+(i<(g.n||1)?'on':'')+'"></i>').join('');
    const vh=innerHeight;
    if(!el){tip.style.top='calc(env(safe-area-inset-top,0px) + 76px)';return}
    const tl=[...document.body.children].find(c=>c.contains(g.frame||el));if(tl&&tl!==root&&(root.compareDocumentPosition(tl)&Node.DOCUMENT_POSITION_FOLLOWING))document.body.appendChild(root);
    if(el!==lastEl){lastEl=el;const rr=el.getBoundingClientRect();if(rr.top<60||rr.bottom>vh-40)el.scrollIntoView({block:'center',behavior:'smooth'})}
    const r0=el.getBoundingClientRect(),fo=g.frame?g.frame.getBoundingClientRect():{left:0,top:0},r={left:r0.left+fo.left,top:r0.top+fo.top,right:r0.right+fo.left,bottom:r0.bottom+fo.top,width:r0.width,height:r0.height},pad=6;
    Object.assign(hole.style,{left:(r.left-pad)+'px',top:(r.top-pad)+'px',width:(r.width+pad*2)+'px',height:(r.height+pad*2)+'px'});
    const below=r.bottom+150<vh;
    hand.textContent=below?'👆':'👇';hand.classList.toggle('up',!below);
    hand.style.left=(r.left+r.width/2)+'px';hand.style.top=(below?r.bottom+4:r.top-46)+'px';
    const th=tip.offsetHeight||90;
    let top=below?r.bottom+48:r.top-54-th;top=Math.max(8,Math.min(vh-th-8,top));
    tip.style.top=top+'px';
  }catch(e){console.warn('tutorialGuide:',e)}
}
function hook(name,fn){const o=window[name];if(typeof o!=='function'||o._frsTut)return;const w=function(){return fn(o,this,arguments)};w._frsTut=1;window[name]=w}
const act=a=>{try{window.rmJourneyAction&&rmJourneyAction(a)}catch(e){}};
function installHooks(){
  hook('petDungeonReward',(o,t,a)=>{const r=o.apply(t,a);act('egg');return r});
  hook('gdSummon',(o,t,a)=>{const g=gdState(),n=g.cards.length,r=o.apply(t,a);if(gdState().cards.length>n)act('goddessSummon');return r});
  hook('gdEquipAt',(o,t,a)=>{const r=o.apply(t,a);if(gdEquipSlots(gdState()).includes(a[0]))act('goddessEquip');return r});
  hook('divineResolve',(o,t,a)=>{const f=Number(P&&P.divineFloor||1),r=o.apply(t,a);if(Number(P&&P.divineFloor||1)>f)act('divineFloor');return r});
  hook('claimCoopDungeonReward',(o,t,a)=>Promise.resolve(o.apply(t,a)).then(r=>{try{window.rmJourneyDungeonWin&&rmJourneyDungeonWin()}catch(e){}return r}));
}
installHooks();
setInterval(frame,150);
addEventListener('scroll',frame,true);addEventListener('resize',frame);
window.FRMGuide={frame,flows:FLOWS};
/* Mensageiro do Reino também apresenta a Jornada (janela que abre cada tutorial) */
function botIntro(){const ic=document.querySelector('#rmJourney:not([hidden]) .rmJourneyIcon:not(.frsBot)');if(!ic)return;build();const e=ic.textContent.trim();ic.classList.add('frsBot');ic.innerHTML='<img src="/bot/bot-mensageiro.webp" alt="Mensageiro do Reino"><span>'+e+'</span>'}
new MutationObserver(botIntro).observe(document.body,{childList:true,subtree:true});
})();
