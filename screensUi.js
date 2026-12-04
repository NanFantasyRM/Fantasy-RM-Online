/* FantasyRM — telas redesenhadas: Arena PvP, Guilda, Evolução de Classe, Loja e Missões.
   Carregado depois do script principal: substitui as funções de render mantendo as mesmas
   chamadas de dados (Supabase, P, compra, resgate). Se algo falhar, volta ao render antigo. */
(function(){
'use strict';
const esc=s=>typeof escapeHtml==='function'?escapeHtml(String(s??'')):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('pt-BR');
const GOLD='<img class="frs-coin" src="/reward-icons/gold.png" alt="Ouro">';
const tabEl=()=>document.getElementById('tab');
const icon=name=>{try{return window.FRMSkillVisual?FRMSkillVisual.iconUrl(name):''}catch(e){return ''}};
const safe=(fn,legacy)=>function(){try{return fn.apply(this,arguments)}catch(e){console.warn('screensUi:',e);return legacy&&legacy.apply(this,arguments)}};

/* ---------- CSS ---------- */
const CSS=`
#tab .frs{--g:#e9c46a;--g2:#b8893a;--n0:#070d1c;--n1:#0e1830;--n2:#15223f;--ln:rgba(233,196,106,.22);--mut:#9fb0cf;font-family:'Nunito Sans',system-ui,sans-serif;color:#e8eefc;display:flex;flex-direction:column;gap:14px}
#tab .frs *{box-sizing:border-box}
#tab .frs h2,#tab .frs h3,#tab .frs .frs-title{font-family:Cinzel,serif;margin:0;letter-spacing:.02em}
.frs-hero{position:relative;overflow:hidden;border-radius:18px;border:1px solid var(--ln);background:radial-gradient(120% 90% at 85% 10%,rgba(var(--c,233,196,106),.28),transparent 60%),linear-gradient(160deg,#1a2a52,#0a1226 70%);padding:16px;min-height:150px;box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06)}
.frs-hero:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 22px,rgba(255,255,255,.018) 22px 23px);pointer-events:none}
.frs-hero .frs-kick{font:700 10px/1 Cinzel,serif;letter-spacing:.25em;color:var(--g);opacity:.9}
.frs-hero h2{font-size:22px;margin:6px 0 4px!important;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.frs-hero p{margin:0;color:var(--mut);font-size:12.5px;max-width:62%}
.frs-hero .frs-art{position:absolute;right:-6px;bottom:-4px;width:46%;height:112%;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}
.frs-art img{max-width:100%;max-height:100%;object-fit:contain;width:auto!important;height:auto!important}
.frs-art>*{max-height:100%}
.frs-hero .frs-body{position:relative;z-index:1;max-width:60%}
.frs-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.frs-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;background:rgba(6,11,25,.65);border:1px solid var(--ln);font-size:11.5px;font-weight:700;color:#e8eefc;white-space:nowrap}
.frs-chip.g{color:var(--g)}.frs-chip.w{color:#7ee2a8}.frs-chip.l{color:#ff8a8a}.frs-chip.d{color:#9fb0cf}
.frs-coin{width:15px;height:15px;vertical-align:-3px;object-fit:contain}
.frs-sec{display:flex;align-items:center;gap:10px;margin:6px 2px -2px;font:700 14px Cinzel,serif;color:var(--g);letter-spacing:.06em}
.frs-sec:after{content:'';flex:1;height:1px;background:linear-gradient(90deg,var(--ln),transparent)}
.frs-sec small{font:600 11px 'Nunito Sans';color:var(--mut);letter-spacing:0}
.frs-card{position:relative;border-radius:14px;border:1px solid var(--ln);background:linear-gradient(170deg,var(--n2),var(--n1));padding:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.frs-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media(min-width:760px){.frs-grid.c3{grid-template-columns:repeat(3,minmax(0,1fr))}}
.frs-btn{appearance:none;border:0;border-radius:10px;padding:9px 12px;font:800 12.5px 'Nunito Sans',sans-serif;cursor:pointer;color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);box-shadow:0 3px 0 #8a6420,0 6px 14px rgba(233,196,106,.25);display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:transform .08s,filter .15s}
.frs-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #8a6420}
.frs-btn.red{color:#fff;background:linear-gradient(180deg,#ff6b6b,#c0303a);box-shadow:0 3px 0 #7a1820,0 6px 14px rgba(255,80,80,.25)}
.frs-btn.ghost{color:#e8eefc;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px var(--ln)}
.frs-btn[disabled],.frs-btn.off{filter:grayscale(.8) brightness(.7);cursor:not-allowed;box-shadow:none}
.frs-btn.full{width:100%}
.frs-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}
.frs-bar>i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#b8893a,#f6d886);box-shadow:0 0 10px rgba(246,216,134,.5)}
.frs-bar.ok>i{background:linear-gradient(90deg,#2fa36b,#7ee2a8)}
.frs-muted{color:var(--mut);font-size:12px}
.frs-empty{padding:18px;text-align:center;color:var(--mut);border:1px dashed var(--ln);border-radius:14px}
/* PvP */
.frs-div{display:flex;align-items:center;gap:10px;margin-top:12px}
.frs-badge{width:54px;height:54px;flex:0 0 54px;border-radius:50%;display:grid;place-items:center;font-size:26px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.35),rgba(var(--dc),.55) 45%,rgba(0,0,0,.4));box-shadow:0 0 0 2px rgba(var(--dc),.9),0 0 18px rgba(var(--dc),.55)}
.frs-div b{display:block;font:700 15px Cinzel,serif;color:rgb(var(--dc))}
.frs-div .frs-bar{margin-top:5px;width:150px}
.frs-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.frs-stat{border-radius:12px;background:rgba(6,11,25,.55);border:1px solid var(--ln);padding:8px 6px;text-align:center}
.frs-stat b{display:block;font:800 16px 'Nunito Sans';color:#fff}.frs-stat small{font-size:10px;color:var(--mut);text-transform:uppercase;letter-spacing:.08em}
.frs-rival{display:flex;flex-direction:column;gap:6px;padding:10px;overflow:hidden}
.frs-rival .frs-rart{height:96px;margin:-4px -4px 0;border-radius:10px;background:radial-gradient(70% 80% at 50% 90%,rgba(var(--dc),.35),transparent 70%),rgba(0,0,0,.2);display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.frs-rival .frs-rart>*{max-height:100%}
.frs-rival .frs-rart img{max-height:96px;object-fit:contain}
.frs-rival .nm{font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.frs-rival .cl{font-size:11px;color:var(--mut);margin-top:-4px}
.frs-rival .row{display:flex;justify-content:space-between;font-size:11.5px;align-items:center}
.frs-delta{font-weight:800}.frs-delta.up{color:#ff8a8a}.frs-delta.dn{color:#7ee2a8}
.frs-pod{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:8px;align-items:end}
.frs-pod>div{border-radius:14px 14px 8px 8px;border:1px solid var(--ln);text-align:center;padding:10px 6px;background:linear-gradient(180deg,rgba(var(--pc),.25),rgba(14,24,48,.9))}
.frs-pod .p1{padding-top:16px;min-height:150px}.frs-pod .p2{min-height:128px}.frs-pod .p3{min-height:116px}
.frs-pod .md{font-size:26px}.frs-pod .nm{font-weight:800;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.frs-pod small{display:block;color:var(--mut);font-size:10.5px}
.frs-rank{display:flex;flex-direction:column;gap:6px}
.frs-rrow{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:rgba(14,24,48,.85);border:1px solid rgba(255,255,255,.06)}
.frs-rrow.me{border-color:var(--g);background:linear-gradient(90deg,rgba(233,196,106,.18),rgba(14,24,48,.85))}
.frs-rrow .n{font:800 13px Cinzel,serif;color:var(--g);text-align:center}
.frs-rrow .t{min-width:0}.frs-rrow .t b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.frs-rrow .t small{color:var(--mut);font-size:11px}
.frs-rrow .r{text-align:right;font-weight:800;font-size:13px}.frs-rrow .r small{display:block;font-weight:600;color:var(--mut);font-size:10.5px}
.frs-result{text-align:center;padding:20px 14px}
.frs-result .big{font:900 30px Cinzel,serif;margin:4px 0 14px}
.frs-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}
.frs-vs .side{display:flex;flex-direction:column;align-items:center;gap:4px}
.frs-vs .side .frs-rart{width:100%;height:120px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.frs-vs .side img{max-height:120px;object-fit:contain}
.frs-vs .side .frs-rart,.frs-rival .frs-rart,.frs-evo .top{contain:size}
.frs-vs{display:flex!important;align-items:center}.frs-vs .side{flex:1 1 0;min-width:0;height:auto!important}
.frs-vs .x{font:900 24px Cinzel,serif;color:var(--g)}
/* Classe */
.frs-path{display:grid;grid-template-columns:repeat(4,1fr);position:relative;margin-top:4px}
.frs-path:before{content:'';position:absolute;left:12%;right:12%;top:17px;height:3px;background:rgba(255,255,255,.1);border-radius:3px}
.frs-path .fill{position:absolute;left:12%;top:17px;height:3px;background:linear-gradient(90deg,#b8893a,#f6d886);border-radius:3px;box-shadow:0 0 8px rgba(246,216,134,.6)}
.frs-step{position:relative;text-align:center;display:flex;flex-direction:column;align-items:center;gap:4px}
.frs-step .dot{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:16px;background:#0b1430;border:2px solid rgba(255,255,255,.15);z-index:1}
.frs-step.done .dot{border-color:var(--g);background:radial-gradient(circle,#3b2c10,#0b1430);box-shadow:0 0 12px rgba(233,196,106,.5)}
.frs-step.now .dot{border-color:#7fb2ff;box-shadow:0 0 0 4px rgba(127,178,255,.2),0 0 14px rgba(127,178,255,.6)}
.frs-step b{font-size:11px}.frs-step small{font-size:10px;color:var(--mut)}
.frs-evo{display:flex;flex-direction:column;gap:8px;padding:0;overflow:hidden}
.frs-evo .top{position:relative;height:150px;background:radial-gradient(70% 70% at 50% 85%,rgba(var(--c,233,196,106),.35),transparent 70%),linear-gradient(180deg,#1a2850,#0c152d);display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.frs-evo .top>*{max-height:100%}.frs-evo .top img{max-height:150px!important;object-fit:contain}
.frs-evo .top .em{font-size:56px;align-self:center;opacity:.8}
.frs-evo .tg{position:absolute;top:8px;right:8px}
.frs-evo .inner{padding:0 12px 12px;display:flex;flex-direction:column;gap:8px}
.frs-evo h3{font-size:15px;color:#fff}
.frs-evo p{margin:0;font-size:12px;color:var(--mut);line-height:1.35}
.frs-evo.sel{border-color:var(--g);box-shadow:0 0 0 1px var(--g),0 0 22px rgba(233,196,106,.25)}
.frs-evo.lock .top{filter:grayscale(.75) brightness(.6)}
.frs-sk{display:flex;gap:5px;flex-wrap:wrap}
.frs-sk img{width:30px;height:30px;border-radius:8px;border:1px solid rgba(233,196,106,.45);background:#0a1226;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.frs-ok{color:var(--g);font-weight:800;font-size:12px;text-align:center;padding:6px;border-radius:10px;background:rgba(233,196,106,.1);border:1px solid var(--ln)}
/* Loja */
.frs-wallet{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px;max-width:100%}
.frs-wallet>div{border-radius:12px;background:rgba(6,11,25,.65);border:1px solid var(--ln);padding:7px 6px;text-align:center}
.frs-wallet b{display:block;font-size:14px;font-weight:800;color:#fff;white-space:nowrap}.frs-wallet small{font-size:9.5px;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.frs-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
.frs-tabs button{flex:0 0 auto;border-radius:999px;padding:7px 13px;font:800 12px 'Nunito Sans';color:var(--mut);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);cursor:pointer}
.frs-tabs button.on{color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);border-color:transparent}
.frs-item{display:flex;flex-direction:column;gap:6px;padding:10px;text-align:center}
.frs-item .pic{height:82px;display:grid;place-items:center;border-radius:12px;background:radial-gradient(60% 70% at 50% 60%,rgba(var(--c,233,196,106),.28),transparent 70%)}
.frs-item .pic img{width:72px!important;height:72px!important;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55));margin:0!important}
.frs-item b{font-size:13px}
.frs-item .ds{font-size:11px;color:var(--mut);line-height:1.3;flex:1}
.frs-item .lim{font-size:10.5px;color:var(--mut);display:flex;flex-direction:column;gap:3px}
.frs-item .poor{color:#ff8a8a}
.frs-gems .sectionTitle{display:none}
/* Missões */
.frs-qtabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:rgba(6,11,25,.6);padding:5px;border-radius:14px;border:1px solid var(--ln)}
.frs-qtabs button{border:0;border-radius:10px;padding:9px 4px;font:800 12px 'Nunito Sans';color:var(--mut);background:transparent;cursor:pointer;position:relative}
.frs-qtabs button.on{color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743);box-shadow:0 3px 10px rgba(233,196,106,.3)}
.frs-qtabs i{position:absolute;top:4px;right:8px;width:8px;height:8px;border-radius:50%;background:#ff5d5d;box-shadow:0 0 6px #ff5d5d}
.frs-act{display:flex;align-items:center;gap:12px;padding:12px}
.frs-ring{width:68px;height:68px;flex:0 0 68px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#f6d886 calc(var(--p)*1%),rgba(255,255,255,.08) 0)}
.frs-ring>div{width:54px;height:54px;border-radius:50%;background:#0c152d;display:grid;place-items:center;text-align:center;line-height:1}
.frs-ring b{font:900 20px Cinzel,serif;color:var(--g)}.frs-ring small{display:block;font-size:8px;color:var(--mut);letter-spacing:.1em}
.frs-chests{flex:1;display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px}
.frs-chest{border:1px solid rgba(255,255,255,.08);border-radius:12px;background:rgba(6,11,25,.6);padding:6px 2px;text-align:center;color:var(--mut);font:700 10px 'Nunito Sans';cursor:default}
.frs-chest .ic{font-size:22px;display:block;filter:grayscale(1) brightness(.7)}
.frs-chest.ready{border-color:var(--g);color:var(--g);cursor:pointer;animation:frsPulse 1.4s infinite}
.frs-chest.ready .ic,.frs-chest.done .ic{filter:none}
.frs-chest.done{opacity:.6}
@keyframes frsPulse{50%{box-shadow:0 0 14px rgba(233,196,106,.6)}}
.frs-q{display:grid;grid-template-columns:40px 1fr auto;gap:10px;align-items:center;padding:10px 12px}
.frs-q .qi{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:19px;background:rgba(233,196,106,.1);border:1px solid var(--ln)}
.frs-q.master{border-color:rgba(233,196,106,.6);background:linear-gradient(170deg,#2a2412,var(--n1))}
.frs-q.done{border-color:rgba(126,226,168,.55)}
.frs-q.claimed{opacity:.55}
.frs-q .tt{min-width:0}.frs-q .tt b{font-size:13px;display:block}.frs-q .tt p{margin:1px 0 5px;font-size:11.5px;color:var(--mut)}
.frs-q .rw{font-size:11px;color:var(--g);margin-top:4px}
.frs-q .ct{font:800 12px 'Nunito Sans';color:#fff;text-align:right;white-space:nowrap}
.frs-q .ct small{display:block;color:var(--mut);font-weight:600;font-size:10px}
.frs-q .frs-btn{padding:8px 10px;font-size:11.5px}
.frs-q .ck{color:#7ee2a8;font-size:20px}
/* Guilda (classes existentes) */
#tab .rmGuildHall{display:flex!important;flex-direction:column!important;gap:12px!important}
#tab .rmGuildHero{position:relative!important;overflow:hidden!important;border-radius:18px!important;border:1px solid rgba(233,196,106,.3)!important;background:radial-gradient(90% 120% at 100% 0,rgba(233,196,106,.25),transparent 60%),linear-gradient(160deg,#1a2a52,#0a1226 70%)!important;padding:16px!important;display:flex!important;gap:14px!important;align-items:center!important;box-shadow:0 10px 30px rgba(0,0,0,.35)!important}
#tab .rmGuildEmblem{width:72px!important;height:84px!important;flex:0 0 72px!important;display:grid!important;place-items:center!important;font-size:36px!important;clip-path:polygon(50% 0,100% 14%,100% 62%,50% 100%,0 62%,0 14%);background:linear-gradient(180deg,#f6d886,#9c6f22)!important;box-shadow:none!important;border:0!important;border-radius:0!important}
#tab .rmGuildHeroText small{font:700 10px Cinzel,serif!important;letter-spacing:.25em!important;color:#e9c46a!important}
#tab .rmGuildHeroText h2{font:700 20px Cinzel,serif!important;color:#fff!important;margin:4px 0 8px!important}
#tab .rmGuildHeroMeta{display:flex!important;flex-wrap:wrap!important;gap:6px!important}
#tab .rmGuildHeroMeta span{padding:4px 9px!important;border-radius:999px!important;background:rgba(6,11,25,.65)!important;border:1px solid rgba(233,196,106,.22)!important;font-size:11.5px!important;font-weight:700!important;color:#e8eefc!important}
#tab .rmGuildPanel,#tab .rmGuildDungeon{border-radius:14px!important;border:1px solid rgba(233,196,106,.22)!important;background:linear-gradient(170deg,#15223f,#0e1830)!important;padding:12px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)!important}
#tab .rmGuildSectionHead{display:flex!important;justify-content:space-between!important;align-items:center!important;margin-bottom:8px!important}
#tab .rmGuildSectionHead strong{font:700 13.5px Cinzel,serif!important;color:#e9c46a!important}
#tab .rmGuildProgress{height:10px!important;border-radius:99px!important;background:rgba(255,255,255,.08)!important;overflow:hidden!important}
#tab .rmGuildProgress span{display:block!important;height:100%!important;background:linear-gradient(90deg,#b8893a,#f6d886)!important;box-shadow:0 0 10px rgba(246,216,134,.5)!important}
#tab .rmGuildStats{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:8px!important}
#tab .rmGuildStats>div{border-radius:12px!important;background:rgba(6,11,25,.55)!important;border:1px solid rgba(233,196,106,.22)!important;padding:8px!important;text-align:center!important}
#tab .rmGuildStats b{display:block!important;font-size:17px!important;color:#fff!important}
#tab .rmGuildStats small{font-size:10px!important;color:#9fb0cf!important;text-transform:uppercase!important}
#tab .rmGuildDonate{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:6px!important;margin:10px 0 6px!important}
#tab .rmGuildDonate .smallbtn,#tab .rmGuildDungeon .primary{border:0!important;border-radius:10px!important;font-weight:800!important;color:#1c1203!important;background:linear-gradient(180deg,#f6d886,#d9a743)!important;box-shadow:0 3px 0 #8a6420!important}
#tab .rmGuildDungeon{display:grid!important;grid-template-columns:56px 1fr!important;gap:10px!important;align-items:center!important;background:radial-gradient(80% 120% at 100% 50%,rgba(255,90,90,.18),transparent 60%),linear-gradient(170deg,#24172f,#0e1830)!important}
#tab .rmGuildDungeon>button{grid-column:1/-1!important;width:100%!important;padding:11px!important}
#tab .rmGuildDungeonIcon{width:56px!important;height:56px!important;border-radius:14px!important;display:grid!important;place-items:center!important;font-size:30px!important;background:rgba(0,0,0,.3)!important;border:1px solid rgba(255,120,120,.4)!important}
#tab .rmGuildDungeon h3{font:700 15px Cinzel,serif!important;margin:2px 0!important;color:#fff!important}
#tab .rmGuildDungeon small{color:#ff9b9b!important;letter-spacing:.15em!important;font-size:10px!important}
#tab .rmGuildDungeon p{margin:0 0 6px!important;font-size:12px!important;color:#9fb0cf!important}
#tab .rmGuildEntry{font-size:11.5px!important;font-weight:700!important;color:#e9c46a!important}
#tab .rmGuildMembers{display:flex!important;flex-direction:column!important;gap:6px!important}
#tab .rmGuildMember{display:grid!important;grid-template-columns:38px 1fr auto!important;gap:10px!important;align-items:center!important;padding:8px 10px!important;border-radius:12px!important;background:rgba(6,11,25,.5)!important;border:1px solid rgba(255,255,255,.06)!important}
#tab .rmGuildAvatar{width:38px!important;height:38px!important;border-radius:50%!important;display:grid!important;place-items:center!important;background:radial-gradient(circle,#2a3b6b,#0b1430)!important;border:1px solid rgba(233,196,106,.45)!important}
#tab .rmGuildMemberInfo b{display:block!important;font-size:13px!important}
#tab .rmGuildMemberInfo small{color:#9fb0cf!important;font-size:11px!important}
#tab .rmGuildPosition{font:800 13px Cinzel,serif!important;color:#e9c46a!important}
#tab .rmGuildFooter{display:flex!important;justify-content:flex-end!important;gap:8px!important}
#tab .frs-gform input{width:100%;padding:11px 12px;margin:0 0 8px;border-radius:10px;background:#0a1226;color:#fff;border:1px solid var(--ln);font:600 13px 'Nunito Sans'}
#tab .frs-gform .two{display:grid;grid-template-columns:1fr 92px;gap:8px}
`;
function injectCSS(){if(document.getElementById('frsCSS'))return;const st=document.createElement('style');st.id='frsCSS';st.textContent=CSS;document.body.appendChild(st)}

/* ---------- helpers ---------- */
const DIVS=[{min:2000,n:'Mestre',i:'👑',c:'224,123,255'},{min:1700,n:'Diamante',i:'💎',c:'127,178,255'},{min:1450,n:'Platina',i:'💠',c:'95,211,208'},{min:1250,n:'Ouro',i:'🥇',c:'242,193,78'},{min:1100,n:'Prata',i:'🥈',c:'192,200,216'},{min:0,n:'Bronze',i:'🥉',c:'205,127,74'}];
function division(r){r=Number(r||1000);const k=DIVS.findIndex(d=>r>=d.min),d=DIVS[k],next=DIVS[k-1];const pct=next?Math.max(0,Math.min(100,(r-d.min)/(next.min-d.min)*100)):100;return Object.assign({},d,{next,pct,r})}
function heroArt(p){try{return typeof profileAvatarHtml==='function'?profileAvatarHtml(p):''}catch(e){return ''}}
function classArt(name){try{return typeof coopDetailedAvatar==='function'?coopDetailedAvatar(name):''}catch(e){return ''}}
const hero=(o)=>'<header class="frs-hero" style="--c:'+(o.c||'233,196,106')+'">'+(o.art?'<div class="frs-art">'+o.art+'</div>':'')+'<div class="frs-body"><div class="frs-kick">'+o.kick+'</div><h2>'+o.title+'</h2>'+(o.sub?'<p>'+o.sub+'</p>':'')+(o.extra||'')+'</div></header>';
const sec=(t,s)=>'<div class="frs-sec">'+t+(s?' <small>'+s+'</small>':'')+'</div>';

/* ---------- Arena PvP ---------- */
const legacyPvp=window.renderPvp;
async function renderPvp(){
 injectCSS();const tab=tabEl();
 const shell=(inner)=>tab.innerHTML='<div class="frs">'+hero({kick:'✦ ARENA DOS CAMPEÕES ✦',title:'Arena PvP',sub:inner,art:heroArt(P),c:'255,110,110'})+'</div>';
 shell('Carregando ranking e adversários...');
 if(!onlineUser||!initOnline())return shell('Entre em uma conta online para desafiar outros jogadores.');
 let mine=await ensurePvpProfile();
 if(mine){normalizeTitles();P.pvpBestRating=Math.max(P.pvpBestRating,Number(mine.rating||0));checkTitles()}
 if(!mine)return shell('O Ranking PvP ainda não está disponível.');
 let {data,error}=await sb.from('pvp_ranking').select('user_id,character_name,class_name,power,rating,wins,losses,draws').order('rating',{ascending:false}).order('wins',{ascending:false}).limit(100);
 if(error)return shell('Não foi possível carregar o Ranking PvP.');
 const rows=data||[],myPos=rows.findIndex(x=>x.user_id===onlineUser.id)+1,pw=partyPower();
 const rivals=rows.filter(x=>x.user_id!==onlineUser.id).sort((a,b)=>Math.abs(Number(a.power)-pw)-Math.abs(Number(b.power)-pw)).slice(0,12),top=rows.slice(0,20);
 window._pvpRivals=rivals;
 const d=division(mine.rating),w=Number(mine.wins||0),l=Number(mine.losses||0),dr=Number(mine.draws||0),tot=w+l+dr,wr=tot?Math.round(w/tot*100):0;
 const divBox='<div class="frs-div" style="--dc:'+d.c+'"><div class="frs-badge">'+d.i+'</div><div><b>'+d.n+'</b><span class="frs-muted">'+fmt(d.r)+' pts'+(d.next?' · faltam '+fmt(d.next.min-d.r)+' p/ '+d.next.n:' · divisão máxima')+'</span><div class="frs-bar"><i style="width:'+d.pct+'%"></i></div></div></div>';
 let html='<div class="frs">'+hero({kick:'✦ ARENA DOS CAMPEÕES ✦',title:esc(P.name||P.cls),sub:'Posição #'+(myPos||'—')+' no ranking',art:heroArt(P),c:d.c,extra:divBox});
 html+='<div class="frs-stats"><div class="frs-stat"><b style="color:#7ee2a8">'+w+'</b><small>Vitórias</small></div><div class="frs-stat"><b style="color:#ff8a8a">'+l+'</b><small>Derrotas</small></div><div class="frs-stat"><b>'+dr+'</b><small>Empates</small></div><div class="frs-stat"><b style="color:#e9c46a">'+wr+'%</b><small>Taxa</small></div></div>';
 html+='<div class="frs-chips" style="margin-top:-4px"><span class="frs-chip g">⚡ '+fmt(pw)+' de Poder</span><span class="frs-chip">🏅 Melhor: '+fmt(P.pvpBestRating||mine.rating)+' pts</span></div>';
 html+=sec('🎯 Adversários próximos','por poder');
 html+=rivals.length?'<div class="frs-grid c3">'+rivals.map((x,i)=>{const dv=division(x.rating),diff=Number(x.power||0)-pw;return '<div class="frs-card frs-rival" style="--dc:'+dv.c+'"><div class="frs-rart">'+classArt(x.class_name||x.character_name)+'</div><div class="nm">'+esc(x.character_name||'Herói')+'</div><div class="cl">'+esc(x.class_name||'')+'</div><div class="row"><span>'+dv.i+' '+dv.n+'</span><span>'+fmt(x.rating||1000)+'</span></div><div class="row"><span>⚡ '+fmt(x.power)+'</span><span class="frs-delta '+(diff>0?'up':'dn')+'">'+(diff>0?'▲ +':'▼ ')+fmt(diff)+'</span></div><button class="frs-btn red full" onclick="fightPvp('+i+')">⚔️ Desafiar</button></div>'}).join('')+'</div>':'<div class="frs-empty">Ainda não há outros jogadores na Arena.</div>';
 html+=sec('🏆 Ranking PvP','top 20');
 if(top.length){
  const pod=[top[1],top[0],top[2]],cls=['p2','p1','p3'],med=['🥈','🥇','🥉'],pc=['192,200,216','242,193,78','205,127,74'];
  html+='<div class="frs-pod">'+pod.map((x,k)=>x?'<div class="'+cls[k]+'" style="--pc:'+pc[k]+'"><div class="md">'+med[k]+'</div><div class="nm">'+esc(x.character_name||'Herói')+'</div><small>'+fmt(x.rating||1000)+' pts</small><small>🏆 '+Number(x.wins||0)+' · ⚡ '+fmt(x.power)+'</small></div>':'<div style="visibility:hidden"></div>').join('')+'</div>';
  html+='<div class="frs-rank">'+top.slice(3).map((x,i)=>{const dv=division(x.rating);return '<div class="frs-rrow'+(x.user_id===onlineUser.id?' me':'')+'"><span class="n">#'+(i+4)+'</span><span class="t"><b>'+esc(x.character_name||'Herói')+'</b><small>'+dv.i+' '+dv.n+' · 🏆 '+Number(x.wins||0)+' · 💀 '+Number(x.losses||0)+'</small></span><span class="r">'+fmt(x.rating||1000)+'<small>⚡ '+fmt(x.power)+'</small></span></div>'}).join('')+'</div>';
 }
 tab.innerHTML=html+'</div>';
}
async function fightPvp(i){
 if(!onlineUser||!P)return;let x=window._pvpRivals?.[i];if(!x)return toast('Adversário indisponível.');
 await ensurePvpProfile();let {data,error}=await sb.rpc('play_pvp_match',{p_opponent:x.user_id});
 if(error)return toast('Não foi possível concluir o PvP: '+error.message);
 addDailyQuestProgress('pvp',1);let profile=await ensurePvpProfile();
 if(profile){normalizeTitles();P.pvpBestRating=Math.max(P.pvpBestRating,Number(profile.rating||0));checkTitles();saveGame(true)}
 injectCSS();
 const result=data?.result,change=Number(data?.change||0),title=result==='victory'?'🏆 VITÓRIA!':result==='defeat'?'💀 DERROTA':'🤝 EMPATE',col=result==='victory'?'#f6d886':result==='defeat'?'#ff8a8a':'#cfd8ea',c=result==='victory'?'233,196,106':result==='defeat'?'255,90,90':'150,170,210';
 tabEl().innerHTML='<div class="frs"><div class="frs-hero frs-result" style="--c:'+c+'"><div class="frs-kick">✦ RESULTADO DA ARENA ✦</div><div class="big" style="color:'+col+'">'+title+'</div><div class="frs-vs"><div class="side"><div class="frs-rart">'+heroArt(P)+'</div><b>'+esc(P.name||P.cls)+'</b><span class="frs-chip g">⚡ '+fmt(data?.my_power||partyPower())+'</span></div><div class="x">VS</div><div class="side"><div class="frs-rart">'+classArt(x.class_name||x.character_name)+'</div><b>'+esc(x.character_name||'Adversário')+'</b><span class="frs-chip">⚡ '+fmt(data?.opponent_power||x.power)+'</span></div></div><div style="font:900 24px Cinzel,serif;margin:16px 0 4px;color:'+(change>=0?'#7ee2a8':'#ff8a8a')+'">'+(change>0?'+':'')+change+' pts</div><div class="frs-muted" style="margin-bottom:14px">Pontos de Arena</div><button class="frs-btn full" onclick="renderPvp()">Voltar à Arena</button></div></div>';
}

/* ---------- Evolução de Classe ---------- */
const legacyClass=window.renderClass;
function skillRow(list){return '<div class="frs-sk">'+(list||[]).map(n=>{const u=icon(n);return u?'<img src="'+u+'" alt="'+esc(n)+'" title="'+esc(n)+'" loading="lazy">':''}).join('')+'</div>'}
function evoCard(o){
 return '<div class="frs-card frs-evo'+(o.sel?' sel':'')+(o.lock?' lock':'')+'" style="--c:'+(o.c||'233,196,106')+'"><div class="top">'+(o.art||'<span class="em">'+o.icon+'</span>')+'<span class="frs-chip tg '+(o.sel?'g':'')+'">'+o.tag+'</span></div><div class="inner"><h3>'+o.icon+' '+esc(o.name)+'</h3><p>'+esc(o.desc)+'</p>'+skillRow(o.skills)+o.action+'</div></div>';
}
function renderClass(){
 injectCSS();
 const opts=classBranches[P.cls]||[],chosen=P.classBranch,lv=P.level,e40=chosen?(classEvo40[chosen]||[]):[],done40=P.classEvo40;
 const steps=[{i:classes[P.cls]?.icon||'⚔️',b:P.cls,s:'Base',st:'done'},{i:'✦',b:chosen||'Especialização',s:'Nv. 20',st:chosen?'done':lv>=20?'now':''},{i:'🌟',b:done40||'Evolução',s:'Nv. 40',st:done40?'done':chosen&&lv>=40?'now':''},{i:'🔒',b:'Em breve',s:'Nv. 80',st:''}];
 const reached=steps.filter(s=>s.st==='done').length,fillW=Math.max(0,(reached-1))*25.3;
 const path='<div class="frs-card"><div class="frs-path"><span class="fill" style="width:'+fillW+'%"></span>'+steps.map(s=>'<div class="frs-step '+s.st+'"><span class="dot">'+s.i+'</span><b>'+esc(s.b)+'</b><small>'+s.s+'</small></div>').join('')+'</div></div>';
 const current=(typeof activeSubclass==='function'&&activeSubclass(P))||P.cls;
 let html='<div class="frs">'+hero({kick:'✦ LINHAGEM DO HERÓI ✦',title:'Evolução de Classe',sub:'Classe atual: <b style="color:#fff">'+esc(current)+'</b> · Nv. '+lv+'<br>Nv.20 escolhe a especialização; Nv.40 libera a evolução e 5 novas habilidades.',art:heroArt(P),extra:'<div class="frs-chips"><span class="frs-chip g">'+(classes[P.cls]?.icon||'')+' '+esc(P.cls)+'</span><span class="frs-chip">⭐ Nv. '+lv+'</span></div>'})+path;
 html+=sec('✦ Especialização','Nv. 20');
 html+='<div class="frs-grid">'+opts.map(b=>{const sel=chosen===b.name,lock=!sel&&(!!chosen||lv<20);let act=sel?'<div class="frs-ok">✓ Ramificação ativa</div>':chosen?'':'<button class="frs-btn full" '+(lv>=20?'':'disabled')+' onclick="chooseClassBranch(\''+b.name+'\')">'+(lv>=20?'Escolher '+b.name:'🔒 Requer nível 20')+'</button>';return evoCard({name:b.name,icon:b.icon,desc:b.desc,skills:b.skills,art:subclassArtHtml(b.name,'aparência',true,20),tag:sel?'ESCOLHIDA':'Nv.20',sel,lock,action:act})}).join('')+'</div>';
 if(chosen&&e40.length){
  html+=sec('🌟 Evolução','Nv. 40');
  html+='<div class="frs-grid">'+e40.map(e=>{const sel=done40===e.name;let act=sel?'<div class="frs-ok">✓ Evolução concluída</div>':done40?'':'<button class="frs-btn full" '+(lv>=40?'':'disabled')+' onclick="chooseClassEvo40(&quot;'+e.name+'&quot;)">'+(lv>=40?'Evoluir para '+e.name:'🔒 Requer nível 40')+'</button>';return evoCard({name:e.name,icon:e.icon,desc:e.desc,skills:e.skills,art:subclassArtHtml(e.name,'aparência',true,40),tag:sel?'EVOLUÍDA':'Nv.40',sel,lock:!sel&&lv<40,action:act,c:'150,120,255'})}).join('')+(e40.length===1?evoCard({name:'Nv. 80 e Nv. 120',icon:'🔒',desc:'As próximas evoluções continuarão a partir desta linhagem.',skills:[],tag:'EM BREVE',lock:true,action:''}):'')+'</div>';
 }else if(!chosen){html+='<div class="frs-empty">🔒 A Evolução Nv.40 é liberada depois de escolher a especialização.</div>'}
 tabEl().innerHTML=html+'</div>';
}

/* ---------- Loja ---------- */
const legacyShop=window.renderShop;
let shopCat='all';
const SHOP_CAT={heal:'cons',dungeonManaPotion:'cons',atk:'cons',def:'cons',exp:'cons',stone:'up',enchantProtection:'up',reroll:'up',petLimitSand:'up',skillReset:'esp',rename:'esp'};
const SHOP_C={heal:'255,90,110',dungeonManaPotion:'90,150,255',atk:'255,140,60',def:'90,200,255',exp:'180,120,255',stone:'95,211,208',enchantProtection:'130,200,255',reroll:'233,196,106',petLimitSand:'230,170,90',skillReset:'200,120,255',rename:'233,196,106'};
function renderShop(){
 injectCSS();if(P.crystals==null)P.crystals=100;normalizeRuneBag();normalizePets();
 const cats=[['all','Tudo'],['cons','🧪 Consumíveis'],['up','💠 Aprimoramento'],['esp','✨ Especiais'],['gem','💎 Gemas']];
 let html='<div class="frs">'+hero({kick:'✦ MERCADO DO REINO ✦',title:'Loja de Aventureiros',sub:'Poções, pedras e itens raros para a sua jornada.',extra:'<div class="frs-wallet"><div><b>'+GOLD+' '+fmt(Math.floor(P.gold))+'</b><small>Ouro</small></div><div><b>💎 '+fmt(P.crystals)+'</b><small>Cristais</small></div><div><b>🔷 '+fmt(P.stones)+'</b><small>Pedras</small></div><div><b>🎲 '+fmt(P.rerollOrbs)+'</b><small>Orbes</small></div></div>'});
 html=html.replace('<div class="frs-body">','<div class="frs-body" style="max-width:100%">');
 html+='<div class="frs-tabs">'+cats.map(([k,t])=>'<button class="'+(shopCat===k?'on':'')+'" onclick="FRMScreens.shopCat(\''+k+'\')">'+t+'</button>').join('')+'</div>';
 if(shopCat!=='gem'){
  const items=shop.map((x,i)=>[x,i]).filter(([x])=>shopCat==='all'||SHOP_CAT[x[3]]===shopCat);
  html+='<div class="frs-grid c3">'+items.map(([x,i])=>{const k=x[3],timed=timedConsumable(k),bought=timed?consumableBought(k):0,capped=timed&&bought>=10,crystal=x[4]==='crystal',poor=crystal?Number(P.crystals||0)<x[1]:P.gold<x[1];
   return '<div class="frs-card frs-item" style="--c:'+(SHOP_C[k]||'233,196,106')+'"><div class="pic">'+shopItemArt(shopImageFiles[k])+'</div><b>'+esc(x[0])+'</b><div class="ds">'+x[2]+'</div>'+(timed?'<div class="lim"><span>Compras hoje '+bought+'/10</span><div class="frs-bar"><i style="width:'+bought*10+'%"></i></div></div>':'')+'<button class="frs-btn full'+(poor?' off':'')+'" '+(capped?'disabled':'')+' onclick="buy('+i+')">'+(capped?'Limite diário':'<span class="'+(poor?'poor':'')+'">'+fmt(x[1])+'</span> '+(crystal?'💎':GOLD))+'</button></div>'}).join('')+'</div>';
 }
 if(shopCat==='all'||shopCat==='gem')html+=sec('💎 Loja de Gemas','escolha nível e quantidade')+'<div class="frs-gems">'+renderRuneShop()+'</div>';
 tabEl().innerHTML=html+'</div>';
}

/* ---------- Missões ---------- */
const legacyQuests=window.renderQuests;
function qCard(o){
 const pct=Math.min(100,o.p/o.goal*100),done=o.p>=o.goal;
 let right=o.claimed?'<span class="ck">✓</span>':done?'<button class="frs-btn" onclick="'+o.claim+'">Resgatar</button>':'<span class="ct">'+fmt(Math.min(o.p,o.goal))+'/'+fmt(o.goal)+'<small>'+Math.floor(pct)+'%</small></span>';
 return '<div class="frs-card frs-q'+(o.master?' master':'')+(o.claimed?' claimed':done?' done':'')+'"><span class="qi">'+o.icon+'</span><div class="tt"><b>'+esc(o.name)+'</b><p>'+esc(o.desc)+'</p><div class="frs-bar'+(done?' ok':'')+'"><i style="width:'+pct+'%"></i></div><div class="rw">🎁 '+o.reward+'</div></div>'+right+'</div>';
}
const QI={mob:'⚔️',boss:'💀',dungeon:'🏰',master:'🏆',pvp:'🤺',equip:'🛡️',gem:'💎',summon:'✨',divine:'🗼',world:'🌍',legend:'👑',stage:'🗺️'};
const qIcon=q=>QI[q.type]||'📜';
function sortQ(list){return list.slice().sort((a,b)=>a.rank-b.rank)}
function renderDailyQuests(){normalizeDailyQuests();return sortQ(activeDailyQuestDefs().map(q=>{const p=dailyQuestProgress(q),cl=P.dailyQuests.claimed.includes(q.id);return {rank:cl?2:p>=q.goal?0:1,h:qCard({icon:qIcon(q),name:q.name,desc:q.desc,p,goal:q.goal,claimed:cl,master:q.type==='master',reward:dailyRewardText(q.reward),claim:"claimDailyQuest('"+q.id+"')"})}})).map(x=>x.h).join('')}
function renderWeeklyQuests(){normalizeWeeklyQuests();return sortQ(weeklyQuestDefs.map(q=>{const p=weeklyQuestProgress(q),cl=P.weeklyQuests.claimed.includes(q.id);return {rank:cl?2:p>=q.goal?0:1,h:qCard({icon:qIcon(q),name:q.name,desc:q.desc,p,goal:q.goal,claimed:cl,master:q.type==='master',reward:dailyRewardText(q.reward),claim:"claimWeeklyQuest('"+q.id+"')"})}})).map(x=>x.h).join('')}
function renderSpecialQuests(){normalizeSpecialQuests();return sec('🌟 Conquistas especiais','longo prazo')+specialQuestDefs.map(q=>{const p=specialQuestProgress(q);return qCard({icon:qIcon(q),name:q.name,desc:q.desc,p,goal:q.goal,claimed:P.claimedSpecialQuests.includes(q.id),master:q.type==='legend',reward:specialRewardText(q.reward),claim:"claimSpecialQuest('"+q.id+"')"})}).join('')}
function renderStageQuests(){normalizeStageQuests();const t=P.stageQuests.tier,s=t*20+1,e=(t+1)*20;return sec('🗺️ Estágios '+s+'–'+e,'10 missões')+buildStageQuestSet(t).map(q=>{const p=stageQuestProgress(q);return qCard({icon:'🗺️',name:q.name,desc:q.desc,p,goal:q.goal,claimed:P.stageQuests.claimed.includes(q.id),reward:stageQuestRewardText(q.reward),claim:"claimStageQuest('"+q.id+"')"})}).join('')}
function activity(period){
 const daily=period==='daily',state=daily?P.dailyQuests:P.weeklyQuests,defs=daily?activeDailyQuestDefs():weeklyQuestDefs;
 state.chests=Array.isArray(state.chests)?state.chests:[];
 const total=defs.filter(q=>state.claimed.includes(q.id)).length,goals=daily?[2,4,6,8]:[2,4];
 return '<div class="frs-card frs-act"><div class="frs-ring" style="--p:'+Math.round(total/defs.length*100)+'"><div><span><b>'+total+'</b><small>/'+defs.length+' PONTOS</small></span></div></div><div class="frs-chests" style="--n:'+goals.length+'">'+goals.map((g,i)=>{const op=state.chests.includes(g),rd=total>=g&&!op,amt=daily?'💎 50':'🪙 '+fmt(Math.round(Math.max(1,Number(P.level)||1)*(i===0?500:1200)));return '<button class="frs-chest '+(op?'done':rd?'ready':'')+'" '+(rd?'onclick="claimQuestChest(\''+period+'\','+g+')"':'disabled')+'><span class="ic">'+(op?'📭':'🎁')+'</span>'+g+' pts<br>'+(op?'Aberto':amt)+'</button>'}).join('')+'</div></div>';
}
function resetText(period){
 try{if(period==='daily'){const pr=dailyQuestDay().split('-').map(Number),left=Math.max(0,Date.UTC(pr[0],pr[1]-1,pr[2]+1,3)-Date.now());return 'Renova em '+Math.floor(left/3600000)+'h '+Math.floor(left%3600000/60000)+'min'}return 'Renova toda segunda-feira'}catch(e){return ''}
}
function pendingCount(period){
 try{if(period==='daily')return activeDailyQuestDefs().some(q=>!P.dailyQuests.claimed.includes(q.id)&&dailyQuestProgress(q)>=q.goal);
  if(period==='weekly')return weeklyQuestDefs.some(q=>!P.weeklyQuests.claimed.includes(q.id)&&weeklyQuestProgress(q)>=q.goal);
  return specialQuestDefs.some(q=>!P.claimedSpecialQuests.includes(q.id)&&specialQuestProgress(q)>=q.goal)}catch(e){return false}
}
function renderQuests(){
 injectCSS();normalizeTitles();normalizeDailyQuests();normalizeConsumables();normalizeStageQuests();autoClaimQuestRewards();
 const t=rmQuestTab,tabs=[['daily','☀️ Diárias'],['weekly','🗓️ Semanais'],['achievements','🏆 Conquistas']];
 const hg=Number(P.consumables.stock.exp||0);
 let html='<div class="frs">'+hero({kick:'✦ QUADRO DE MISSÕES ✦',title:'Missões',sub:t==='achievements'?'Desafios de longo prazo da sua jornada.':(t==='daily'?'Oito missões sorteadas por dia. ':'Missões da semana. ')+resetText(t),extra:'<div class="frs-chips"><span class="frs-chip g">⏳ '+hg+' Ampulheta'+(hg===1?'':'s')+'</span>'+(hg?'<button class="frs-btn" style="padding:4px 10px;font-size:11px" onclick="useExpHourglass()">Usar +50% EXP</button>':'')+'</div>',art:'<span style="font-size:96px;line-height:1;opacity:.85;align-self:center">📜</span>'});
 html+='<div class="frs-qtabs">'+tabs.map(([k,l])=>'<button class="'+(t===k?'on':'')+'" onclick="rmQuestTab=\''+k+'\';renderQuests()">'+l+(pendingCount(k)&&t!==k?'<i></i>':'')+'</button>').join('')+'</div>';
 if(t==='daily')html+=activity('daily')+sec('☀️ Missões diárias')+renderDailyQuests();
 else if(t==='weekly')html+=activity('weekly')+sec('🗓️ Missões semanais')+renderWeeklyQuests();
 else html+=renderStageQuests()+renderSpecialQuests();
 tabEl().innerHTML=html+'</div>';
}

/* ---------- Guilda ---------- */
const legacyGuild=window.renderGuild;
const legacyBag=window.renderBag;
async function renderGuild(){
 injectCSS();
 const r=await legacyGuild.apply(this,arguments);
 try{
  const tab=tabEl(),name=tab.querySelector('#guildName');
  if(name&&!tab.querySelector('.frs')){
   const rows=[...tab.querySelectorAll('.item')].filter(x=>x.querySelector('[onclick^="joinGuild"]')).map(x=>({t:x.querySelector('b')?.textContent||'',m:x.querySelector('div')?.textContent||'',on:x.querySelector('button').getAttribute('onclick')}));
   let html='<div class="frs">'+hero({kick:'✦ SALÃO DAS GUILDAS ✦',title:'Guildas do Reino',sub:'Una-se a outros heróis: Dungeon da Guilda, boss compartilhado e bônus de grupo.',art:'<span style="font-size:96px;line-height:1;opacity:.85;align-self:center">🛡️</span>'});
   html+=sec('⚜️ Fundar uma guilda')+'<div class="frs-card frs-gform"><div class="two"><input id="guildName" placeholder="Nome da guilda" maxlength="24"><input id="guildTag" placeholder="TAG" maxlength="5"></div><div class="frs-muted" style="margin:-2px 0 10px">Nome: 3–24 caracteres · TAG: 2–5 caracteres</div><button class="frs-btn full" onclick="createGuild()">Criar Guilda</button></div>';
   html+=sec('🏆 Ranking de Guildas',rows.length+' guildas');
   html+=rows.length?'<div class="frs-rank">'+rows.map(g=>{const m=g.t.match(/^#(\d+)\s*(.*)$/)||[0,'',g.t];return '<div class="frs-rrow"><span class="n">#'+esc(m[1])+'</span><span class="t"><b>'+esc(m[2])+'</b><small>'+esc(g.m)+'</small></span><button class="frs-btn" style="padding:7px 12px" onclick="'+esc(g.on)+'">Entrar</button></div>'}).join('')+'</div>':'<div class="frs-empty">Nenhuma guilda criada ainda. Seja o primeiro líder!</div>';
   tab.innerHTML=html+'</div>';
  }
 }catch(e){console.warn('screensUi guild:',e)}
 return r;
}



/* ---------- Mochila ---------- */
const BAG_CSS=`
#tab .frs-bag{gap:12px}
.frs-cap{margin-top:10px;max-width:240px}.frs-cap .frs-muted{display:flex;justify-content:space-between;margin-bottom:4px}
.frs-btabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:rgba(6,11,25,.6);padding:5px;border-radius:14px;border:1px solid var(--ln)}
.frs-btabs button{border:0;border-radius:10px;padding:9px;font:800 12.5px 'Nunito Sans';color:var(--mut);background:transparent;cursor:pointer}
.frs-btabs button.on{color:#1c1203;background:linear-gradient(180deg,#f6d886,#d9a743)}
.frs-eq{display:grid;grid-template-columns:repeat(5,minmax(0,92px));justify-content:center;gap:8px;width:100%;max-width:100%;overflow:hidden;padding-bottom:16px}
.frs-eqs{min-width:0;width:100%;height:auto;box-sizing:border-box}
.frs-eqs img{position:absolute;left:11%;top:11%;max-width:78%!important;max-height:78%!important;width:78%!important;height:78%!important;margin:0!important}
.frs-eqs{aspect-ratio:1/1;min-height:0}
.frs-eqs{position:relative;aspect-ratio:1;border-radius:12px;display:grid;place-items:center;cursor:pointer;border:1.5px solid rgb(var(--rc));background:radial-gradient(circle at 50% 40%,rgba(var(--rc),.35),#0a0e22 72%);box-shadow:0 0 12px rgba(var(--rc),.35)}
.frs-eqs.empty{border-style:dashed;--rc:70,90,130;box-shadow:none;background:rgba(6,11,25,.5)}
.frs-eqs img{width:78%;height:78%;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,.6))}
.frs-eqs .lb{position:absolute;bottom:-14px;left:0;right:0;text-align:center;font:700 8.5px Cinzel,serif;letter-spacing:.08em;color:var(--mut)}
.frs-eqs .em{font-size:20px;opacity:.5}
.frs-eqs .en,.frs-tile .en{position:absolute;top:3px;right:5px;font:900 10.5px 'Nunito Sans';color:#fff;text-shadow:0 1px 3px #000}
.frs-bar2{display:flex;gap:6px;align-items:center}
.frs-bar2 .frs-tabs{flex:1}
.frs-bar2 select{flex:0 0 auto;padding:7px 8px;border-radius:10px;background:#0a1226;color:#e8eefc;border:1px solid var(--ln);font:700 12px 'Nunito Sans'}
.frs-bgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
@media(min-width:560px){.frs-bgrid{grid-template-columns:repeat(6,minmax(0,1fr))}}
.frs-tile{position:relative;aspect-ratio:1/1.12;border-radius:12px;padding:0;cursor:pointer;overflow:hidden;border:1.5px solid rgb(var(--rc));background:radial-gradient(circle at 50% 38%,rgba(var(--rc),.4),#0a0e22 70%);box-shadow:inset 0 0 14px rgba(var(--rc),.25),0 0 10px rgba(var(--rc),.25);display:flex;flex-direction:column;align-items:center;justify-content:center}
.frs-tile img{width:80%;height:72%;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,.6))}
.frs-tile .rn{position:absolute;left:0;right:0;bottom:0;padding:2px 0 3px;font:800 9px 'Nunito Sans';text-transform:uppercase;letter-spacing:.06em;color:#fff;background:linear-gradient(0deg,rgba(var(--rc),.75),rgba(var(--rc),0))}
.frs-tile .up{position:absolute;top:3px;left:4px;font:900 13px 'Nunito Sans';color:#4ade80;text-shadow:0 0 6px rgba(74,222,128,.8),0 1px 2px #000}
.frs-tile .lk{position:absolute;top:3px;left:4px;font-size:12px;filter:drop-shadow(0 1px 2px #000)}
.frs-tile.locked img{filter:grayscale(.6) brightness(.65)}
.frs-tile.hi{animation:frsHi 2.6s ease-in-out infinite}
@keyframes frsHi{50%{box-shadow:inset 0 0 18px rgba(var(--rc),.45),0 0 18px rgba(var(--rc),.6)}}
.frs-legend{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--mut)}

.frs-bag .rm-bag-tools{padding:0!important;overflow:hidden}
.frs-bag .rm-bag-tools>summary{padding:13px 14px!important;font:800 14px 'Nunito Sans'!important;color:#f6d886!important;cursor:pointer;list-style:none}
.frs-bag .rm-loot-panel{margin:0 10px 10px!important;padding:12px!important;border-radius:14px!important;border:1px solid rgba(233,196,106,.2)!important;background:rgba(6,11,25,.55)!important}
.frs-bag .rm-loot-title{font:700 15px Cinzel,serif!important;color:#f6d886!important;margin-bottom:4px!important}
.frs-bag .rm-loot-panel>p,.frs-bag .rm-loot-other>p{font-size:11.5px!important;color:#9fb0cf!important;margin:0 0 10px!important;line-height:1.35}
.frs-bag .rm-loot-head{display:grid!important;grid-template-columns:minmax(0,1fr) repeat(3,58px)!important;gap:6px!important;font:800 10px 'Nunito Sans'!important;color:#9fb0cf!important;letter-spacing:.04em;padding:0 2px 6px!important;border-bottom:1px solid rgba(255,255,255,.08)}
.frs-bag .rm-loot-head span:not(:first-child){text-align:center}
.frs-bag .rm-loot-row{display:grid!important;grid-template-columns:minmax(0,1fr) repeat(3,58px)!important;gap:6px!important;align-items:center!important;padding:6px 2px!important;border-bottom:1px solid rgba(255,255,255,.05)!important}
.frs-bag .rm-loot-row b{font-size:13.5px!important}
.frs-bag .rm-loot-choice{height:32px!important;min-width:0!important;padding:0!important;border-radius:10px!important;border:1px solid rgba(255,255,255,.1)!important;background:rgba(255,255,255,.03)!important;color:#4b5b7c!important;font-size:12px!important}
.frs-bag .rm-loot-choice.active{border-color:#f6d886!important;background:linear-gradient(180deg,rgba(246,216,134,.3),rgba(217,167,67,.18))!important;color:#f6d886!important;box-shadow:0 0 10px rgba(246,216,134,.3)!important}
.frs-bag .rm-loot-other{margin-top:12px;padding-top:10px;border-top:1px dashed rgba(233,196,106,.25)}
.frs-bag .rm-loot-subtitle{font:800 13px 'Nunito Sans';color:#f6d886;margin-bottom:3px}
.frs-bag .rm-loot-chips{display:flex;flex-wrap:wrap;gap:6px}
.frs-bag .rm-loot-chip{padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);font:800 12px 'Nunito Sans';cursor:pointer;opacity:.75}
.frs-bag .rm-loot-chip.active{opacity:1;border-color:currentColor;background:rgba(255,255,255,.08);box-shadow:0 0 10px rgba(255,255,255,.08) inset}
.frs-bag .rm-loot-bulk{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:10px!important;margin:6px 0!important;font-size:13px!important}
.frs-bag .rm-loot-bulk select{min-width:150px;padding:8px 10px!important;border-radius:10px!important;background:#0a1226!important;color:#fff!important;border:1px solid rgba(233,196,106,.35)!important;font:700 13px 'Nunito Sans'!important}
.frs-bag .rm-loot-preview{margin:8px 0 10px!important;padding:8px 10px!important;border-radius:10px!important;background:rgba(233,196,106,.08)!important;color:#f6d886!important;font:800 12.5px 'Nunito Sans'!important;text-align:center}
.frs-bag .rm-loot-bulk-actions{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important}
.frs-bag .rm-loot-bulk-actions button{height:44px!important;border-radius:12px!important;font:800 13px 'Nunito Sans'!important;border:0!important;color:#1c1203!important;background:linear-gradient(180deg,#f6d886,#d9a743)!important;box-shadow:0 3px 0 #8a6420!important}
.frs-bag .rm-loot-bulk-actions button+button{color:#fff!important;background:linear-gradient(180deg,#ff7a6b,#c0303a)!important;box-shadow:0 3px 0 #7a1820!important}
.frs-bag .rm-bag-tools{border-radius:14px!important;border:1px solid var(--ln)!important;background:linear-gradient(170deg,var(--n2),var(--n1))!important}
`;
const RAR_RGB=['209,213,219','74,222,128','96,165,250','168,85,247','250,204,21','251,146,60','239,68,68'];
const SLOTS=[['Arma','⚔️'],['Armadura','🥋'],['Elmo','⛑️'],['Botas','👢'],['Anel','💍']];
let bagFilter='all',bagSort='rar';
function rarIdx(x){try{const i=rar.findIndex(z=>z[0]===x.rar||z[1]===x.rar);return i<0?0:i}catch(e){return 0}}
function rarName(x){try{return rar[rarIdx(x)][0]}catch(e){return x.rar||''}}
const pow=x=>{try{return x?Number(itemPower(x))||0:0}catch(e){return 0}};
function slotOf(x){try{return normalizeSlot(x.type)}catch(e){return x.type}}
function canUse(x){try{return classCanUseItem(x)}catch(e){return true}}
function renderBag(){
 injectCSS();
 if(!document.getElementById('frsBagCSS')){const st=document.createElement('style');st.id='frsBagCSS';st.textContent=BAG_CSS;document.body.appendChild(st)}
 legacyBag.apply(this,arguments);                      // mantém filtros automáticos, ações em massa e a aba de Pets
 const tab=tabEl(),tools=tab.querySelector('.rm-bag-tools'),pets=bagView==='pets';
 const petHtml=pets?[...tab.children].slice(2).map(n=>n.outerHTML).join(''):'';
 const bag=Array.isArray(P.bag)?P.bag:[],cap=typeof BAG_LIMIT!=='undefined'?BAG_LIMIT:60,full=bag.length/cap;
 let html='<div class="frs frs-bag">'+hero({kick:'✦ ARSENAL DO HERÓI ✦',title:'Mochila',sub:'Toque em um item para ver atributos, comparar e equipar.',art:'<span style="font-size:92px;line-height:1;opacity:.85;align-self:center">🎒</span>',extra:'<div class="frs-cap"><div class="frs-muted"><span>Espaço</span><b style="color:'+(full>=.9?'#ff8a8a':'#fff')+'">'+bag.length+'/'+cap+'</b></div><div class="frs-bar'+(full>=.9?'':' ok')+'"><i style="width:'+Math.min(100,full*100)+'%'+(full>=.9?';background:linear-gradient(90deg,#c0303a,#ff6b6b)':'')+'"></i></div></div><div class="frs-chips"><span class="frs-chip">🩸 '+fmt(P.abyssStones||0)+' Pedra Abissal</span><span class="frs-chip g">🐾 '+(Array.isArray(P.pets)?P.pets.length:0)+' Pets</span></div>'});
 html+='<div class="frs-btabs"><button class="'+(pets?'':'on')+'" onclick="setBagView(\'inventory\')">🎒 Inventário</button><button class="'+(pets?'on':'')+'" onclick="setBagView(\'pets\')">🐾 Pets</button></div>';
 if(pets){tab.innerHTML=html+'<div>'+petHtml+'</div></div>';return}
 html+=sec('🛡️ Equipados','toque para ver')+'<div class="frs-eq">'+SLOTS.map(([sl,ic])=>{const x=P.equip&&P.equip[sl];if(!x)return '<div class="frs-eqs empty" title="'+sl+'"><span class="em">'+ic+'</span><span class="lb">'+sl.toUpperCase()+'</span></div>';const a=equipArtPath(x);return '<div class="frs-eqs" style="--rc:'+RAR_RGB[rarIdx(x)]+'" onclick="showEquippedItemDetail(\''+sl+'\')" title="'+esc(x.name)+'">'+(a?'<img src="'+esc(a)+'" alt="">':'<span>'+ic+'</span>')+(Number(x.enchant||0)>0?'<span class="en">+'+Number(x.enchant)+'</span>':'')+'<span class="lb">'+sl.toUpperCase()+'</span></div>'}).join('')+'</div>';
 const filters=[['all','Todos']].concat(SLOTS.map(([s,i])=>[s,i+' '+s]));
 html+=sec('🎒 Inventário',bag.length+' itens')+'<div class="frs-bar2"><div class="frs-tabs">'+filters.map(([k,t])=>'<button class="'+(bagFilter===k?'on':'')+'" onclick="FRMScreens.bagFilter(\''+k+'\')">'+t+'</button>').join('')+'</div><select aria-label="Ordenar" onchange="FRMScreens.bagSort(this.value)">'+[['rar','Raridade'],['pow','Poder'],['new','Recentes']].map(([k,t])=>'<option value="'+k+'" '+(bagSort===k?'selected':'')+'>'+t+'</option>').join('')+'</select></div>';
 let list=bag.map((x,i)=>({x,i})).filter(o=>bagFilter==='all'||slotOf(o.x)===bagFilter);
 if(bagSort==='rar')list.sort((a,b)=>rarIdx(b.x)-rarIdx(a.x)||pow(b.x)-pow(a.x));else if(bagSort==='pow')list.sort((a,b)=>pow(b.x)-pow(a.x));else list.reverse();
 html+=list.length?'<div class="frs-bgrid">'+list.map(({x,i})=>{const ok=canUse(x),cur=P.equip&&P.equip[slotOf(x)],better=ok&&Number(P.level||1)>=Number(x.reqLevel||0)&&pow(x)>pow(cur),ri=rarIdx(x),a=equipArtPath(x);return '<button type="button" class="frs-tile'+(ok?'':' locked')+(ri>=4?' hi':'')+'" style="--rc:'+RAR_RGB[ri]+'" onclick="openEquipArtDetail(\'bag\',\''+i+'\')" aria-label="Ver '+esc(x.name)+'">'+(a?'<img src="'+esc(a)+'" alt="" loading="lazy" onerror="this.style.display=\'none\'">':'<span style="font-size:26px">⚔️</span>')+(ok?(better?'<span class="up" title="Melhor que o equipado">▲</span>':''):'<span class="lk" title="Classe: '+esc(x.classTarget)+'">🔒</span>')+(Number(x.enchant||0)>0?'<span class="en">+'+Number(x.enchant)+'</span>':'')+'<span class="rn">'+esc(rarName(x))+'</span></button>'}).join('')+'</div>':'<div class="frs-empty">'+(bag.length?'Nenhum item neste filtro.':'Nenhum item no inventário.')+'</div>';
 html+='<div class="frs-legend"><span><b style="color:#4ade80">▲</b> melhor que o equipado</span><span>🔒 outra classe</span></div>';
 tab.innerHTML=html+'<div id="frsBagTools"></div></div>';
 if(tools){document.getElementById('frsBagTools').replaceWith(tools);try{updateLootBulkPreview()}catch(e){}}
}


/* ---------- Dungeons ---------- */
const DG_CSS=`
.frs-dg .dungeonCard{border-radius:14px!important;border:1px solid var(--ln)!important;background:linear-gradient(170deg,var(--n2),var(--n1))!important;padding:12px!important;margin:0!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)!important}
.frs-dg .dungeonCard p{margin:6px 0!important;font-size:12.5px;color:var(--mut)}
.frs-dg .smallbtn{border-radius:10px!important}
.frs-dg .smallbtn.good{border:0!important;color:#1c1203!important;background:linear-gradient(180deg,#f6d886,#d9a743)!important;box-shadow:0 3px 0 #8a6420!important;font-weight:800!important}
.frs-dgc{position:relative;overflow:hidden;border-radius:16px;border:1px solid rgba(var(--c),.55);min-height:158px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;background:linear-gradient(90deg,rgba(7,12,28,.96) 30%,rgba(7,12,28,.55) 62%,rgba(7,12,28,.2)),var(--bg,linear-gradient(160deg,#1a2a52,#0a1226)) center/cover no-repeat;box-shadow:0 8px 24px rgba(0,0,0,.35),inset 0 0 40px rgba(var(--c),.12)}
.frs-dgc:after{content:'';position:absolute;inset:auto 0 0 0;height:3px;background:linear-gradient(90deg,rgba(var(--c),.9),transparent)}
.frs-dgc .art{position:absolute;right:-4px;bottom:0;height:100%;width:46%;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;contain:size}
.frs-dgc .art img{max-height:100%;max-width:100%;object-fit:contain;filter:drop-shadow(0 6px 16px rgba(0,0,0,.7)) drop-shadow(0 0 14px rgba(var(--c),.45))}
.frs-dgc .art .em{font-size:72px;align-self:center;opacity:.85}
.frs-dgc .tx{position:relative;z-index:1;max-width:62%}
.frs-dgc .k{font:700 9.5px Cinzel,serif;letter-spacing:.2em;color:rgb(var(--c))}
.frs-dgc h3{font:700 17px Cinzel,serif!important;color:#fff;margin:4px 0 6px!important;text-shadow:0 2px 8px #000}
.frs-dgc p{margin:0;font-size:12px;color:#c9d4ee;line-height:1.35;text-shadow:0 1px 4px #000}
.frs-dgc .frs-chips{margin-top:8px}
.frs-dgc .act{position:relative;z-index:1;display:flex;gap:6px;flex-wrap:wrap}
.frs-dgc .frs-btn{padding:8px 14px}
.frs-dgc .frs-btn.ghost{background:rgba(7,12,28,.85);backdrop-filter:none}
.frs-dgc .act{z-index:2}
.frs-dgc.lock{filter:saturate(.35)}
.frs-dgc.lock .art img{filter:grayscale(.8) brightness(.55)}
.frs-dgc .lk{position:absolute;top:10px;right:10px;z-index:2}
.frs-dglist{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:760px){.frs-dglist{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
const legacyDungeon=window.renderDungeon;
const url=u=>{try{return encodeURI(decodeURI(String(u)))}catch(e){return encodeURI(String(u))}};
function dgCard(o){
 return '<div class="frs-dgc'+(o.lock?' lock':'')+'" style="--c:'+(o.c||'233,196,106')+(o.bg?';--bg:url(\''+url(o.bg)+'\')':'')+'">'+
  '<div class="art">'+(o.art?'<img src="'+esc(url(o.art))+'" alt="" loading="lazy" onerror="this.outerHTML=\'<span class=em>'+(o.icon||'🏰')+'</span>\'">':'<span class="em">'+(o.icon||'🏰')+'</span>')+'</div>'+
  (o.tag?'<span class="frs-chip lk '+(o.lock?'':'g')+'">'+o.tag+'</span>':'')+
  '<div class="tx"><div class="k">'+o.kick+'</div><h3>'+esc(o.name)+'</h3>'+(o.desc?'<p>'+o.desc+'</p>':'')+(o.chips?'<div class="frs-chips">'+o.chips.map(c=>'<span class="frs-chip">'+c+'</span>').join('')+'</div>':'')+'</div>'+
  '<div class="act">'+o.act+'</div></div>';
}
async function renderDungeon(){
 const r=await legacyDungeon.apply(this,arguments);
 if(typeof coopDungeonViewing!=='undefined'&&coopDungeonViewing)return r;
 injectCSS();
 if(!document.getElementById('frsDgCSS')){const st=document.createElement('style');st.id='frsDgCSS';st.textContent=DG_CSS;document.body.appendChild(st)}
 const tab=tabEl(),first=tab.querySelector('.dungeonCard');
 const coop=first&&!/Torre Divina|Santuário|Câmara/.test(first.textContent)?first:null;
 const lv=Number(P.level||1),unlocked=lv>=20,A=typeof RM_DG_ART!=='undefined'?RM_DG_ART:{},weekend=typeof weekendMultiplier==='function'&&weekendMultiplier()===2;
 const petLeft=lv>=30?petDungeonEntriesLeft():0,expLeft=lv>=50?expDungeonEntriesLeft():0;
 let html='<div class="frs frs-dg">'+hero({kick:'✦ PORTAL DAS DUNGEONS ✦',title:'Dungeons',sub:unlocked?'Enfrente chefes sozinho ou com até 4 jogadores.':'🔒 Dungeons de chefe liberam no nível 20 (você está no '+lv+').',art:A[0]&&A[0].art?'<img src="'+esc(A[0].art)+'" alt="">':'',c:'239,68,68',extra:'<div class="frs-chips"><span class="frs-chip g">⚔️ Nv. 20+</span><span class="frs-chip">👥 Até 4 jogadores</span>'+(weekend?'<span class="frs-chip" style="color:#7ee2a8">✨ Evento 2× ativo</span>':'')+'</div>'});
 html+=sec('👥 Grupo')+'<div id="frsDgCoop"></div>';
 html+=sec('✦ Modos especiais')+'<div class="frs-dglist">';
 html+=dgCard({kick:'DESAFIO INFINITO',name:'Torre Divina',desc:'Suba andar por andar e ganhe recompensas das deusas.',art:typeof gdArt==='function'?gdArt('torre divina'):'',c:'216,182,106',chips:['🗼 Andar '+(typeof divineFloor==='function'?divineFloor():1),'Nv. 60'],act:'<button class="frs-btn" onclick="showTab(\'divineTower\')">Acessar Torre</button><button class="frs-btn ghost" onclick="divineRewards()">🎁 Recompensas</button>'});
 html+=dgCard({kick:'DG DOS PETS',name:'Santuário das Feras',desc:'Derrote o Guardião Primordial e ganhe 🥚 Essência de Invocação (20% de chance de +1).',art:dungeonBosses[4]&&dungeonBosses[4].image,bg:A[4]&&A[4].bg,c:'56,189,248',lock:lv<30,tag:lv>=30?petLeft+'/4 hoje':'🔒 Nv. 30',act:'<button class="frs-btn" '+(lv>=30&&petLeft?'':'disabled')+' onclick="startPetDungeon()">'+(lv>=30?(petLeft?'🐾 Entrar':'Sem entradas hoje'):'🔒 Desbloqueia no Nv. 30')+'</button>'});
 html+=dgCard({kick:'DG DE EXP',name:'Câmara da Ascensão',desc:lv>=50?'Próxima entrada: <b style="color:#fff">'+expDungeonBasePercent()+'% de nível</b>. Grupo de amigos +50% • mesma Guilda +100%.':'Muita EXP por entrada. Grupo de amigos +50% • mesma Guilda +100%.',art:dungeonBosses[3]&&dungeonBosses[3].image,bg:A[3]&&A[3].bg,c:'139,92,246',lock:lv<50,tag:lv>=50?expLeft+'/4 hoje':'🔒 Nv. 50',act:lv>=50?'<button class="frs-btn" '+(expLeft?'':'disabled')+' onclick="startExpDungeonSolo()">⚔️ Solo</button><button class="frs-btn ghost" '+(expLeft?'':'disabled')+' onclick="startExpDungeonGroup()">👥 Em grupo</button>':'<button class="frs-btn" disabled>🔒 Desbloqueia no Nv. 50</button>'});
 html+='</div>'+sec('💀 Chefes','5 fases cada')+'<div class="frs-dglist">';
 html+=dungeonBosses.map((b,i)=>({b,i})).filter(o=>!o.b.expDungeon&&!o.b.petDungeon).map(({b,i})=>{const ok=unlocked&&lv>=b.level,a=A[i]||{};return dgCard({kick:'CHEFE • NV. '+b.level+'+',name:b.name,art:b.image||a.art,bg:a.bg,icon:b.icon,c:a.color||'239,68,68',lock:!ok,tag:ok?'':'🔒 Nv. '+b.level,chips:['⚔️ Poder '+b.atk,'🎁 '+fmt(b.reward)+' ouro','💎 '+b.stones+' pedras'],act:'<button class="frs-btn'+(ok?' red':'')+'" '+(ok?'':'disabled')+' onclick="startCoopDungeon('+i+')">'+(ok?'⚔️ Iniciar / Entrar':'🔒 Bloqueado')+'</button>'})}).join('');
 tab.innerHTML=html+'</div></div>';
 const slot=document.getElementById('frsDgCoop');
 if(coop)slot.replaceWith(coop);else slot.outerHTML='<div class="frs-empty">Entre na sua conta online para jogar em grupo.</div>';
 return r;
}

/* ---------- Chat Mundial: retrato com moldura ---------- */
const CHAT_CSS=`
#worldChatList.frs-chat{display:flex;flex-direction:column;gap:8px;padding:10px!important}
.frs-cm{display:grid;grid-template-columns:52px 1fr;gap:10px;align-items:start}
.frs-cm .pf{width:52px;height:52px;display:grid;place-items:center;cursor:pointer}
.frs-cm .pf .rmPortrait{--portrait-size:46px!important}
.frs-cm .ph{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,#2a3b6b,#0b1430);border:2px solid rgba(233,196,106,.45);font:800 18px Cinzel,serif;color:#e9c46a}
.frs-cm .bb{min-width:0;padding:8px 11px;border-radius:4px 14px 14px 14px;background:linear-gradient(170deg,#16244a,#0e1830);border:1px solid rgba(255,255,255,.07)}
.frs-cm.me .bb{background:linear-gradient(170deg,#24305a,#141f3f);border-color:rgba(127,178,255,.3)}
.frs-cm.adm .bb{border-color:rgba(233,196,106,.5);background:linear-gradient(170deg,#2a2412,#111a33)}
.frs-cm .hd{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin-bottom:2px}
.frs-cm .nm{font-weight:800;font-size:13.5px;color:#cfe0ff;cursor:pointer}
.frs-cm.adm .nm{color:#f6d886}
.frs-cm .mt{font-size:10.5px;color:#8a9bbb}
.frs-cm .tx{font-size:14px;color:#eef3ff;word-wrap:break-word;overflow-wrap:anywhere;line-height:1.35}
.frs-cm .del{margin-top:6px;padding:3px 10px!important;font-size:11px!important}
`;
let chatShown=[],chatCols=true;
function chatAvatar(a){if(!a||typeof a!=='object')return null;const o={};['skin','hair','hairStyle','eyes','face','brow','accent'].forEach(k=>{const n=Number(a[k]);if(Number.isFinite(n))o[k]=Math.max(0,Math.min(20,Math.floor(n)))});return o}
const BASE=['Guerreiro','Mago','Arqueiro','Assassino'];
function chatPortrait(m){
 const name=String(m.character_name||'Herói');
 if(!BASE.includes(m.class_name)||typeof window.rmPortraitHtml!=='function')return '<span class="ph">'+esc(name.charAt(0).toUpperCase())+'</span>';
 try{return rmPortraitHtml({cls:m.class_name,avatar:chatAvatar(m.avatar)},{size:46,frame:m.frame_id||'iniciante'})}catch(e){return '<span class="ph">'+esc(name.charAt(0))+'</span>'}
}
function chatRow(m){
 const when=new Date(m.created_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),name=String(m.character_name||'Herói'),q=esc(name).replaceAll("'","&#39;"),open="openPlayerMenu('"+esc(m.user_id)+"','"+q+"')";
 const me=typeof onlineUser!=='undefined'&&onlineUser&&m.user_id===onlineUser.id;
 const d=document.createElement('div');d.className='frs-cm'+(m.is_admin?' adm':'')+(me?' me':'');d.dataset.id=m.id;
 d.innerHTML='<div class="pf" onclick="'+open+'">'+chatPortrait(m)+'</div><div class="bb"><div class="hd"><span class="nm" onclick="'+open+'">'+(m.is_admin?'👑 ADM ':'')+esc(name)+'</span><span class="mt">Nv.'+(Number(m.level)||1)+' • '+when+'</span></div><div class="tx">'+esc(m.message||'')+'</div>'+(typeof isAdmin!=='undefined'&&isAdmin?'<button class="smallbtn danger del" onclick="adminDeleteChat(\''+esc(m.id)+'\')">Apagar</button>':'')+'</div>';
 return d;
}
function chatShell(){
 if(!document.getElementById('frsChatCSS')){const st=document.createElement('style');st.id='frsChatCSS';st.textContent=CHAT_CSS;document.body.appendChild(st)}
 tabEl().innerHTML='<div class="sectionTitle">💬 Chat</div><div class="chatModeTabs"><button class="smallbtn good" onclick="renderWorldChat()">🌐 Mundial</button><button class="smallbtn" onclick="renderWhisperHub()">🤫 Sussurros</button></div><div style="color:var(--muted)">Converse com jogadores conectados. Máximo de 180 caracteres.</div><div id="worldChatList" class="chatList frs-chat"></div><div class="chatComposer"><input id="worldChatInput" maxlength="180" autocomplete="off" placeholder="Digite sua mensagem..." onkeydown="if(event.key===\'Enter\')sendWorldChat()"><button class="primary" onclick="sendWorldChat()">Enviar</button></div>';
 chatShown=[];return document.getElementById('worldChatList');
}
async function refreshWorldChat(){
 if(!sb||!onlineUser)return;
 const base='id,user_id,character_name,level,message,is_admin,created_at';
 let res=chatCols?await sb.from('world_chat').select(base+',class_name,avatar,frame_id').order('created_at',{ascending:false}).limit(60):null;
 if(!res||res.error){if(res&&res.error)chatCols=false;res=await sb.from('world_chat').select(base).order('created_at',{ascending:false}).limit(60)}
 let box=document.getElementById('worldChatList');
 if(res.error){if(box)box.innerHTML='<div class="item">Chat aguardando a configuração do banco de dados.</div>';return}
 if(!box||!box.classList.contains('frs-chat'))box=chatShell();
 const rows=(res.data||[]).reverse(),ids=rows.map(m=>m.id);
 /* só mexe no DOM quando a lista muda: as molduras animadas não são recriadas a cada 2,5 s */
 if(ids.join()===chatShown.join())return;
 const near=box.scrollHeight-box.scrollTop-box.clientHeight<80,keep=new Set(ids);
 box.querySelectorAll('.frs-cm').forEach(n=>{if(!keep.has(n.dataset.id))n.remove()});
 box.querySelector('.sub')?.remove();
 const have=new Set([...box.querySelectorAll('.frs-cm')].map(n=>n.dataset.id));
 rows.forEach(m=>{if(!have.has(m.id))box.appendChild(chatRow(m))});
 if(!rows.length)box.innerHTML='<div class="sub">Ainda não há mensagens.</div>';
 chatShown=ids;
 if(near||!have.size)box.scrollTop=box.scrollHeight;
}
async function sendWorldChat(){
 const inp=document.getElementById('worldChatInput');if(!inp||!P)return;const message=inp.value.trim();if(!message)return;if(message.length>180)return toast('Mensagem muito longa.');
 const row={user_id:onlineUser.id,character_name:P.name||P.cls,level:P.level||1,message,is_admin:isAdmin};
 let error;
 if(chatCols){({error}=await sb.from('world_chat').insert(Object.assign({},row,{class_name:P.cls,avatar:chatAvatar(P.avatar)||null,char_slot:Number(typeof activeCharacterSlot!=='undefined'?activeCharacterSlot:1)||1,frame_id:P.adminPortraitEnabled&&isAdmin?'adm-exclusivo':null})));
  if(error&&/column|schema cache/i.test(error.message||'')){chatCols=false;({error}=await sb.from('world_chat').insert(row))}}
 else ({error}=await sb.from('world_chat').insert(row));
 if(error)return toast(String(error.message).includes('CHAT_MUTED')?'Você está silenciado no chat.':'Não foi possível enviar a mensagem.');
 inp.value='';await refreshWorldChat();
}


/* ---------- DG em grupo: só o meu herói + o boss; aliados como retratos com HP/MP no painel do boss ---------- */
const COOP_CSS=`
#coopArena#coopArena #coopParty .coopPlayer:not(.me){display:none!important}
#coopArena#coopArena .frs-allies{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
#coopArena#coopArena .frs-ally{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px;padding:4px 6px 4px 4px;border-radius:12px;background:rgba(6,11,25,.7);border:1px solid rgba(233,196,106,.25)}
#coopArena#coopArena .frs-ally.dead{filter:grayscale(1) brightness(.6)}
#coopArena#coopArena .frs-ally .pf{flex:0 0 38px;width:38px;height:38px;display:grid;place-items:center}
#coopArena#coopArena .frs-ally .pf .rmPortrait{--portrait-size:34px!important}
#coopArena#coopArena .frs-ally .in{flex:1;min-width:0}
#coopArena#coopArena .frs-ally b{display:block;font-size:10.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}
#coopArena#coopArena .frs-ally .hb,#coopArena#coopArena .frs-ally .mb{height:5px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:3px}
#coopArena#coopArena .frs-ally .hb i{display:block;height:100%;background:linear-gradient(90deg,#e11d48,#fb7185);transition:width .3s}
#coopArena#coopArena .frs-ally .mb i{display:block;height:100%;background:linear-gradient(90deg,#2563eb,#60a5fa);transition:width .3s}
#coopArena#coopArena .frs-ally{position:relative;transition:transform .2s}
#coopArena#coopArena .frs-ally.cast{animation:frsCast .9s ease-out}
@keyframes frsCast{0%{transform:scale(1)}20%{transform:scale(1.12);box-shadow:0 0 0 2px #f6d886,0 0 18px rgba(246,216,134,.8)}100%{transform:scale(1)}}
#coopArena#coopArena .frs-ally .sk{position:absolute;left:22px;top:-10px;width:26px;height:26px;border-radius:8px;border:1.5px solid #f6d886;box-shadow:0 0 10px rgba(246,216,134,.8);animation:frsSkPop 1.6s ease-out forwards;pointer-events:none}
@keyframes frsSkPop{0%{transform:scale(.2) translateY(6px);opacity:0}15%{transform:scale(1.15) translateY(-4px);opacity:1}75%{opacity:1}100%{transform:scale(1) translateY(-14px);opacity:0}}
#coopArena#coopArena .frs-allycast{position:absolute;z-index:30;left:50%;top:30%;transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px;background:rgba(6,11,25,.88);border:1px solid rgba(246,216,134,.6);font:800 11.5px 'Nunito Sans',sans-serif;color:#fff;white-space:nowrap;animation:frsAllyCast 1.8s ease-out forwards;pointer-events:none}
#coopArena#coopArena .frs-allycast img{width:22px;height:22px;border-radius:6px}
@keyframes frsAllyCast{0%{opacity:0;transform:translate(-50%,8px) scale(.9)}15%{opacity:1;transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px)}}

`;
let baseMap=null;
function baseOf(name){
 if(!baseMap){baseMap={};try{Object.keys(classBranches||{}).forEach(base=>{baseMap[base]=base;(classBranches[base]||[]).forEach(b=>{baseMap[b.name]=base;(classEvo40[b.name]||[]).forEach(e=>baseMap[e.name]=base)})})}catch(e){}}
 return baseMap[name]||(['Guerreiro','Mago','Arqueiro','Assassino'].includes(name)?name:'Guerreiro');
}
function allyPortrait(m){try{return rmPortraitHtml({cls:baseOf(m.class_name)},{size:34,frame:'iniciante'})}catch(e){return '<span>'+esc(String(m.character_name||'?').charAt(0))+'</span>'}}
function coopAllies(){
 const arena=document.getElementById('coopArena'),info=arena&&arena.querySelector('.coopBossInfo');if(!info||typeof coopDungeonRoster==='undefined')return;
 if(!document.getElementById('frsCoopCSS')){const st=document.createElement('style');st.id='frsCoopCSS';st.textContent=COOP_CSS;document.body.appendChild(st)}
 const party=document.getElementById('coopParty');if(party)party.dataset.count='1';      // layout "sozinho": boss maior
 const others=(coopDungeonRoster||[]).slice(0,4).filter(m=>!onlineUser||m.user_id!==onlineUser.id),map=new Map((coopArenaStates||[]).map(x=>[x.user_id,x]));
 let box=info.querySelector('.frs-allies');
 const sig=others.map(m=>m.user_id+':'+m.class_name).join('|');
 if(!others.length){if(box)box.remove();return}
 if(!box||box.dataset.sig!==sig){
  if(!box){box=document.createElement('div');box.className='frs-allies';info.appendChild(box)}
  box.dataset.sig=sig;
  box.innerHTML=others.map(m=>'<div class="frs-ally" data-uid="'+esc(m.user_id)+'"><div class="pf">'+allyPortrait(m)+'</div><div class="in"><b>'+(m.role==='leader'?'👑 ':'')+esc(m.character_name||'Aliado')+'</b><div class="hb"><i></i></div><div class="mb"><i></i></div></div></div>').join('');
 }
 others.forEach(m=>{
  const el=[...box.querySelectorAll('.frs-ally')].find(e=>e.dataset.uid===String(m.user_id));if(!el)return;
  const st=map.get(m.user_id),bot=m.is_bot,botHp=Math.max(1,Math.round((m.level||20)*18));
  const hp=bot?botHp:st?Number(st.hp):0,max=bot?botHp:st?Math.max(1,Number(st.hp_max)):1,mp=st?Number(st.mp):bot?1:0,mmax=st?Math.max(1,Number(st.mp_max)):1;
  el.querySelector('.hb i').style.width=Math.max(0,Math.min(100,hp/max*100))+'%';
  el.querySelector('.mb i').style.width=Math.max(0,Math.min(100,mp/mmax*100))+'%';
  el.classList.toggle('dead',!bot&&!!st&&hp<=0);
  el.title=(m.character_name||'')+' • ❤️ '+Math.round(hp)+'/'+Math.round(max)+' • 💧 '+Math.round(mp)+'/'+Math.round(mmax);
 });
}

/* Skills dos aliados: animação no retrato + efeito da skill no boss */
const allySkillSeen=new Map();
function allySkillFx(m,st,el){
 const skill=String(st.last_skill||'');if(!skill)return;
 el.classList.remove('cast');void el.offsetWidth;el.classList.add('cast');
 const u=icon(skill);
 if(u){const im=document.createElement('img');im.className='sk';im.src=u;im.alt='';el.appendChild(im);setTimeout(()=>im.remove(),1700)}
 const field=document.querySelector('#coopArena .coopField'),boss=document.getElementById('coopBoss');
 if(field){
  const tag=document.createElement('div');tag.className='frs-allycast';tag.innerHTML=(u?'<img src="'+esc(u)+'" alt="">':'')+esc(m.character_name||'Aliado')+': '+esc(skill);
  (boss||field).appendChild(tag);setTimeout(()=>tag.remove(),1900);
  try{if(typeof renderPlayerCombatVisual==='function'&&boss)renderPlayerCombatVisual(field,el.querySelector('.pf')||el,boss,skill,baseOf(m.class_name))}catch(e){}
 }
}
function allySkills(){
 const box=document.querySelector('#coopArena .frs-allies');if(!box)return;
 (coopArenaStates||[]).forEach(st=>{
  if(!st||!st.last_skill_at||(onlineUser&&st.user_id===onlineUser.id))return;
  const t=Date.parse(st.last_skill_at),prev=allySkillSeen.get(st.user_id);
  allySkillSeen.set(st.user_id,t);
  if(prev===undefined||!(t>prev))return;                 // primeira leitura só registra
  if(Date.now()-t>8000)return;                            // não reproduz skill antiga
  const m=(coopDungeonRoster||[]).find(x=>x.user_id===st.user_id),el=[...box.querySelectorAll('.frs-ally')].find(e=>e.dataset.uid===String(st.user_id));
  if(m&&el)allySkillFx(m,st,el);
 });
}
const legacyCoopCast=window.coopCastNamedSkill;
if(typeof legacyCoopCast==='function')window.coopCastNamedSkill=function(name){
 const before=P&&P.skillCooldowns&&P.skillCooldowns[name],sess=typeof coopDungeonViewing!=='undefined'&&coopDungeonViewing;
 const r=legacyCoopCast.apply(this,arguments);
 try{const after=P&&P.skillCooldowns&&P.skillCooldowns[name];if(sess&&after&&after!==before&&sb)sb.rpc('mark_dungeon_skill',{p_session_id:sess,p_skill:String(name)}).then(()=>{},()=>{})}catch(e){}
 return r;
};

const legacyCoopArena=window.renderCoopArena;
if(typeof legacyCoopArena==='function')window.renderCoopArena=function(){const r=legacyCoopArena.apply(this,arguments);try{coopAllies();allySkills()}catch(e){console.warn('coop allies:',e)}return r};

/* ---------- registrar ---------- */
window.FRMScreens={shopCat(k){shopCat=k;renderShop()},bagFilter(k){bagFilter=k;window.renderBag()},bagSort(k){bagSort=k;window.renderBag()},injectCSS};
window.renderPvp=async function(){try{return await renderPvp.apply(this,arguments)}catch(e){console.warn('screensUi pvp:',e);return legacyPvp&&legacyPvp.apply(this,arguments)}};
window.fightPvp=fightPvp;
window.renderClass=safe(renderClass,legacyClass);
window.renderShop=safe(renderShop,legacyShop);
window.renderQuests=safe(renderQuests,legacyQuests);
window.renderDailyQuests=renderDailyQuests;window.renderWeeklyQuests=renderWeeklyQuests;window.renderSpecialQuests=renderSpecialQuests;window.renderStageQuests=renderStageQuests;
window.renderGuild=renderGuild;
window.renderDungeon=async function(){try{return await renderDungeon.apply(this,arguments)}catch(e){console.warn('screensUi dungeon:',e);return legacyDungeon&&legacyDungeon.apply(this,arguments)}};
window.renderBag=safe(renderBag,legacyBag);
window.refreshWorldChat=refreshWorldChat;window.sendWorldChat=sendWorldChat;
})();
