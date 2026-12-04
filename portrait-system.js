/* Retratos de rosto e ombros — camada visual reutilizável.
   Usa avatarHtml existente; não altera atributos nem permissões. */
(function(){
  const style=document.createElement('style');
  style.textContent=`
.rmPortrait{position:relative;display:inline-block;width:var(--portrait-size,52px);height:var(--portrait-size,52px);border-radius:14px;overflow:hidden;background:radial-gradient(circle at 45% 25%,#334d7b,#101729);border:2px solid #586c91;vertical-align:middle;isolation:isolate}
.rmPortraitFace{position:absolute;inset:0;overflow:hidden}
.rmPortraitFace>div{position:absolute!important;left:50%!important;top:8%!important;transform:translateX(-50%) scale(1)!important;transform-origin:50% 0%!important;max-width:none!important}
.rmPortraitFrame{position:absolute;inset:0;z-index:4;pointer-events:none;border:3px solid #d4ad61;border-radius:12px;box-shadow:inset 0 0 10px #ffd96644}
.rmPortrait[data-frame="adm-exclusivo"] .rmPortraitFrame{border-color:#ffd46c;box-shadow:inset 0 0 10px #ff4d4d,0 0 12px #ffb52b;animation:rmAdminPulse 2.5s ease-in-out infinite}
.rmPortrait[data-frame="adm-exclusivo"] .rmPortraitFrame:before{content:"♛";position:absolute;top:-3px;left:50%;transform:translateX(-50%);font-size:13px;color:#ffe082;text-shadow:0 1px 3px #000}
@keyframes rmAdminPulse{50%{box-shadow:inset 0 0 12px #ff6b6b,0 0 18px #ffd46c}}
@media(prefers-reduced-motion:reduce){.rmPortraitFrame{animation:none!important}}
`;
  document.head.appendChild(style);
  window.rmPortraitHtml=function(character,options={}){
    const cls=character?.cls||character?.class_name||'Guerreiro';
    const avatar=character?.avatar||(typeof defaultAvatar==='function'?defaultAvatar(cls):null);
    const raw=typeof avatarHtml==='function'?avatarHtml(avatar,cls,false):'';
    const size=Math.max(28,Math.min(160,Number(options.size)||52));
    const frame=String(options.frame||'nivel-30').replace(/[^a-z0-9-]/g,'');
    return '<span class="rmPortrait" data-frame="'+frame+'" style="--portrait-size:'+size+'px" role="img" aria-label="Retrato do personagem"><span class="rmPortraitFace">'+raw+'</span><span class="rmPortraitFrame"></span></span>';
  };
  // The source avatar is a full-body composition. Crop its actual rendered
  // dimensions around the upper body instead of scaling the whole sprite.
  style.textContent+=`
.rmPortraitFace>div{left:50%!important;top:0!important;transform:translateX(-50%)!important;transform-origin:top center!important;width:100%!important;height:100%!important}
.rmPortraitFace img,.rmPortraitFace svg{max-width:none!important}
.bars{display:block!important;padding-left:56px!important;box-sizing:border-box!important;width:min(310px,calc(100% - 24px))!important;max-width:100%!important}
.bars #rmCurrentPortrait{position:absolute!important;left:0!important;top:50%!important;right:auto!important;transform:translateY(-50%);margin:0!important}
.bars #rmCurrentPortrait .rmPortrait{--portrait-size:48px!important}
.bars .bar{height:10px!important;margin:3px 0!important}
@media(max-width:600px){.bars{width:min(250px,calc(100% - 16px))!important;padding-left:44px!important}.bars #rmCurrentPortrait .rmPortrait{--portrait-size:38px!important}.bars .bar{height:8px!important}}
`;
  // Restore the original bottom combat HUD placement. Keep the portrait on
  // the left and the three existing bars stacked on the right.
  style.textContent+=`
.battle .bars{position:absolute!important;top:auto!important;bottom:18px!important;left:3%!important;right:auto!important;transform:none!important;width:min(350px,76%)!important;max-width:calc(100% - 100px)!important;min-height:106px!important;padding:9px 11px 9px 83px!important;box-sizing:border-box!important;z-index:15!important}
.battle .bars #rmCurrentPortrait{position:absolute!important;left:10px!important;top:50%!important;right:auto!important;transform:translateY(-50%)!important;display:block!important}
.battle .bars #rmCurrentPortrait .rmPortrait{--portrait-size:62px!important}
.battle .bars .bar{height:9px!important;margin:2px 0 4px!important;width:100%!important}
.battle .bars>div:not(.bar){font-size:11px!important;line-height:14px!important}
@media(max-width:600px){.battle .bars{bottom:14px!important;left:3%!important;width:76%!important;max-width:calc(100% - 85px)!important;min-height:94px!important;padding:7px 8px 7px 67px!important}.battle .bars #rmCurrentPortrait{left:7px!important}.battle .bars #rmCurrentPortrait .rmPortrait{--portrait-size:52px!important}}
`;
  // The main arena uses #arena, not always .battle. Anchor HUD to its bottom.
  style.textContent+=`
  #arena{position:relative!important}
  #arena .bars:has(#rmCurrentPortrait){position:absolute!important;top:auto!important;bottom:12px!important;left:3%!important;right:auto!important;transform:none!important;width:min(350px,78%)!important;max-width:calc(100% - 22px)!important;padding:8px 10px 8px 78px!important;min-height:100px!important;z-index:30!important}
  #arena .bars:has(#rmCurrentPortrait) #rmCurrentPortrait{left:9px!important;top:50%!important;pointer-events:auto!important;cursor:pointer!important}
  @media(max-width:600px){#arena .bars:has(#rmCurrentPortrait){bottom:10px!important;width:94%!important;padding-left:67px!important;min-height:94px!important}}
  `;
  // Keep the combat HUD positioned against the battle stage, not in normal flow.
  // This selector outranks the generic portrait-column rule in every battle mode.
  style.textContent+=`
  .battle{position:relative!important}
  .battle .bars:has(#rmCurrentPortrait){position:absolute!important;top:auto!important;bottom:18px!important;left:3%!important;right:auto!important;transform:none!important;width:min(350px,78%)!important;max-width:calc(100% - 24px)!important;padding:8px 10px 8px 78px!important;min-height:100px!important;z-index:30!important}
  .battle .bars:has(#rmCurrentPortrait) #rmCurrentPortrait{left:9px!important;top:50%!important;pointer-events:auto!important;cursor:pointer!important}
  @media(max-width:900px){.battle .bars:has(#rmCurrentPortrait){bottom:12px!important;width:94%!important;max-width:calc(100% - 20px)!important;padding-left:67px!important;min-height:94px!important}}
  `;
  // Head-and-shoulders crop for class sprites rendered as CSS backgrounds.
  // Their source art is full-body; zoom the background rather than the frame.
  style.textContent+=`
.rmPortraitFace>.assassinArt,.rmPortraitFace>.warriorArt,.rmPortraitFace>.mageArt,.rmPortraitFace>.archerArt{position:absolute!important;left:0!important;top:0!important;bottom:auto!important;transform:none!important;width:100%!important;height:100%!important;margin:0!important;background-size:auto 285%!important;background-position:center 4%!important;background-repeat:no-repeat!important;max-width:none!important;max-height:none!important}
.rmPortraitFace>div:not(.assassinArt):not(.warriorArt):not(.mageArt):not(.archerArt){transform:translateX(-50%) scale(2.1)!important;transform-origin:center top!important}
`;
  // Battle layouts can omit the .battle wrapper; reserve the portrait column
  // on the actual bar container in every mode.
  style.textContent+=`
  .bars:has(#rmCurrentPortrait){box-sizing:border-box!important;padding-left:76px!important;min-height:100px!important}
  .bars:has(#rmCurrentPortrait) #rmCurrentPortrait{display:block!important;position:absolute!important;left:9px!important;right:auto!important;top:50%!important;transform:translateY(-50%)!important;visibility:visible!important;opacity:1!important;z-index:20!important}
  .bars:has(#rmCurrentPortrait) #rmCurrentPortrait .rmPortrait{--portrait-size:58px!important;display:inline-block!important}
  @media(max-width:600px){.bars:has(#rmCurrentPortrait){padding-left:67px!important;min-height:94px!important}.bars:has(#rmCurrentPortrait) #rmCurrentPortrait .rmPortrait{--portrait-size:52px!important}}
  `;
  window.rmAdminPortraitFrame=function(character,enabled,authorized){
    return window.rmPortraitHtml(character,{frame:enabled&&authorized?'adm-exclusivo':'nivel-30'});
  };

  // Integração visual progressiva: cartas de seleção e retrato do herói atual.
  // Retratos de terceiros exigem dados públicos de aparência, ainda não fornecidos pelas RPCs.
  style.textContent+=`
.rmHeroCardInfo .rmPortrait{display:block;margin:0 auto 7px}
.rmHeroChoice .rmPortraitFace>div{top:8%!important}
.rmOwnPortrait{display:inline-flex;align-items:center;gap:8px;margin:5px 8px 5px 0}
`;
  function currentCharacter(){
    try{return typeof P!=='undefined'&&P?P:null}catch(e){return null}
  }
  function refreshPortraits(){
    if(typeof window.rmPortraitHtml!=='function')return;
    document.querySelectorAll('.rmHeroChoice').forEach((card)=>{
      if(card.querySelector('.rmPortrait')||!card.classList.contains('rmHeroOccupied'))return;
      const match=(card.getAttribute('aria-label')||'').match(/(\\d+)/);
      const slot=match?Number(match[1]):Number((card.querySelector('.rmHeroCardNumber')?.textContent||'').match(/\\d+/)?.[0]);
      let character=null;
      try{character=typeof characterSlotRows!=='undefined'?characterSlotRows?.[slot]?.player:null}catch(e){}
      if(!character)return;
      const info=card.querySelector('.rmHeroCardInfo');
      if(info)info.insertAdjacentHTML('afterbegin',window.rmPortraitHtml(character,{size:58}));
    });
    const player=currentCharacter();
    const top=document.querySelector('#arena .bars, .arena .bars, .battle .bars, .bars');
    if(player&&top){
      let mount=top.querySelector('#rmCurrentPortrait');
      if(!mount){mount=document.createElement('span');mount.id='rmCurrentPortrait';mount.className='rmOwnPortrait';top.insertBefore(mount,top.firstChild)}
      const key=JSON.stringify([player.cls,player.avatar,player.classBranch,player.portraitFrame,player.adminPortraitEnabled,typeof isAdmin!=='undefined'&&isAdmin]);
      if(mount.dataset.portraitKey!==key){
        mount.innerHTML=window.rmPortraitHtml(player,{size:58,frame:player.adminPortraitEnabled&&typeof isAdmin!=='undefined'&&isAdmin?'adm-exclusivo':player.portraitFrame||'iniciante'});
        mount.dataset.portraitKey=key;
      }
    }
  }

  style.textContent+=`
.bars{position:relative}
.bars #rmCurrentPortrait{position:absolute;top:8px;right:9px;z-index:9;margin:0;pointer-events:auto;cursor:pointer}
.bars #rmCurrentPortrait .rmPortrait{box-shadow:0 2px 12px #0009}
.rmPortraitCollection{display:grid;grid-template-columns:repeat(auto-fill,minmax(125px,1fr));gap:8px}
.rmPortraitCollection button{min-height:90px;text-align:left;white-space:normal}
`;
  window.rmToggleAdminPortrait=async function(){
    const player=currentCharacter();
    if(!player||typeof isAdmin==='undefined'||!isAdmin)return;
    // A autorização ADM é verificada pelo RPC is_admin já usado pelo painel.
    if(typeof sb==='undefined'||!sb)return;
    const {data,error}=await sb.rpc('is_admin');
    if(error||data!==true){if(typeof toast==='function')toast('Permissão ADM não confirmada.');return}
    player.adminPortraitEnabled=!player.adminPortraitEnabled;
    if(typeof saveGame==='function')saveGame(true);
    if(typeof renderAdminPanel==='function')renderAdminPanel();
    scheduleRefresh();
  };
  function portraitSlot(){try{return Number(typeof activeCharacterSlot!=='undefined'?activeCharacterSlot:0)||0}catch(e){return 0}}
  window.rmEquipPortraitFrame=async function(id){
    const player=currentCharacter(),frame=(window.RM_PORTRAIT_FRAMES||[]).find(f=>f.id===id);
    if(!player||!frame||typeof sb==='undefined'||!sb)return false;
    const slot=portraitSlot();
    const {data,error}=await sb.rpc('equip_portrait_frame',{p_slot:slot,p_frame:id});
    if(error||data!==true){console.warn('Equipar moldura:',error||'rejeitada');if(typeof toast==='function')toast('Conquista ainda não validada no servidor.');return false}
    if(currentCharacter()!==player||portraitSlot()!==slot)return false;
    player.portraitFrame=id;
    player.adminPortraitEnabled=false;
    if(typeof saveGame==='function')saveGame(true);
    scheduleRefresh();
    return true;
  };
  let loadedFrameKey='';
  async function loadServerFrame(){
    const player=currentCharacter();
    if(!player||typeof sb==='undefined'||!sb)return;
    const key=String(player.name||player.character_name||'')+':'+portraitSlot();
    if(key===loadedFrameKey)return;
    loadedFrameKey=key;
    const {data,error}=await sb.rpc('get_portrait_frame',{p_slot:portraitSlot()});
    if(error){loadedFrameKey='';return}
    if(data){player.portraitFrame=data;scheduleRefresh()}
  }
  function addAdminControl(){
    if(typeof isAdmin==='undefined'||!isAdmin)return;
    const heading=[...document.querySelectorAll('.sectionTitle')].find(x=>x.textContent.includes('Painel ADM'));
    if(!heading||document.getElementById('rmAdminFrameControl'))return;
    const p=currentCharacter();if(!p)return;
    const box=document.createElement('div');box.id='rmAdminFrameControl';box.className='item';
    const label=document.createElement('b');label.textContent='👑 Moldura exclusiva ADM';
    const button=document.createElement('button');button.className='smallbtn good';button.style.marginLeft='12px';
    button.textContent=p.adminPortraitEnabled?'Desativar moldura':'Ativar moldura';
    button.addEventListener('click',window.rmToggleAdminPortrait);
    box.append(label,button);heading.insertAdjacentElement('afterend',box);
  }
  // Public collection is available to all players, not just administrators.
  // Progress is informational until verified server-side achievement counters exist.
  // The combat HUD is the entry point. No collection is injected into the arena.
  function addCollection(){
    const legacy=document.getElementById('rmPortraitCollection');
    if(legacy)legacy.remove();
    const portrait=document.getElementById('rmCurrentPortrait');
    if(portrait&&!portrait.dataset.menuBound){
      portrait.dataset.menuBound='1';
      portrait.setAttribute('role','button');
      portrait.setAttribute('tabindex','0');
      portrait.setAttribute('aria-label','Abrir molduras e títulos do personagem');
      portrait.style.pointerEvents='auto';
      portrait.style.cursor='pointer';
      portrait.addEventListener('click',openPortraitMenu);
      portrait.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPortraitMenu()}});
    }
  }
  function openPortraitMenu(){
    document.getElementById('rmPortraitMenu')?.remove();
    const player=currentCharacter();if(!player)return;
    const overlay=document.createElement('div');
    overlay.id='rmPortraitMenu';
    overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:#000b;display:flex;align-items:center;justify-content:center;padding:14px';
    const panel=document.createElement('div');
    panel.style.cssText='width:min(480px,100%);max-height:85vh;overflow:auto;background:#121b2c;color:white;border:1px solid #a98b50;border-radius:14px;padding:16px;box-shadow:0 12px 40px #000a';
    const header=document.createElement('div');
    header.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px';
    const heading=document.createElement('strong');heading.textContent='Personalização do personagem';
    const close=document.createElement('button');close.textContent='✕ Fechar';close.className='smallbtn';close.onclick=()=>overlay.remove();
    header.append(heading,close);
    const tabs=document.createElement('div');tabs.style.cssText='display:flex;gap:8px;margin:14px 0';
    const content=document.createElement('div');
    function tab(name,fn){const btn=document.createElement('button');btn.className='smallbtn';btn.textContent=name;btn.onclick=fn;tabs.appendChild(btn)}
    function showFrames(){
      content.replaceChildren();
      const frames=window.RM_PORTRAIT_FRAMES||[];
      const level=Math.max(0,Number(player.level||player.lvl||0));
      const grid=document.createElement('div');grid.className='rmPortraitCollection';
      for(const frame of frames){
        if(frame.type==='admin'&&!(typeof isAdmin!=='undefined'&&isAdmin))continue;
        const btn=document.createElement('button');btn.className='smallbtn';
        const unlocked=frame.type==='level'&&level>=frame.target;
        btn.style.cssText='display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;padding:12px 4px';
        btn.innerHTML=window.rmPortraitHtml(player,{size:64,frame:frame.id});
        const label=document.createElement('span');label.textContent=frame.name+(player.portraitFrame===frame.id?' ✓ Equipada':'')+' · '+(unlocked?'Disponível':'🔒 Ver requisito');btn.append(label);
        btn.onclick=()=>{
          content.replaceChildren();
          const back=document.createElement('button');back.className='smallbtn';back.textContent='← Todas as molduras';back.onclick=showFrames;
          const title=document.createElement('h3');title.textContent=frame.name;
          const requirement=document.createElement('p');requirement.textContent='Conquista: '+frame.source;
          const progress=document.createElement('p');progress.textContent=frame.type==='level'?'Progresso: '+Math.min(level,frame.target)+' / '+frame.target:'Progresso: aguardando validação do servidor';
          content.append(back,title,requirement,progress);
          if(unlocked){const equip=document.createElement('button');equip.className='smallbtn good';equip.textContent='Equipar moldura';equip.onclick=async()=>{equip.disabled=true;try{if(await window.rmEquipPortraitFrame(frame.id)){showFrames()}else{progress.textContent='Não foi possível equipar. Verifique a conquista no servidor.'}}catch(e){progress.textContent='Erro de conexão. Tente novamente.'}finally{equip.disabled=false}};content.appendChild(equip)}
          else {const note=document.createElement('p');note.textContent='Bloqueada até cumprir a conquista e validar no servidor.';content.appendChild(note)}
        };
        grid.appendChild(btn);
      }
      content.appendChild(grid);
    }
    function showTitles(){
      content.replaceChildren();
      if(typeof normalizeTitles==='function')normalizeTitles();
      if(typeof checkTitles==='function')checkTitles();
      const existing=document.getElementById('rmNewLayoutFrame');
      if(existing && existing.dataset.kind==='titles')existing.remove();
      const frame=document.createElement('iframe');
      frame.id='rmNewLayoutFrame';
      frame.dataset.kind='titles';
      frame.title='Coleção de títulos';
      frame.style.cssText='display:block;width:100%;height:60vh;height:60dvh;border:0;border-radius:12px;background:#050b1c';
      frame.addEventListener('load',()=>{
        try{
          const back=frame.contentDocument.querySelector('button[onclick="parent.showTab(\'character\')"]');
          if(back)back.remove();
        }catch(e){console.warn('Layout de títulos:',e)}
      });
      frame.src='/rm-title-layout.html?v=20261203';
      content.appendChild(frame);
    }
    tab('🖼️ Molduras',showFrames);tab('🏅 Títulos',showTitles);
    panel.append(header,tabs,content);overlay.appendChild(panel);
    overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove()});
    document.body.appendChild(overlay);showFrames();
  }
  let scheduled=false;
  function scheduleRefresh(){
    if(scheduled)return;scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;refreshPortraits();addAdminControl();addCollection();loadServerFrame()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{
    new MutationObserver(scheduleRefresh).observe(document.body,{childList:true,subtree:true});
    scheduleRefresh();
  });else{
    new MutationObserver(scheduleRefresh).observe(document.body,{childList:true,subtree:true});
    scheduleRefresh();
  }

  // Compact combat HUD: leave the right half free for chat and skills.
  style.textContent+=`
  #arena .bars:has(#rmCurrentPortrait), .battle .bars:has(#rmCurrentPortrait), .arena .bars:has(#rmCurrentPortrait), .bars:has(#rmCurrentPortrait){
    width:48%!important;max-width:350px!important;min-width:0!important;
    padding-left:78px!important;padding-right:10px!important;box-sizing:border-box!important;
  }
  .bars:has(#rmCurrentPortrait) .bar{width:100%!important;max-width:100%!important;box-sizing:border-box!important}
  .bars:has(#rmCurrentPortrait)>div:not(.bar){font-size:11px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @media(max-width:600px){
    #arena .bars:has(#rmCurrentPortrait), .battle .bars:has(#rmCurrentPortrait), .arena .bars:has(#rmCurrentPortrait), .bars:has(#rmCurrentPortrait){
      width:48%!important;max-width:48%!important;padding-left:64px!important;padding-right:7px!important;min-height:88px!important;
    }
    .bars:has(#rmCurrentPortrait)>div:not(.bar){font-size:10px!important}
  }
  `;

  // Reserve extra room for animated frame ornaments on narrow screens.
  style.textContent+=`
  @media(max-width:600px){
    #arena .bars:has(#rmCurrentPortrait), .battle .bars:has(#rmCurrentPortrait), .arena .bars:has(#rmCurrentPortrait), .bars:has(#rmCurrentPortrait){
      padding-left:82px!important;
    }
  }
  `;
})();

