/*!
 * FantasyRM Online — padrão visual das Dungeons
 * 1) Tela de carregamento antes de entrar: nome da DG, boss, informações,
 *    integrantes da party e contagem 3, 2, 1.
 * 2) Layout padrão das arenas: barra do boss no topo, party e boss lado a lado,
 *    vida do herói e barra de skills sem se sobrepor.
 * Só cuida da aparência; a entrada na DG continua no index.html.
 */
(function (global) {
  'use strict';

  var CSS = [
    /* ---------------- tela de carregamento */
    '.dgl{position:fixed;inset:0;z-index:9700;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:max(18px,env(safe-area-inset-top)) 18px max(22px,env(safe-area-inset-bottom));overflow:hidden;color:#fff;font-family:"Nunito Sans",system-ui,sans-serif;background:#05030c;animation:dgl-in .35s ease-out both}',
    '.dgl.out{animation:dgl-out .45s ease-in both}',
    '.dgl-bg{position:absolute;inset:-4%;background:var(--dgl-bg,none) center/cover no-repeat,radial-gradient(ellipse at 50% 40%,rgba(var(--dgl-c),.35),#05030c 70%);filter:saturate(1.1) brightness(.55);animation:dgl-zoom 9s ease-out both}',
    '.dgl-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,3,12,.75),rgba(5,3,12,.15) 30%,rgba(5,3,12,.25) 55%,rgba(5,3,12,.92) 88%),radial-gradient(ellipse at 50% 45%,transparent 40%,rgba(var(--dgl-c),.28) 100%)}',
    '.dgl-rays{position:absolute;left:50%;top:42%;width:160vmax;height:160vmax;transform:translate(-50%,-50%);background:repeating-conic-gradient(from 0deg,rgba(var(--dgl-c),.10) 0 6deg,transparent 6deg 18deg);mask:radial-gradient(circle,#000 0,transparent 55%);-webkit-mask:radial-gradient(circle,#000 0,transparent 55%);animation:dgl-spin 40s linear infinite}',
    '.dgl-top,.dgl-mid,.dgl-bot{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;max-width:560px}',
    '.dgl-kicker{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:99px;border:1px solid rgba(232,183,90,.55);background:rgba(10,8,20,.7);font:800 11px "Nunito Sans",sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#f3cf7f}',
    '.dgl-name{position:relative;margin:12px 0 0;font:900 clamp(28px,8vw,46px)/1.05 "Cinzel Decorative","Cinzel",Georgia,serif;background:linear-gradient(180deg,#fff3cf,#f3cf7f 45%,#b9832e);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 14px rgba(0,0,0,.8));animation:dgl-rise .6s .1s ease-out both}',
    '.dgl-sub{margin-top:8px;font-size:13px;color:#c7d3ee;animation:dgl-rise .6s .2s ease-out both}',
    '.dgl-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:12px;animation:dgl-rise .6s .3s ease-out both}',
    '.dgl-chip{padding:5px 11px;border-radius:99px;background:rgba(5,10,26,.78);border:1px solid #2c4a7c;font:800 12px "Nunito Sans",sans-serif;color:#dbe6ff}',
    '.dgl-mid{flex:1;justify-content:center;min-height:0}',
    '.dgl-boss{position:relative;width:min(78vw,420px);height:min(40vh,360px);display:flex;align-items:flex-end;justify-content:center;animation:dgl-boss .9s .15s cubic-bezier(.2,.8,.3,1) both}',
    '.dgl-boss:before{content:"";position:absolute;left:10%;right:10%;bottom:-6%;height:22%;border-radius:50%;background:radial-gradient(ellipse,rgba(var(--dgl-c),.75),transparent 70%);filter:blur(6px);animation:dgl-pulse 1.8s ease-in-out infinite}',
    '.dgl-boss img{position:relative;max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 0 22px rgba(var(--dgl-c),.8)) drop-shadow(0 18px 18px rgba(0,0,0,.7));animation:dgl-float 3.2s ease-in-out infinite}',
    '.dgl-icon{position:relative;font-size:min(30vh,190px);line-height:1;filter:drop-shadow(0 0 30px rgba(var(--dgl-c),.9));animation:dgl-float 3.2s ease-in-out infinite}',
    '.dgl-party{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:14px}',
    '.dgl-member{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:10px;background:rgba(5,10,26,.8);border:1px solid rgba(74,222,128,.45);font:800 12px "Nunito Sans",sans-serif;color:#dcfce7}',
    '.dgl-member small{color:#86efac;font-weight:700}',
    '.dgl-count{position:relative;width:112px;height:112px;display:flex;align-items:center;justify-content:center}',
    '.dgl-count svg{position:absolute;inset:0;transform:rotate(-90deg)}',
    '.dgl-count circle{fill:none;stroke-width:7}',
    '.dgl-count .bg{stroke:rgba(255,255,255,.12)}',
    '.dgl-count .fg{stroke:url(#dglGold);stroke-linecap:round;stroke-dasharray:308;transition:stroke-dashoffset 1s linear}',
    '.dgl-num{font:900 54px/1 "Cinzel",Georgia,serif;color:#ffe9a8;text-shadow:0 0 18px rgba(250,204,21,.7);animation:dgl-num .9s ease-out both}',
    '.dgl-label{margin-top:8px;font:800 12px "Nunito Sans",sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#f3cf7f}',
    '.dgl-bar{width:min(320px,80vw);height:6px;margin-top:12px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden}',
    '.dgl-bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#c48d34,#ffe3a0);box-shadow:0 0 10px #f3cf7f;transition:width .4s ease}',
    '.dgl-tip{margin-top:12px;max-width:420px;font-size:12.5px;line-height:1.4;color:#9fb2d8}',
    '.dgl-flash{position:absolute;inset:0;z-index:3;background:radial-gradient(circle,#fff,rgba(var(--dgl-c),.8) 40%,transparent 75%);opacity:0;pointer-events:none}',
    '.dgl.go .dgl-flash{animation:dgl-flash .7s ease-out both}',
    '@keyframes dgl-in{from{opacity:0}to{opacity:1}}',
    '@keyframes dgl-out{from{opacity:1}to{opacity:0;transform:scale(1.04)}}',
    '@keyframes dgl-zoom{from{transform:scale(1.15)}to{transform:scale(1)}}',
    '@keyframes dgl-spin{to{transform:translate(-50%,-50%) rotate(360deg)}}',
    '@keyframes dgl-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
    '@keyframes dgl-boss{from{opacity:0;transform:scale(.8) translateY(30px)}to{opacity:1;transform:none}}',
    '@keyframes dgl-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}',
    '@keyframes dgl-pulse{0%,100%{opacity:.6}50%{opacity:1}}',
    '@keyframes dgl-num{0%{opacity:0;transform:scale(1.8)}40%{opacity:1;transform:scale(.95)}100%{transform:scale(1)}}',
    '@keyframes dgl-flash{0%{opacity:0}35%{opacity:1}100%{opacity:0}}',
    '@media (prefers-reduced-motion:reduce){.dgl *,.dgl{animation:none!important}}',

    /* ---------------- confirmação de entrada */
    '#readyOverlay#readyOverlay{background:radial-gradient(ellipse at 50% 40%,rgba(30,20,60,.75),rgba(3,5,14,.92))!important;backdrop-filter:blur(4px)}',
    '#readyOverlay#readyOverlay .readyBox{width:min(420px,calc(100vw - 28px))!important;padding:22px 18px 18px!important;border-radius:22px!important;border:1px solid rgba(232,183,90,.5)!important;background:linear-gradient(180deg,#132650,#070f26 70%)!important;box-shadow:0 24px 60px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.04) inset,0 0 40px rgba(232,183,90,.15)!important;text-align:center!important;color:#dbe6ff!important;font-family:"Nunito Sans",system-ui,sans-serif!important;animation:dgl-rise .3s ease-out both}',
    '#readyOverlay#readyOverlay #readyTitle{margin:0 0 6px!important;font:900 22px/1.2 "Cinzel",Georgia,serif!important;color:#f3cf7f!important;letter-spacing:.02em}',
    '#readyOverlay#readyOverlay #readyDesc{margin:0 0 12px!important;font-size:13px!important;line-height:1.45!important;color:#9fb2d8!important}',
    '#readyOverlay#readyOverlay .readyCount{font:900 30px/1 "Cinzel",Georgia,serif!important;color:#ffe9a8!important;text-shadow:0 0 16px rgba(250,204,21,.45);margin:6px 0 12px!important}',
    '#readyOverlay#readyOverlay .readyRow{display:flex!important;justify-content:space-between!important;align-items:center!important;padding:9px 12px!important;margin:6px 0!important;border-radius:12px!important;border:1px solid #23406e!important;background:rgba(3,8,22,.6)!important;font-size:14px!important}',
    '#readyOverlay#readyOverlay .readyRow span{font:800 12px "Nunito Sans",sans-serif!important;color:#93c5fd}',
    '#readyOverlay#readyOverlay #readyActions{gap:10px!important;margin-top:16px!important}',
    '#readyOverlay#readyOverlay #readyActions button{flex:1;height:46px!important;border-radius:14px!important;font:900 14px "Cinzel",Georgia,serif!important;letter-spacing:.06em}',
    '#readyOverlay#readyOverlay #readyActions .primary{border:1px solid #ffe3a0!important;background:linear-gradient(180deg,#f6d48a,#c48d34)!important;color:#1a1205!important;box-shadow:0 8px 20px rgba(232,183,90,.3)!important}',
    '#readyOverlay#readyOverlay #readyActions .danger{border:1px solid rgba(239,68,68,.55)!important;background:rgba(127,29,29,.3)!important;color:#fecaca!important}',

    /* ---------------- DG cooperativa: layout padrão */
    '#coopArena#coopArena .coopField{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-areas:"info info" "party boss"!important;grid-template-rows:auto 1fr!important;align-items:end!important;gap:12px 8px!important;padding:12px 10px 16px!important;min-height:min(74vh,640px)!important;overflow:hidden!important}',
    '#coopArena#coopArena .coopMoon{display:none!important}',
    '#coopArena#coopArena .coopBossInfo{grid-area:info!important;position:relative!important;inset:auto!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:auto!important;margin:0!important;align-self:start!important;z-index:6!important;padding:10px 12px!important;border-radius:14px!important;background:rgba(6,10,24,.86)!important;border:1px solid rgba(232,183,90,.4)!important;box-shadow:0 10px 26px rgba(0,0,0,.5)!important;backdrop-filter:blur(3px)}',
    '#coopArena#coopArena #coopBossName{font-size:15px!important}',
    '#coopArena#coopArena .coopParty{grid-area:party!important;position:relative!important;inset:auto!important;left:auto!important;top:auto!important;width:auto!important;max-width:none!important;min-width:0!important;display:grid!important;grid-template-columns:1fr 1fr!important;grid-template-rows:none!important;gap:8px 6px!important;align-self:end!important;align-items:end!important;z-index:5!important}',
    '#coopArena#coopArena .coopPlayer{position:relative!important;display:flex!important;flex-direction:column!important;align-items:center!important;min-width:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important}',
    '#coopArena#coopArena .coopAvatar{height:clamp(120px,19vh,200px)!important;width:100%!important;display:flex!important;align-items:flex-end!important;justify-content:center!important}',
    '#coopArena#coopArena .coopPlayer{width:100%!important;max-width:none!important;justify-self:stretch!important}',
    '#coopArena#coopArena .coopAvatar .charSprite{transform:none!important;width:100%!important;height:100%!important;display:flex!important;align-items:flex-end!important;justify-content:center!important;font-size:64px!important}',
    '#coopArena#coopArena .coopAvatar .charSprite>*{max-width:100%!important;max-height:100%!important}',
    '#coopArena#coopArena .coopAvatar img,#coopArena#coopArena .coopAvatar .subclassArt{max-height:100%!important;width:auto!important;max-width:100%!important;object-fit:contain!important}',
    '#coopArena#coopArena .coopPlayerName{margin-top:3px!important;font-size:11.5px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;max-width:100%!important;text-shadow:0 1px 3px #000,0 0 6px #000!important}',
    '#coopArena#coopArena .coopPlayerClass{display:none!important}',
    '#coopArena#coopArena .coopPlayer .coopPlayerStats{display:block!important;position:static!important;inset:auto!important;width:92%!important;margin-top:3px!important;padding:4px 6px!important;border-radius:8px!important;background:rgba(5,10,24,.78)!important;border:1px solid #2c4a7c!important;box-shadow:none!important;z-index:auto!important}',
    '#coopArena#coopArena .coopPlayer.me .coopPlayerStats{border-color:#6ed7ff!important;box-shadow:0 0 10px rgba(110,215,255,.35)!important}',
    '#coopArena#coopArena .coopPlayer:not(.me) .coopStatLine,#coopArena#coopArena .coopPlayer:not(.me) .coopMpBar{display:none!important}',
    '#coopArena#coopArena .coopPlayer.me .coopPlayerStats>div:nth-child(3){display:none!important}',
    '#coopArena#coopArena .coopPlayerStats .coopStatLine{font-size:9.5px!important;line-height:1.1!important;color:#dbe6ff!important}',
    '#coopArena#coopArena .coopPlayerStats .coopMiniBar,#coopArena#coopArena .coopPlayerStats .coopMpBar{height:5px!important;margin:2px 0 3px!important}',
    '#coopArena#coopArena .coopBoss{grid-area:boss!important;position:relative!important;inset:auto!important;right:auto!important;top:auto!important;left:auto!important;width:100%!important;max-width:none!important;margin:0!important;height:auto!important;min-height:clamp(240px,42vh,420px)!important;align-self:stretch!important;justify-self:stretch!important;display:flex!important;align-items:center!important;justify-content:center!important;transform-origin:50% 50%;background-size:contain!important;background-position:center center!important;z-index:2!important}',
    /* skills da party no lugar da faixa vazia; botões de baixo removidos */
    '#coopArena#coopArena .coopControls,#coopArena#coopArena .coopBookRow{display:none!important}',
    '#coopArena#coopArena #coopSkillBar.rmCoopDock{display:block!important;padding:10px 10px 4px!important;background:transparent!important;border:0!important;overflow:visible!important}',
    '#coopArena#coopArena #coopSkillBar.rmCoopDock .frm-dock{margin:0 auto!important;max-width:640px}',
    '#coopArena#coopArena #coopSkillBar.rmCoopDock .frm-slot{max-width:64px}',
    '#coopArena#coopArena .coopBoss .pixelBoss{transform:scale(1.6);transform-origin:50% 50%}',
    '#coopArena#coopArena.demonKingArena .coopField{background:linear-gradient(180deg,rgba(15,0,8,.35),rgba(10,0,6,.75)),var(--dk-bg,none) center/cover no-repeat,radial-gradient(ellipse at 70% 30%,#7f1d1d,#2a0710 45%,#08020a 80%)!important}',
    '#coopArena#coopArena.demonKingArena .coopBoss.hasArt{font-size:0!important;background:var(--dk-art) center 85%/contain no-repeat!important;transform:scale(1.6)!important;transform-origin:60% 80%!important;filter:drop-shadow(0 0 18px #ef4444aa) drop-shadow(0 16px 16px #000c)!important}',
    '#coopArena#coopArena.demonKingArena .coopBoss.hasArt .pixelBoss{display:none!important}',
    '#coopArena#coopArena.demonKingArena .coopField:has(.coopParty[data-count="1"]) .coopBoss.hasArt{transform:translateX(18%) scale(1.1)!important;transform-origin:70% 85%!important}',
    '#coopArena#coopArena:not(.demonKingArena) .coopField:has(.coopParty[data-count="1"]) .coopBoss{transform:translateX(10%)!important}',
    '@media (min-width:900px){#coopArena#coopArena .coopField{max-width:1100px;margin:0 auto;border-radius:0 0 18px 18px}}',

    /* ---------------- Raid do Boss Mundial: mesmo padrão da DG em grupo */
    '#raidArena#raidArena#raidArena .coopField{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-areas:"info info" "cast cast" "party boss"!important;grid-template-rows:auto auto auto!important;align-items:end!important;gap:10px 8px!important;padding:12px 10px 16px!important;min-height:0!important;height:auto!important;aspect-ratio:auto!important;overflow:hidden!important}',
    '#raidArena#raidArena#raidArena .coopMoon,#raidArena#raidArena#raidArena .rmRaidPlayerBars,#raidArena#raidArena#raidArena .coopControls,#raidArena#raidArena#raidArena .coopBookRow{display:none!important}',
    '#raidArena#raidArena#raidArena .coopBossInfo{grid-area:info!important;position:relative!important;inset:auto!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:auto!important;height:auto!important;max-height:none!important;overflow:visible!important;margin:0!important;align-self:start!important;z-index:6!important;padding:10px 12px!important;border-radius:14px!important;background:rgba(6,10,24,.86)!important;border:1px solid rgba(232,183,90,.45)!important;box-shadow:0 10px 26px rgba(0,0,0,.5)!important}',
    '#raidArena#raidArena#raidArena .coopBossInfo>*{position:static!important;inset:auto!important;transform:none!important;width:auto!important;margin:0!important}',
    '#raidArena#raidArena#raidArena #raidBossName{display:block!important;font-size:15px!important;white-space:normal!important}',
    '#raidArena#raidArena#raidArena #raidBossHpText{display:block!important;font-size:13px!important;margin:4px 0 6px!important}',
    '#raidArena#raidArena#raidArena .coopBossInfo .coopBossBar{display:block!important;height:10px!important;border-radius:99px!important;overflow:hidden!important}',
    '#raidArena#raidArena#raidArena .coopAvatar .charSprite>*{height:100%!important;width:100%!important;max-width:100%!important;max-height:100%!important;object-fit:contain!important;background-size:contain!important;background-position:center bottom!important;transform:none!important;position:static!important}',
    '#raidArena#raidArena#raidArena .coopBossInfo .coopManaText,#raidArena#raidArena#raidArena .coopBossInfo .coopMpBar{display:none!important}',
    '#raidArena#raidArena#raidArena .rmRaidBossCast{grid-area:cast!important;position:relative!important;inset:auto!important;left:auto!important;right:auto!important;top:auto!important;width:auto!important;margin:0!important;z-index:6!important}',
    '#raidArena#raidArena#raidArena .rmRaidBossCast[hidden]{display:none!important}',
    '#raidArena#raidArena#raidArena .coopParty{grid-area:party!important;position:relative!important;inset:auto!important;left:auto!important;top:auto!important;width:auto!important;max-width:none!important;min-width:0!important;display:grid!important;grid-template-columns:1fr 1fr!important;grid-template-rows:none!important;gap:8px 6px!important;align-self:end!important;align-items:end!important;z-index:5!important}',
    '#raidArena#raidArena#raidArena .coopParty[data-count="1"]{grid-template-columns:1fr!important}',
    '#raidArena#raidArena#raidArena .coopPlayer{height:auto!important;max-height:none!important;min-height:0!important;overflow:visible!important;position:relative!important;inset:auto!important;left:auto!important;top:auto!important;right:auto!important;bottom:auto!important;transform:none!important;width:100%!important;max-width:none!important;display:flex!important;flex-direction:column!important;align-items:center!important;min-width:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;font-size:11.5px!important;text-align:center!important}',
    '#raidArena#raidArena#raidArena .coopAvatar{max-height:none!important;height:clamp(110px,17vh,190px)!important;width:100%!important;display:flex!important;align-items:flex-end!important;justify-content:center!important}',
    '#raidArena#raidArena#raidArena .coopAvatar .charSprite{max-height:none!important;transform:none!important;width:100%!important;height:100%!important;display:flex!important;align-items:flex-end!important;justify-content:center!important;font-size:64px!important}',
    '#raidArena#raidArena#raidArena .coopAvatar img,#raidArena#raidArena#raidArena .coopAvatar .subclassArt{max-height:100%!important;width:auto!important;max-width:100%!important;object-fit:contain!important}',
    '#raidArena#raidArena#raidArena .coopPlayer>b{font-size:11.5px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;max-width:100%!important;text-shadow:0 1px 3px #000,0 0 6px #000!important}',
    '#raidArena#raidArena#raidArena .coopPlayer>div:not(.coopAvatar):not(.coopMiniBar):not(.coopMpBar){font-size:10px!important}',
    '#raidArena#raidArena#raidArena .coopPlayer.me>div:not(.coopAvatar){display:block!important;visibility:visible!important;opacity:1!important;position:static!important;width:90%!important;margin-top:2px!important;color:#dbe6ff!important;text-shadow:0 1px 3px #000!important}',
    '#raidArena#raidArena#raidArena .coopPlayer.me>div:nth-child(3){display:none!important}',
    '#raidArena#raidArena#raidArena .coopPlayer .coopMiniBar,#raidArena#raidArena#raidArena .coopPlayer .coopMpBar{width:90%!important;height:5px!important;margin:2px 0!important}',
    '#raidArena#raidArena#raidArena .coopBoss{grid-area:boss!important;position:relative!important;inset:auto!important;right:auto!important;top:auto!important;left:auto!important;bottom:auto!important;width:100%!important;max-width:none!important;margin:0!important;height:auto!important;min-height:clamp(260px,44vh,440px)!important;pointer-events:auto!important;align-self:stretch!important;display:flex!important;align-items:center!important;justify-content:center!important;transform:none!important;z-index:2!important}',
    '#raidArena#raidArena#raidArena .coopBoss img,#raidArena#raidArena#raidArena .rmWorldBossArt{position:static!important;width:100%!important;height:auto!important;max-height:100%!important;object-fit:contain!important;transform:none!important;filter:drop-shadow(0 0 16px rgba(250,204,21,.45)) drop-shadow(0 14px 14px #000c)}',
    '#raidArena#raidArena#raidArena #raidSkillBar.rmCoopDock{display:block!important;padding:10px 10px 4px!important;background:transparent!important;border:0!important;overflow:visible!important}',
    '#raidArena#raidArena#raidArena #raidSkillBar.rmCoopDock .frm-dock{margin:0 auto!important;max-width:640px}',
    '#raidArena#raidArena#raidArena #raidSkillBar.rmCoopDock .frm-slot{max-width:64px}',

    /* vida e mana na DG em grupo no mesmo estilo da Raid: texto e barras soltos, sem caixa */
    '#coopArena#coopArena .coopPlayer .coopPlayerStats{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;width:90%!important;display:flex!important;flex-direction:column!important;align-items:center!important}',
    '#coopArena#coopArena .coopPlayer.me .coopPlayerStats{border:0!important;box-shadow:none!important}',
    '#coopArena#coopArena .coopPlayer.me .coopPlayerStats>div:nth-child(3){display:block!important}',
    '#coopArena#coopArena .coopPlayerStats .coopStatLine{font-size:11px!important;line-height:1.2!important;color:#dbe6ff!important;text-shadow:0 1px 3px #000,0 0 6px #000!important;margin-top:2px!important}',
    '#coopArena#coopArena .coopPlayerStats .coopMiniBar,#coopArena#coopArena .coopPlayerStats .coopMpBar{width:100%!important;height:5px!important;margin:2px 0 3px!important}',

    /* jogador sozinho: boss maior e o herói numa coluna mais estreita */
    '#coopArena#coopArena .coopField:has(.coopParty[data-count="1"]),#raidArena#raidArena#raidArena .coopField:has(.coopParty[data-count="1"]){grid-template-columns:minmax(0,.8fr) minmax(0,1.5fr)!important}',
    '#coopArena#coopArena .coopParty[data-count="1"],#raidArena#raidArena#raidArena .coopParty[data-count="1"]{grid-template-columns:1fr!important}',
    '#coopArena#coopArena .coopField:has(.coopParty[data-count="1"]) .coopBoss,#raidArena#raidArena#raidArena .coopField:has(.coopParty[data-count="1"]) .coopBoss{min-height:clamp(300px,52vh,520px)!important}',
    '#coopArena#coopArena .coopParty[data-count="1"] .coopAvatar,#raidArena#raidArena#raidArena .coopParty[data-count="1"] .coopAvatar{height:clamp(150px,24vh,240px)!important}',

    /* ---------------- DG solo em tela cheia (EXP e Pets): layout padrão */
    'body #game .battle.expSoloArena .hud,body #game .battle.petSoloArena .hud{top:66px!important}',
    'body #game .battle.expSoloArena #dungeonLives,body #game .battle.petSoloArena #dungeonLives{top:118px!important;bottom:auto!important;left:3%!important;right:3%!important;width:auto!important;transform:none!important;padding:9px 12px!important;border-radius:14px!important;z-index:15!important;background:rgba(6,10,24,.86)!important;border:1px solid rgba(232,183,90,.4)!important}',
    'body #game .battle.expSoloArena #statusEffects,body #game .battle.petSoloArena #statusEffects{top:206px!important;bottom:auto!important}',
    'body #game .battle.expSoloArena>.bfx-bg,body #game .battle.petSoloArena>.bfx-bg,body #game .battle.bfx-nobg>.bfx-bg{display:none!important}',
    'body #game .battle.expSoloArena .bars,body #game .battle.petSoloArena .bars{top:auto!important;bottom:calc(var(--dock-h,150px) + 14px)!important;left:12px!important;width:min(300px,62%)!important;z-index:16!important}',
    'body #game .battle.expSoloArena .battleQuickActions,body #game .battle.petSoloArena .battleQuickActions{bottom:calc(var(--dock-h,150px) + 14px)!important}',
    /* barra de mana visível na vida do herói das DGs em tela cheia (a de EXP continua escondida) */
    'body #game .battle.expSoloArena .bars .bar:has(#mpbar),body #game .battle.petSoloArena .bars .bar:has(#mpbar){display:block!important;height:9px!important;margin:4px 0 2px!important}',
    'body #game .battle.expSoloArena .bars .bar:has(#xpbar),body #game .battle.petSoloArena .bars .bar:has(#xpbar),body #game .battle.expSoloArena .bars>div:has(#xpText),body #game .battle.petSoloArena .bars>div:has(#xpText){display:none!important}',
    /* Torre Divina: botões de skill com ícone */
    '.rmDivSk{--c:232,183,90;position:relative;display:flex!important;flex-direction:column!important;align-items:center!important;gap:3px!important;padding:6px 4px 7px!important;border-radius:14px!important;border:1px solid rgba(var(--c),.55)!important;background:linear-gradient(180deg,rgba(var(--c),.16),rgba(7,14,34,.92))!important;color:#fff4d6!important;font:800 11px/1.15 "Nunito Sans",sans-serif!important;cursor:pointer;min-width:0}',
    '.rmDivSk small{font:800 10px "Nunito Sans",sans-serif;color:#93c5fd}',
    '.rmDivNm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.rmDivIc{position:relative;width:46px;height:46px;border-radius:12px;overflow:hidden;border:1.5px solid rgba(var(--c),.9);box-shadow:0 0 10px rgba(var(--c),.45)}',
    '.rmDivIc img{width:100%;height:100%;object-fit:cover;display:block}',
    '.rmDivIc b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(2,6,18,.6);font:900 14px "Nunito Sans",sans-serif;color:#fff;text-shadow:0 1px 3px #000}',
    '.rmDivSk.cd .rmDivIc img{filter:grayscale(.6) brightness(.6)}',
    '.rmDivSk.nomp .rmDivIc img{filter:grayscale(.3) brightness(.55)}',
    '.rmDivSk.nomp small{color:#fca5a5}',
    'body:has(.battle.expSoloArena) #rmSkillDock,body:has(.battle.petSoloArena) #rmSkillDock{position:fixed;left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom));z-index:8950;max-width:640px;margin:0 auto}',
    'body:has(.battle.expSoloArena) #rmSkillDock .frm-dock,body:has(.battle.petSoloArena) #rmSkillDock .frm-dock{margin:0}',
    'body:has(.battle.expSoloArena) #rmSkillDock .frm-dock-hint,body:has(.battle.petSoloArena) #rmSkillDock .frm-dock-hint{display:none}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('dgui-css')) return;
    var st = document.createElement('style');
    st.id = 'dgui-css';
    st.textContent = CSS;
    /* no fim do body, para valer por cima dos estilos antigos */
    (document.body || document.head).appendChild(st);
  }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function cssUrl(u) { return u ? 'url("' + encodeURI(u).replace(/"/g, '%22') + '")' : 'none'; }

  var TIPS = [
    'Skills de Stun e Congelamento interrompem os ataques carregados do boss.',
    'Segure uma skill na barra para ver os detalhes antes de usar.',
    'O boss tem 5 barras de vida: cada barra derrubada deixa ele mais forte.',
    'Curas e buffs no momento certo valem mais do que dano bruto.',
    'Fique de olho no aviso no chão: é o golpe carregado chegando.'
  ];

  var current = null;

  /**
   * info = { kicker, name, sub, art, icon, bg, color ('r,g,b'), chips: [texto], members: [{name, cls}] }
   * Mostra a tela e faz a contagem. Retorna uma Promise que resolve ao fim da contagem.
   */
  function run(info, seconds) {
    injectCSS();
    close(true);
    info = info || {};
    seconds = seconds == null ? 3 : seconds;
    var el = document.createElement('div');
    el.className = 'dgl';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Entrando em ' + (info.name || 'Dungeon'));
    el.style.setProperty('--dgl-c', info.color || '220,38,38');
    if (info.bg) el.style.setProperty('--dgl-bg', cssUrl(info.bg));
    var boss = info.art
      ? '<img src="' + esc(encodeURI(info.art)) + '" alt="" onerror="this.outerHTML=\'<span class=&quot;dgl-icon&quot;>' + esc(info.icon || '👹') + '</span>\'">'
      : '<span class="dgl-icon">' + esc(info.icon || '👹') + '</span>';
    el.innerHTML =
      '<div class="dgl-bg"></div><div class="dgl-rays"></div><div class="dgl-shade"></div>' +
      '<div class="dgl-top"><span class="dgl-kicker">' + esc(info.kicker || 'Dungeon') + '</span>' +
      '<h2 class="dgl-name">' + esc(info.name || '') + '</h2>' +
      (info.sub ? '<div class="dgl-sub">' + esc(info.sub) + '</div>' : '') +
      ((info.chips || []).length ? '<div class="dgl-chips">' + info.chips.map(function (c) { return '<span class="dgl-chip">' + esc(c) + '</span>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="dgl-mid"><div class="dgl-boss">' + boss + '</div></div>' +
      '<div class="dgl-bot">' +
      ((info.members || []).length ? '<div class="dgl-party">' + info.members.map(function (m) { return '<span class="dgl-member">✅ ' + esc(m.name) + (m.cls ? ' <small>' + esc(m.cls) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '') +
      '<div class="dgl-count"><svg viewBox="0 0 112 112" aria-hidden="true"><defs><linearGradient id="dglGold" x1="0" x2="1"><stop offset="0" stop-color="#c48d34"/><stop offset="1" stop-color="#ffe3a0"/></linearGradient></defs><circle class="bg" cx="56" cy="56" r="49"/><circle class="fg" cx="56" cy="56" r="49" style="stroke-dashoffset:0"/></svg><span class="dgl-num">' + seconds + '</span></div>' +
      '<div class="dgl-label">Teleportando</div>' +
      '<div class="dgl-bar"><i></i></div>' +
      '<div class="dgl-tip">💡 ' + esc(TIPS[Math.floor(Math.random() * TIPS.length)]) + '</div>' +
      '</div><div class="dgl-flash"></div>';
    document.body.appendChild(el);
    current = el;
    var num = el.querySelector('.dgl-num'), fg = el.querySelector('.fg'), bar = el.querySelector('.dgl-bar i'), label = el.querySelector('.dgl-label');
    return new Promise(function (resolve) {
      var left = seconds;
      function step() {
        if (!el.isConnected) return resolve();
        fg.style.strokeDashoffset = String(308 * (1 - (left - 1) / seconds));
        bar.style.width = Math.round((seconds - left + 1) / (seconds + 1) * 100) + '%';
        setTimeout(function () {
          left--;
          if (left <= 0) {
            num.textContent = '⚔';
            label.textContent = 'Entrando na Dungeon';
            bar.style.width = '100%';
            el.classList.add('go');
            setTimeout(resolve, 450);
            return;
          }
          num.textContent = left;
          num.style.animation = 'none'; void num.offsetWidth; num.style.animation = '';
          step();
        }, 1000);
      }
      step();
    });
  }

  /** Fecha a tela. Com waitFor (função que diz se a arena já está pronta), espera até ficar pronta (máx. 8s). */
  function close(now, waitFor) {
    var el = current;
    if (!el) return;
    function fade() {
      if (current === el) current = null;
      if (now) { el.remove(); return; }
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 460);
    }
    if (!waitFor || now) return fade();
    var t0 = Date.now();
    (function check() {
      var ok = false;
      try { ok = waitFor(); } catch (e) { ok = true; }
      if (ok || Date.now() - t0 > 8000) return fade();
      setTimeout(check, 150);
    })();
  }

  /* Mede a barra de skills para a vida do herói ficar logo acima dela nas DGs em tela cheia. */
  function syncDockHeight() {
    var d = document.getElementById('rmSkillDock');
    var h = d && d.firstElementChild ? d.firstElementChild.offsetHeight : 0;
    document.documentElement.style.setProperty('--dock-h', (h || 0) + 'px');
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectCSS); else injectCSS();
    setInterval(syncDockHeight, 1000);
  }

  global.DungeonUI = { run: run, close: close, injectCSS: injectCSS, syncDockHeight: syncDockHeight };
})(typeof window !== 'undefined' ? window : this);
