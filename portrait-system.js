/* Retratos de rosto e ombros — camada visual reutilizável.
   Usa avatarHtml existente; não altera atributos nem permissões. */
(function(){
  const style=document.createElement('style');
  style.textContent=`
.rmPortrait{position:relative;display:inline-block;width:var(--portrait-size,52px);height:var(--portrait-size,52px);border-radius:14px;overflow:hidden;background:radial-gradient(circle at 45% 25%,#334d7b,#101729);border:2px solid #586c91;vertical-align:middle;isolation:isolate}
.rmPortraitFace{position:absolute;inset:0;overflow:hidden}
.rmPortraitFace>div{position:absolute!important;left:50%!important;top:8%!important;transform:translateX(-50%) scale(1.85)!important;transform-origin:50% 20%!important;max-width:none!important}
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
    const frame=String(options.frame||'iniciante').replace(/[^a-z0-9-]/g,'');
    return '<span class="rmPortrait" data-frame="'+frame+'" style="--portrait-size:'+size+'px" role="img" aria-label="Retrato do personagem"><span class="rmPortraitFace">'+raw+'</span><span class="rmPortraitFrame"></span></span>';
  };
  window.rmAdminPortraitFrame=function(character,enabled,authorized){
    return window.rmPortraitHtml(character,{frame:enabled&&authorized?'adm-exclusivo':'iniciante'});
  };
})();