/* Visual effects use the same frame layer without changing portrait cropping. */


/* Shared equipped-title effects, matching the title collection. */
function rmEquippedTitleEffects(img,id){
 const t=titleDefs.find(x=>x.id===id);if(!t||!img)return;
 const color={common:'200,210,225',rare:'95,176,255',epic:'180,92,255',legendary:'255,201,77'}[t.rar]||'255,201,77';
 const w=document.createElement('span');w.style.cssText='position:relative;display:inline-block;width:auto;line-height:0;isolation:isolate;pointer-events:none';
 img.replaceWith(w);
 const g=document.createElement('span');g.style.cssText='position:absolute;inset:8% 14%;border-radius:50%;filter:blur(12px);background:radial-gradient(circle,rgba('+color+',.75),transparent 70%)';
 w.append(g,img);img.style.position='relative';
 const sh=document.createElement('span');sh.style.cssText='position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.85) 50%,transparent 60%);background-size:320% 100%;background-repeat:no-repeat;mask-size:contain;-webkit-mask-size:contain;mask-position:center;-webkit-mask-position:center;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat;mix-blend-mode:overlay;pointer-events:none';
 sh.style.maskImage='url("'+img.src+'")';sh.style.webkitMaskImage=sh.style.maskImage;w.append(sh);
 g.animate([{opacity:.55},{opacity:1},{opacity:.55}],{duration:2800,iterations:Infinity});
 sh.animate([{backgroundPosition:'100% 0'},{backgroundPosition:'0% 0',offset:.6},{backgroundPosition:'0% 0'}],{duration:3600,iterations:Infinity});
 if(['epic','legendary'].includes(t.rar))[[14,10],[84,18],[46,0]].forEach(([x,y],i)=>{const p=document.createElement('i');p.style.cssText='position:absolute;width:9px;height:9px;left:'+x+'%;top:'+y+'%;background:white;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);filter:drop-shadow(0 0 4px #fff6c8)';w.append(p);p.animate([{opacity:0,transform:'scale(.3) rotate(45deg)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.3) rotate(45deg)'}],{duration:2200,delay:-800*i,iterations:Infinity})});
}

/* Equipped title artwork in combat; independent of collection lifetime. */
(function(){
 const keys={first_boss:'primeiro',mob100:'cacador',mob500:'veterano',boss10:'cacbosses',pvp1500:'bravo',dungeon_veteran:'explorador',world_hunter:'colossos',mob1000:'exterminador',boss50:'destruidor',pvp1750:'guerreiro',dungeon_master:'abismo',world_slayer:'carrasco',mob5000:'flagelo',boss100:'lendabosses',pvp2000:'divindade',pvp2250:'supremo',pvp2500:'eterna',dungeon_legend:'senhor',world_legend:'mundial',eternal_conqueror:'eterno'};
 let artwork=null;
 const original=window.updateHeroTitle;
 /* Título grudado na cabeça do herói: acha o topo visível da arte (pixels não transparentes) e acompanha o movimento a cada quadro */
 const headCache={},HEAD_X={archer:.63,mage:.54,assassin:.5,warrior:.5};
 function headOf(url,kind){
   if(headCache[url]!==undefined)return headCache[url];headCache[url]=null;
   const img=new Image();img.onload=()=>{try{const W=80,H=Math.max(1,Math.round(img.naturalHeight*W/img.naturalWidth)),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,W,H);const d=x.getImageData(0,0,W,H).data;const op=(i,y)=>d[(y*W+i)*4+3]>60;
   /* rosto de cada classe (posição medida nas artes): o arco/cajado ficam à esquerda, por isso não usamos o centro da imagem */
   const fx=HEAD_X[kind]??.5,med=Math.round(fx*W),band=Math.max(3,Math.round(W*.08)),b0=Math.max(0,med-band),b1=Math.min(W-1,med+band);
   let top=-1;for(let y=0;y<H&&top<0;y++){let n=0;for(let i=b0;i<=b1;i++)if(op(i,y))n++;if(n>=2)top=y}
   if(top<0)top=0;const n=0,sx=0;
   headCache[url]={t:top/H,x:fx,iw:img.naturalWidth,ih:img.naturalHeight}}catch(e){headCache[url]={t:0,x:.5,iw:img.naturalWidth||1,ih:img.naturalHeight||1}}};img.src=url;return null;
 }
 function headPoint(runner){
   let art=null,best=0;runner.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.width*r.height>best&&/url\(/.test(getComputedStyle(e).backgroundImage)){best=r.width*r.height;art=e}});
   const box=(art||runner.querySelector('img')||runner).getBoundingClientRect();
   if(!art)return {x:box.left+box.width/2,y:box.top};
   const cs=getComputedStyle(art),m=/url\(["']?([^"')]+)["']?\)/.exec(cs.backgroundImage),hd=m&&headOf(m[1],(/archer|mage|assassin|warrior/.exec(art.className||'')||[])[0]);
   if(!hd)return {x:box.left+box.width/2,y:box.top+box.height*.18};
   let dw=box.width,dh=box.height;
   if(cs.backgroundSize==='contain'){const k=Math.min(box.width/hd.iw,box.height/hd.ih);dw=hd.iw*k;dh=hd.ih*k}
   else if(cs.backgroundSize==='cover'){const k=Math.max(box.width/hd.iw,box.height/hd.ih);dw=hd.iw*k;dh=hd.ih*k}
   else{const t=cs.backgroundSize.split(' '),val=(v,ref)=>v==null||v==='auto'?null:/%$/.test(v)?parseFloat(v)/100*ref:parseFloat(v);let W=val(t[0],box.width),H=val(t[1]??'auto',box.height);if(W==null&&H==null){W=hd.iw;H=hd.ih}else if(W==null)W=hd.iw*H/hd.ih;else if(H==null)H=hd.ih*W/hd.iw;dw=W;dh=H}
   const pos=(cs.backgroundPosition||'50% 50%').split(' ').map(v=>/%$/.test(v)?parseFloat(v)/100:.5);
   const left=box.left+(box.width-dw)*pos[0],top=box.top+(box.height-dh)*(pos[1]??.5);
   const flip=/matrix\(-/.test(getComputedStyle(runner).transform)||/matrix\(-/.test(cs.transform);
   return {x:left+(flip?1-hd.x:hd.x)*dw,y:top+hd.t*dh};
 }
 function alignTitle(el){
   const runner=document.getElementById('runner');
   const host=el.offsetParent;
   if(!runner||!host||!runner.getClientRects().length)return;
   const h=host.getBoundingClientRect();if(!h.width)return;
   const scale=h.width/(host.offsetWidth||h.width)||1;
   const p=headPoint(runner);
   const x=(p.x-h.left)/scale-host.clientLeft+host.scrollLeft;
   const y=(p.y-h.top)/scale-host.clientTop+host.scrollTop;
   /* Centralizado e colado na cabeça; só é empurrado se fosse sair da área de combate */
   const eh=el.offsetHeight||44,ew=el.offsetWidth||130,hw=host.clientWidth||h.width;
   const cy=Math.max(eh+4,y+10),cx=Math.min(Math.max(x,ew/2+4),hw-ew/2-4);
   const L=cx.toFixed(1)+'px',T=cy.toFixed(1)+'px';
   if(el.style.left!==L)el.style.setProperty('left',L,'important');
   if(el.style.top!==T)el.style.setProperty('top',T,'important');
   if(el.style.bottom!=='auto'){el.style.setProperty('bottom','auto','important');el.style.setProperty('right','auto','important');el.style.setProperty('transform','translate(-50%,-100%)','important')}
 }
 (function follow(){requestAnimationFrame(follow);const el=document.getElementById('heroTitle');if(!el||el.classList.contains('hidden')||document.hidden)return;try{alignTitle(el)}catch(e){}})();
 window.addEventListener('resize',()=>{const el=document.getElementById('heroTitle');if(el)alignTitle(el)});

 function paint(){
   const el=document.getElementById('heroTitle');
   if(!el||typeof P==='undefined'||!P)return;
   const id=P.equippedTitle;
   const t=typeof titleDefs!=='undefined'?titleDefs.find(x=>x.id===id):null;
   if(!t){el.classList.add('hidden');if(el.childNodes.length)el.replaceChildren();return;}
   el.classList.remove('hidden');
   alignTitle(el);
   const src=artwork?.[keys[id]];
   if(!src)return;
   const url='data:image/webp;base64,'+src;
   if(el.dataset.rmArt===id&&el.querySelector('img'))return;
   const img=document.createElement('img');img.src=url;img.alt=t.name;
   img.style.cssText='display:block;width:clamp(86px,14vw,135px);height:44px;object-fit:contain;filter:drop-shadow(0 2px 4px #000);pointer-events:none';
   el.dataset.rmArt=id;el.replaceChildren(img);rmEquippedTitleEffects(img,id);img.onload=()=>alignTitle(el);requestAnimationFrame(()=>alignTitle(el));
 }
 if(typeof original==='function')window.updateHeroTitle=function(){original.apply(this,arguments);paint()};
 fetch('/rm-title-layout.html?v=20261203').then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(html=>{const m=html.match(/var IMG_B64\s*=\s*(\{[^;]+\});/);if(m)artwork=JSON.parse(m[1]);paint()}).catch(e=>console.warn('Title artwork:',e));
 const css=document.createElement('style');css.textContent='#heroTitle{transition:none!important}#heroTitle:not(.hidden):has(img){display:flex!important;justify-content:center;align-items:center;overflow:visible!important;pointer-events:none!important;z-index:12!important}';document.head.append(css);
 let pending=false;new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;paint()})}).observe(document.body,{childList:true,subtree:true});
})();


/* Original supplied status layout, isolated from legacy CSS. */
(function(){
 const old=window.renderCharacter;
 let template=null, loading=null;
 const fmt=n=>Number(n||0).toLocaleString('pt-BR');
 function load(){return loading||(loading=fetch('/rm-status-layout.html?v=20261203').then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(t=>template=new DOMParser().parseFromString(t,'text/html')).catch(e=>{loading=null;throw e}))}
 /* Arte do herói como endereço de imagem: evolução 40 › subclasse › classe base com o cabelo escolhido.
    As artes do jogo usam classes CSS da página, que não chegam dentro do shadow DOM; por isso usamos <img>. */
 function heroArtSrc(p){
  try{
   const b=activeSubclass(p);
   const html=b?subclassArtHtml(b,'aparência',true,p.level>=40&&p.classEvo40===b?40:20):avatarHtml(p.avatar||defaultAvatar(p.cls),p.cls,true);
   const m=String(html).match(/src="([^"]+)"/)||String(html).match(/background-image:\s*url\((?:'|&quot;|")?([^'")&]+)/);
   return m?m[1]:'';
  }catch(e){console.warn('Hero art:',e);return ''}
 }
 function mount(host){
 if(!host.isConnected||!P)return;
 const d=host.shadowRoot||host.attachShadow({mode:'open'});d.replaceChildren();
 const style=template.querySelector('style').cloneNode(true);d.append(style);
 const font=template.querySelector('link[rel=stylesheet]').cloneNode(true);d.append(font);
 const root=template.body.firstElementChild.cloneNode(true);d.append(root);
 const q=x=>root.querySelector(x), all=x=>Array.from(root.querySelectorAll(x));
 const sec=x=>q('section[aria-label="'+x+'"]');
 const click=(e,fn)=>{if(e)e.onclick=ev=>{ev.preventDefault();fn()}};
 const hero=sec('Herói'), spans=hero.querySelectorAll('span');
 spans[0].textContent=P.name;spans[2].textContent=activeSubclass(P)||P.cls;spans[3].textContent='Nv. '+P.level;
 const power=spans[5];if(power){for(const n of Array.from(power.childNodes))if(n.nodeType===3)n.remove();power.append(document.createTextNode(fmt(characterPower())));}
 const title=hero.querySelector('a'), art=document.querySelector('#heroTitle img');if(art){title.querySelector('img').src=art.src;title.setAttribute('aria-label',art.alt);rmEquippedTitleEffects(title.querySelector('img'),P.equippedTitle)}else{title.querySelector('img').remove();title.textContent=P.equippedTitle?(titleDefs.find(t=>t.id===P.equippedTitle)?.name||'Título equipado'):'Sem título equipado'}click(title,()=>showTab('titles'));
 const nav=q('nav');click(nav.querySelectorAll('a')[0],()=>setCharacterSubTab('skills'));click(nav.querySelectorAll('a')[1],()=>showTab('titles'));
 const header=q('header');
 /* Ícone de diamante = Cristais do jogo (💎); pedra azul = Pedras de Encantamento (🔷). */
 const wallet=[[header.querySelector('[aria-label="Ouro"]'),'Ouro',()=>Math.floor(P.gold||0)],[header.querySelector('[aria-label="Diamantes"]'),'Cristais',()=>P.crystals],[header.querySelector('[aria-label="Cristais"]'),'Pedras de Encantamento',()=>P.stones]];
 const paintWallet=()=>wallet.forEach(([box,label,get])=>{if(!box)return;box.setAttribute('aria-label',label);box.title=label;const e=box.querySelector('span');if(e){const v=fmt(get());if(e.textContent!==v)e.textContent=v}});
 paintWallet();const walletTimer=setInterval(()=>{if(!host.isConnected||!P)return clearInterval(walletTimer);paintWallet()},1000);
 click(header.querySelector('a'),()=>logoutOnline());const sound=header.querySelector('[data-act=som]');click(sound,()=>{const b=document.querySelector('#musicToggle,#muteBtn,[onclick*="toggleMute"]');if(b)b.click();else toast('Use o controle de som do jogo.')});
 const gear=sec('Equipamento');const avatar=gear.querySelector('img[alt="Nanzin"]');if(avatar){const src=heroArtSrc(P);if(src){avatar.src=src;avatar.alt=P.name;avatar.onerror=()=>{avatar.onerror=null;avatar.style.visibility='hidden'}}else{const a=document.createElement('div');a.style.cssText=avatar.style.cssText;a.innerHTML=profileAvatarHtml(P);a.querySelectorAll('img,svg').forEach(e=>{e.style.width='100%';e.style.height='auto';e.style.maxWidth='190px'});avatar.replaceWith(a)}}
 gear.querySelectorAll('.slot').forEach((b,i)=>{const slot=['Arma','Armadura','Elmo','Botas','Anel'][i],x=P.equip?.[slot];const label=b.children[b.children.length-2].cloneNode(true),name=b.lastElementChild.cloneNode(true);b.replaceChildren();const icon=document.createElement('div');icon.style.cssText='width:58px;height:58px;display:grid;place-items:center;font-size:30px';if(x&&equipArtPath(x)){const img=document.createElement('img');img.src=equipArtPath(x);icon.append(img)}else icon.textContent=gearVisualIcon(slot,x);const palette={Branco:'#d1d5db',common:'#d1d5db',Verde:'#4ade80',uncommon:'#4ade80',Azul:'#60a5fa',rare:'#60a5fa',Roxo:'#a855f7',epic:'#a855f7',Amarelo:'#facc15',legendary:'#facc15',Laranja:'#fb923c',orange:'#fb923c',Abissal:'#ef4444',abyssal:'#ef4444'};const rr=x?rar.find(z=>z[0]===x.rar||z[1]===x.rar):null;const c=x?(palette[x.rar]||(rr&&palette[rr[0]])||'#d1d5db'):'#334a73';b.style.border='1.5px '+(x?'solid ':'dashed ')+c;b.style.background='radial-gradient(circle at 50% 35%,'+c+'44,#0a0e22 70%)';b.style.boxShadow=x?'0 0 16px '+c+'55':'none';name.textContent=x?x.name:'Vazio · Equipar';name.style.color=c;if(x){const en=document.createElement('span');en.style.cssText='position:absolute;right:8px;top:6px;color:white;font-weight:900';en.textContent='+'+(x.enchant||0);b.append(en)}b.append(icon,label,name);click(b,()=>x?showEquippedItemDetail(slot):showTab('bag'))});
 const S=calcStats();sec('Atributos').querySelectorAll('.card').forEach((c,i)=>c.lastElementChild.textContent=[fmt(S.hp),fmt(S.atk),fmt(S.def),fmt(S.crit)+'%',fmt(S.dodge)+'%',fmt(S.int)][i]);
 const tip=sec('Dica da classe');const tipText=tip.querySelector('span[style*="Cinzel"]');if(tipText)tipText.textContent='Status principais de '+P.cls;const tipBody=tipText?.nextElementSibling;if(tipBody)tipBody.innerHTML=classStatGuide();
 const map={atk:'atk',def:'def',agi:'agi',int:'int',hp:'hpMax',mp:'mpMax'};q('[data-k=ptsn]').textContent=fmt(P.statPts);all('[data-val]').forEach(e=>e.textContent=fmt(P[map[e.dataset.val]]));all('[data-add]').forEach(b=>{b.disabled=P.statPts<Number(b.dataset.n);click(b,()=>addStat(map[b.dataset.add],Number(b.dataset.n)))});
 all('[data-copy]').forEach((b,i)=>{const id=i?onlineUser?.id:ensureCharacterId(P);b.previousElementSibling.textContent=id||'—';b.disabled=!id;click(b,async()=>{try{await navigator.clipboard.writeText(id);b.textContent='Copiado'}catch(e){toast('Não foi possível copiar o ID.')}})});
 const opts=sec('Opções do personagem');const custom=opts.querySelector('button');custom.disabled=!!P.appearanceEditUsed;if(custom.disabled)custom.lastElementChild.textContent='Utilizado';click(custom,()=>openCharacterRecustomize());click(opts.querySelector('a'),()=>switchCharacterSlot());click(sec('Zona de perigo').querySelector('button'),()=>deleteCharacter());
 }
 window.renderCharacter=function(){if(characterSubTab==='skills')return old.apply(this,arguments);const root=document.getElementById('tab');if(!root)return old.apply(this,arguments);const host=document.createElement('div');root.replaceChildren(host);if(template){try{mount(host)}catch(e){console.error(e);old.apply(this,arguments)}}else{host.textContent='Carregando herói…';load().then(()=>{if(host.isConnected)mount(host)}).catch(e=>{console.error(e);if(host.isConnected)old.apply(this,arguments)})}};
 load().catch(console.warn);
})();
