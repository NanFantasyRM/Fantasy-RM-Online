/*!
 * FantasyRM Online — efeitos da arena de luta
 * - Cenário vivo: fundo com leve movimento, luz e partículas conforme o cenário
 *   (floresta, deserto em chamas, noite sombria, gelo) e clima de perigo nos bosses.
 * - Ataque básico dos inimigos: avanço até o herói, golpe e impacto.
 * - Ataques carregados: aura de carga, aviso no chão e efeito próprio de cada golpe
 *   (atordoar, congelar, sangrar, queimar), maiores nos bosses.
 * Só cuida da aparência: dano, chance e efeitos continuam no index.html.
 */
(function (global) {
  'use strict';

  var CSS = [
    '.bfx-bg{position:absolute;inset:-3%;z-index:0;background-image:var(--stage-bg);background-size:cover;background-position:center;animation:bfx-breathe 18s ease-in-out infinite alternate;pointer-events:none}',
    '.battle:not(.stageArtBg)>.bfx-bg,.battle.bfx-nobg>.bfx-bg{display:none}',
    '.bfx-amb{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}',
    '.bfx-ray{position:absolute;top:-30%;width:22%;height:150%;transform-origin:50% 0;background:linear-gradient(180deg,rgba(var(--rc),.55),rgba(var(--rc),0) 75%);filter:blur(6px);mix-blend-mode:screen;animation:bfx-ray 7s ease-in-out infinite}',
    '.bfx-glow{position:absolute;border-radius:50%;mix-blend-mode:screen;filter:blur(8px);animation:bfx-glow 4s ease-in-out infinite}',
    '.bfx-vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(var(--vc),.55) 100%)}',
    '.bfx-p{position:absolute;top:0;left:var(--x);width:var(--s);height:var(--s);border-radius:50%;opacity:0;animation:var(--an) var(--d) linear var(--dl) infinite}',
    '.bfx-p.leaf{border-radius:60% 0 60% 0;background:linear-gradient(135deg,#bef264,#4d7c0f)}',
    '.bfx-p.pollen{background:#fef9c3;box-shadow:0 0 8px #fde68a}',
    '.bfx-p.ember{background:#fdba74;box-shadow:0 0 8px #f97316,0 0 14px #ea580c}',
    '.bfx-p.spark{background:#e9d5ff;box-shadow:0 0 8px #a855f7,0 0 16px #7c3aed}',
    '.bfx-p.snow{background:#fff;box-shadow:0 0 6px #e0f2fe}',
    '.bfx-mist{position:absolute;left:-30%;bottom:8%;width:160%;height:30%;background:radial-gradient(ellipse at 30% 60%,rgba(var(--mc),.35),transparent 60%),radial-gradient(ellipse at 75% 50%,rgba(var(--mc),.28),transparent 55%);filter:blur(10px);animation:bfx-mist 22s ease-in-out infinite alternate}',
    '.bfx-bossaura{position:absolute;width:300px;height:70px;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(ellipse,rgba(var(--bc),.6),rgba(var(--bc),0) 70%);filter:blur(4px);animation:bfx-glow 1.6s ease-in-out infinite;pointer-events:none;z-index:2}',
    '.bfx-danger{position:absolute;inset:0;box-shadow:inset 0 0 60px rgba(220,38,38,.45),inset 0 0 140px rgba(127,29,29,.35);animation:bfx-glow 2.2s ease-in-out infinite;pointer-events:none}',
    /* golpes */
    '.bfx-fx{position:absolute;inset:0;z-index:9;pointer-events:none;overflow:hidden}',
    '.bfx-claw{position:absolute;width:150px;height:8px;border-radius:99px;transform:translate(-50%,-50%) rotate(var(--r));background:linear-gradient(90deg,transparent,#fff 30%,rgb(var(--c)) 60%,transparent);box-shadow:0 0 12px rgb(var(--c));animation:bfx-claw .32s ease-out var(--dl,0s) both}',
    '.bfx-arc{position:absolute;width:170px;height:170px;border-radius:50%;transform:translate(-50%,-50%) rotate(var(--r,0deg));border:7px solid transparent;border-top-color:#fff;border-right-color:rgb(var(--c));filter:drop-shadow(0 0 10px rgb(var(--c)));animation:bfx-arc .34s ease-out both}',
    '.bfx-burst{position:absolute;width:var(--sz,90px);height:var(--sz,90px);border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle,#fff 0,rgba(var(--c),.9) 30%,rgba(var(--c),0) 70%);mix-blend-mode:screen;animation:bfx-burst .42s ease-out var(--dl,0s) both}',
    '.bfx-ring{position:absolute;width:var(--sz,120px);height:calc(var(--sz,120px)*.38);border-radius:50%;transform:translate(-50%,-50%);border:4px solid rgb(var(--c));box-shadow:0 0 18px rgb(var(--c)),inset 0 0 12px rgb(var(--c));animation:bfx-ring .6s ease-out var(--dl,0s) both}',
    '.bfx-orb{position:absolute;width:var(--sz,34px);height:var(--sz,34px);border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle at 40% 35%,#fff,rgb(var(--c)) 45%,rgba(var(--c),0) 72%);box-shadow:0 0 18px rgb(var(--c)),0 0 36px rgb(var(--c));animation:bfx-fly var(--t,.45s) cubic-bezier(.4,0,.6,1) var(--dl,0s) both}',
    '.bfx-shard{position:absolute;width:46px;height:12px;transform:translate(-50%,-50%) rotate(var(--r));clip-path:polygon(0 50%,25% 0,100% 50%,25% 100%);background:linear-gradient(90deg,#e0f2fe,#7dd3fc,#0284c7);filter:drop-shadow(0 0 6px #7dd3fc);animation:bfx-fly var(--t,.4s) ease-in var(--dl,0s) both}',
    '.bfx-drop{position:absolute;width:var(--sz,8px);height:var(--sz,8px);border-radius:50% 50% 50% 0;transform:translate(-50%,-50%) rotate(-45deg);background:rgb(var(--c));animation:bfx-drop .7s ease-in var(--dl,0s) both}',
    '.bfx-star{position:absolute;font:900 18px sans-serif;color:#fde047;text-shadow:0 0 8px #facc15;transform:translate(-50%,-50%);animation:bfx-star 1.6s linear both}',
    '.bfx-flame{position:absolute;width:26px;height:40px;transform:translate(-50%,-100%);border-radius:50% 50% 45% 45%/60% 60% 40% 40%;background:radial-gradient(ellipse at 50% 80%,#fff7ed,#fdba74 30%,#f97316 55%,rgba(234,88,12,0) 75%);filter:blur(.5px);animation:bfx-flame .8s ease-out var(--dl,0s) both;mix-blend-mode:screen}',
    '.bfx-frost{position:absolute;inset:0;box-shadow:inset 0 0 70px rgba(125,211,252,.75),inset 0 0 160px rgba(14,165,233,.35);animation:bfx-fade 1.6s ease-out both}',
    '.bfx-flash{position:absolute;inset:0;background:rgba(var(--c),.35);mix-blend-mode:screen;animation:bfx-fade .45s ease-out both}',
    '.bfx-whoosh{position:absolute;width:120px;height:5px;border-radius:99px;transform:translate(-50%,-50%) rotate(-8deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);animation:bfx-whoosh .3s ease-out both}',
    '.bfx-warn{position:absolute;width:170px;height:56px;border-radius:50%;transform:translate(-50%,-50%);border:3px dashed rgb(var(--c));background:radial-gradient(ellipse,rgba(var(--c),.35),rgba(var(--c),0) 70%);animation:bfx-warn .8s ease-in-out infinite;pointer-events:none}',
    '.bfx-charge{position:absolute;width:6px;height:6px;border-radius:50%;background:rgb(var(--c));box-shadow:0 0 10px rgb(var(--c));animation:bfx-in .7s ease-in var(--dl) infinite}',
    '.bfx-shatter{position:absolute;width:12px;height:12px;transform:translate(-50%,-50%);background:#fff;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);animation:bfx-out .5s ease-out both}',
    '.bfx-root{position:absolute;width:16px;height:var(--h,90px);transform:translate(-50%,-100%) rotate(var(--r));transform-origin:50% 100%;border-radius:50% 50% 20% 20%;background:linear-gradient(0deg,#3f2a14,#65a30d 70%,#bef264);box-shadow:0 0 10px #84cc16;animation:bfx-root .7s ease-out var(--dl,0s) both}',
    '.bfx-soul{position:absolute;width:30px;height:30px;border-radius:50% 50% 40% 40%;transform:translate(-50%,-50%);background:radial-gradient(circle at 50% 40%,#f5f3ff,#a78bfa 45%,rgba(124,58,237,0) 72%);animation:bfx-fly var(--t,.6s) ease-in var(--dl,0s) both}',
    /* movimentos */
    '.battle .mob.bfx-lunge{animation:bfx-lunge .46s cubic-bezier(.3,.7,.4,1) both!important}',
    '.battle .mob.bfx-leap{animation:bfx-leap .6s cubic-bezier(.3,.7,.4,1) both!important}',
    '.battle .mob.bfx-recoil{animation:bfx-recoil .4s ease-out both!important}',
    '.battle .mob.bfx-charging{filter:drop-shadow(0 0 8px rgb(var(--c))) drop-shadow(0 0 22px rgb(var(--c))) drop-shadow(0 0 40px rgba(var(--c),.7))!important}',
    '.battle .runner.bfx-hurt{animation:bfx-hurt .38s ease-out both!important}',
    '.battle .runner.bfx-dodge{animation:bfx-dodge .4s ease-out both!important}',
    '.battle.bfx-shake{animation:bfx-shake .4s linear both}',
    '.battle.bfx-shake-big{animation:bfx-shake-big .6s linear both}',
    '@keyframes bfx-breathe{from{transform:scale(1) translate(0,0)}to{transform:scale(1.045) translate(-1%,-.6%)}}',
    '@keyframes bfx-ray{0%,100%{opacity:.25;transform:rotate(var(--rr)) scaleX(1)}50%{opacity:.6;transform:rotate(calc(var(--rr) + 3deg)) scaleX(1.15)}}',
    '@keyframes bfx-glow{0%,100%{opacity:.55}50%{opacity:1}}',
    '@keyframes bfx-mist{from{transform:translateX(0)}to{transform:translateX(14%)}}',
    '@keyframes bfx-fall{0%{opacity:0;transform:translate(0,-10px) rotate(0)}10%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),calc(var(--h) + 20px)) rotate(540deg)}}',
    '@keyframes bfx-rise{0%{opacity:0;transform:translate(0,var(--h))}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),calc(var(--h) * .2))}}',
    '@keyframes bfx-float{0%,100%{opacity:0;transform:translate(0,calc(var(--h) * .7))}30%,70%{opacity:1}50%{transform:translate(var(--dx),calc(var(--h) * .55))}}',
    '@keyframes bfx-claw{0%{opacity:0;clip-path:inset(0 100% 0 0)}35%{opacity:1;clip-path:inset(0 0 0 0)}100%{opacity:0;clip-path:inset(0 0 0 100%)}}',
    '@keyframes bfx-arc{0%{opacity:0;transform:translate(-50%,-50%) rotate(calc(var(--r,0deg) - 70deg)) scale(.7)}40%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) rotate(calc(var(--r,0deg) + 50deg)) scale(1.1)}}',
    '@keyframes bfx-burst{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}30%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}',
    '@keyframes bfx-ring{0%{opacity:1;transform:translate(-50%,-50%) scale(.2)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.8)}}',
    '@keyframes bfx-fly{0%{left:var(--x0);top:var(--y0);opacity:0}15%{opacity:1}100%{left:var(--x1);top:var(--y1);opacity:1}}',
    '@keyframes bfx-drop{0%{opacity:1;margin:0}100%{opacity:0;margin-left:var(--dx);margin-top:var(--dy)}}',
    '@keyframes bfx-star{0%{opacity:0;margin-left:-30px}10%{opacity:1}100%{opacity:0;margin-left:30px;rotate:720deg}}',
    '@keyframes bfx-flame{0%{opacity:0;transform:translate(-50%,-100%) scaleY(.3)}30%{opacity:1}100%{opacity:0;transform:translate(-50%,-140%) scaleY(1.2)}}',
    '@keyframes bfx-fade{0%{opacity:1}100%{opacity:0}}',
    '@keyframes bfx-whoosh{0%{opacity:0;margin-left:30px}50%{opacity:1}100%{opacity:0;margin-left:-40px}}',
    '@keyframes bfx-warn{0%,100%{opacity:.5;transform:translate(-50%,-50%) scale(.92)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}}',
    '@keyframes bfx-in{0%{opacity:0;transform:translate(var(--dx),var(--dy))}30%{opacity:1}100%{opacity:0;transform:translate(0,0)}}',
    '@keyframes bfx-out{0%{opacity:1;margin:0}100%{opacity:0;margin-left:var(--dx);margin-top:var(--dy)}}',
    '@keyframes bfx-root{0%{opacity:0;transform:translate(-50%,-100%) rotate(var(--r)) scaleY(0)}40%{opacity:1;transform:translate(-50%,-100%) rotate(var(--r)) scaleY(1.1)}100%{opacity:0;transform:translate(-50%,-100%) rotate(var(--r)) scaleY(.9)}}',
    '@keyframes bfx-lunge{0%{transform:translateX(0)}20%{transform:translateX(12px) scale(1.03)}55%{transform:translateX(var(--lx,-120px)) scale(1.05)}100%{transform:translateX(0)}}',
    '@keyframes bfx-leap{0%{transform:translate(0,0)}25%{transform:translate(14px,6px) scale(1.05,.95)}55%{transform:translate(calc(var(--lx,-120px) * .9),-50px) scale(1.08)}75%{transform:translate(var(--lx,-120px),0) scale(1.1,.9)}100%{transform:translate(0,0)}}',
    '@keyframes bfx-recoil{0%{transform:translateX(0)}30%{transform:translateX(26px) rotate(4deg)}100%{transform:translateX(0)}}',
    '@keyframes bfx-hurt{0%{transform:translateX(0);filter:none}25%{transform:translateX(-14px);filter:brightness(2) sepia(1) hue-rotate(-50deg) saturate(5)}100%{transform:translateX(0);filter:none}}',
    '@keyframes bfx-dodge{0%{transform:translate(0,0);opacity:1}35%{transform:translate(-34px,-10px);opacity:.45}100%{transform:translate(0,0);opacity:1}}',
    '@keyframes bfx-shake{0%,100%{transform:translate(0,0)}20%{transform:translate(-4px,2px)}40%{transform:translate(4px,-2px)}60%{transform:translate(-3px,1px)}80%{transform:translate(2px,-1px)}}',
    '@keyframes bfx-shake-big{0%,100%{transform:translate(0,0)}15%{transform:translate(-9px,4px)}30%{transform:translate(8px,-5px)}45%{transform:translate(-7px,3px)}60%{transform:translate(6px,-2px)}80%{transform:translate(-3px,1px)}}',
    '@media (prefers-reduced-motion:reduce){.bfx-bg,.bfx-ray,.bfx-p,.bfx-mist,.battle.bfx-shake,.battle.bfx-shake-big{animation:none!important}.bfx-p{display:none}}',
    /* desempenho: só transform/opacity animados; sem blur, blend e sombras em camadas permanentes */
    '.bfx-amb,.bfx-fx{contain:layout paint}',
        '.bfx-ray{filter:none!important;mix-blend-mode:normal!important;opacity:.35;transform:rotate(var(--rr));background:linear-gradient(180deg,rgba(var(--rc),.32),rgba(var(--rc),0) 70%)!important;animation:bfx-op 7s ease-in-out infinite!important}',
    '.bfx-glow,.bfx-bossaura{filter:none!important;mix-blend-mode:normal!important}',
    '.bfx-mist{filter:none!important}',
        '.bfx-p{box-shadow:none!important}',
    '.bfx-p.pollen{background:radial-gradient(circle,#fff 0,#fde68a 45%,rgba(253,230,138,0) 72%)!important}',
    '.bfx-p.ember{background:radial-gradient(circle,#fff7ed 0,#f97316 45%,rgba(234,88,12,0) 72%)!important}',
    '.bfx-p.spark{background:radial-gradient(circle,#fff 0,#a855f7 45%,rgba(124,58,237,0) 72%)!important}',
    '.bfx-p.snow{background:radial-gradient(circle,#fff 0,#e0f2fe 50%,rgba(224,242,254,0) 75%)!important}',
    '.bfx-burst,.bfx-flash,.bfx-flame{mix-blend-mode:normal!important;filter:none!important}',
    '.bfx-orb,.bfx-claw,.bfx-ring,.bfx-charge,.bfx-root{box-shadow:none!important}',
    '.bfx-arc,.bfx-shard{filter:none!important}',
    '.battle .mob.bfx-charging{filter:drop-shadow(0 0 14px rgb(var(--c)))!important}',
    '.battle.bfx-shake,.battle.bfx-shake-big{animation:none!important}',
    '.battle .runner.bfx-hurt{animation:bfx-hurt2 .38s ease-out both!important}',
    '@keyframes bfx-hurt2{0%,100%{transform:translateX(0)}25%{transform:translateX(-14px)}60%{transform:translateX(5px)}}',
    '@keyframes bfx-op{0%,100%{opacity:.2}50%{opacity:.45}}',
    /* modo leve, ativado automaticamente quando o FPS cai */
    '.bfx-lite .bfx-p,.bfx-lite .bfx-ray,.bfx-lite .bfx-mist{display:none!important}',
    '.bfx-lite .bfx-bg,.bfx-lite .bfx-glow,.bfx-lite .bfx-bossaura,.bfx-lite .bfx-danger{animation:none!important}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('bfx-css')) return;
    var st = document.createElement('style');
    st.id = 'bfx-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------------ utilidades */
  var RGB = { stun: '250,204,21', freeze: '125,211,252', bleed: '239,68,68', burn: '249,115,22', poison: '74,222,128', soul: '167,139,250', nature: '132,204,22' };
  function battle() { return document.querySelector('.battle'); }
  function el(id) { return document.getElementById(id); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function reduced() { return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function center(node, bx, fy) {
    var b = battle();
    if (!node || !b) return { x: 0, y: 0 };
    var r = visualRect(node), br = b.getBoundingClientRect();
    return { x: r.left - br.left + r.width / 2, y: r.top - br.top + r.height * (fy == null ? .5 : fy) };
  }
  /* A arte do herói pode ser maior que a caixa dele: usa a área que de fato aparece. */
  function visualRect(node) {
    var r = node.getBoundingClientRect(), L = r.left, T = r.top, R = r.right, B = r.bottom;
    var kids = node.querySelectorAll('img,svg,div,span');
    for (var i = 0; i < kids.length && i < 40; i++) {
      var k = kids[i].getBoundingClientRect();
      if (k.width < 20 || k.height < 20) continue;
      L = Math.min(L, k.left); T = Math.min(T, k.top); R = Math.max(R, k.right); B = Math.max(B, k.bottom);
    }
    return { left: L, top: T, width: R - L, height: B - T, right: R, bottom: B };
  }
  function layer() {
    var b = battle();
    if (!b) return null;
    var l = b.querySelector(':scope > .bfx-fx');
    if (!l) { l = document.createElement('div'); l.className = 'bfx-fx'; b.appendChild(l); }
    return l;
  }
  function add(cls, x, y, vars, life) {
    var l = layer();
    if (!l) return null;
    var d = document.createElement('div');
    d.className = cls;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    if (vars) for (var k in vars) d.style.setProperty('--' + k, vars[k]);
    l.appendChild(d);
    setTimeout(function () { d.remove(); }, life || 900);
    return d;
  }
  function play(node, cls, ms) {
    if (!node) return;
    clearTimeout(node['_bfx_' + cls]);
    var go = function () { node.classList.add(cls); node['_bfx_' + cls] = setTimeout(function () { node.classList.remove(cls); }, ms); };
    /* reinicia sem forçar layout (antes: offsetWidth a cada golpe) */
    if (node.classList.contains(cls)) { node.classList.remove(cls); requestAnimationFrame(function () { requestAnimationFrame(go); }); }
    else go();
  }
  function lungeDistance(mob, hero) {
    var m = center(mob), h = center(hero);
    return Math.min(-40, -(m.x - h.x) * .55) + 'px';
  }
  function isBoss() { var m = el('mob'); return !!(m && m.classList.contains('boss')); }

  /* ------------------------------------------------------------------ cenário vivo */
  var THEMES = {
    forest: { ray: '255,244,200', rays: [[72, 18], [82, 24], [62, 14]], glow: null, vig: '6,20,10', mist: '220,252,231', parts: [['leaf', 7, 'bfx-fall', 4, 8], ['pollen', 14, 'bfx-float', 1.5, 3.5]] },
    desert: { ray: '255,180,90', rays: [[80, 22], [70, 16]], glow: ['255,170,60', 78, 22, 150], vig: '60,15,0', mist: '255,190,120', parts: [['ember', 22, 'bfx-rise', 2, 4]] },
    night: { ray: '190,170,255', rays: [[68, 20]], glow: ['220,210,255', 66, 10, 120], vig: '20,0,40', mist: '168,85,247', parts: [['spark', 18, 'bfx-float', 2, 4], ['spark', 8, 'bfx-rise', 1.5, 3]] },
    ice: { ray: '200,235,255', rays: [[30, 20], [70, 24]], glow: null, vig: '0,30,60', mist: '224,242,254', parts: [['snow', 34, 'bfx-fall', 2, 5]] },
    boss: { ray: '255,120,120', rays: [], glow: null, vig: '40,0,0', mist: '120,40,40', parts: [['ember', 16, 'bfx-rise', 2, 4]] }
  };
  var THEME_BY_BG = ['forest', 'desert', 'night', 'ice'];
  var current = null;

  /* Se o aparelho não aguentar (< 40 FPS em batalha), liga o modo leve e lembra disso. */
  var fpsWatch = false;
  function watchFps() {
    if (fpsWatch) return;
    fpsWatch = true;
    try { if (global.localStorage && localStorage.getItem('bfxLite') === '1') { document.documentElement.classList.add('bfx-lite'); return; } } catch (e) {}
    var frames = 0, start = 0, bad = 0;
    function step(t) {
      if (!start) start = t;
      frames++;
      if (t - start >= 2000) {
        var b = battle();
        if (document.hidden || !b || !b.offsetParent || !b.querySelector('.bfx-amb')) { start = t; frames = 0; return requestAnimationFrame(step); }
        var fps = frames * 1000 / (t - start);
        bad = fps < 40 ? bad + 1 : 0;
        if (bad >= 2) {
          document.documentElement.classList.add('bfx-lite');
          try { localStorage.setItem('bfxLite', '1'); } catch (e) {}
          return;
        }
        frames = 0; start = t;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function ambient(themeKey) {
    injectCSS();
    watchFps();
    var b = battle();
    if (!b) return;
    var t = THEMES[themeKey] || THEMES.forest;
    var bg = b.querySelector(':scope > .bfx-bg');
    if (!bg) { bg = document.createElement('div'); bg.className = 'bfx-bg'; b.insertBefore(bg, b.firstChild); }
    b.classList.toggle('bfx-nobg', themeKey === 'boss');
    if (current === themeKey && b.querySelector(':scope > .bfx-amb')) return;
    current = themeKey;
    var old = b.querySelector(':scope > .bfx-amb');
    if (old) old.remove();
    var a = document.createElement('div');
    a.className = 'bfx-amb';
    a.style.setProperty('--vc', t.vig);
    a.style.setProperty('--mc', t.mist);
    var h = b.clientHeight || 500, html = '';
    t.rays.forEach(function (r, i) {
      html += '<div class="bfx-ray" style="left:' + r[0] + '%;--rc:' + t.ray + ';--rr:' + r[1] + 'deg;animation-delay:' + (i * 1.7) + 's"></div>';
    });
    if (t.glow) html += '<div class="bfx-glow" style="left:calc(' + t.glow[1] + '% - ' + t.glow[3] / 2 + 'px);top:calc(' + t.glow[2] + '% - ' + t.glow[3] / 2 + 'px);width:' + t.glow[3] + 'px;height:' + t.glow[3] + 'px;background:radial-gradient(circle,rgba(' + t.glow[0] + ',.8),rgba(' + t.glow[0] + ',0) 70%)"></div>';
    html += '<div class="bfx-mist"></div><div class="bfx-vig"></div>';
    if (!reduced()) t.parts.forEach(function (p) {
      for (var i = 0, n = Math.ceil(p[1] * .5); i < n; i++) {
        var s = rnd(p[3], p[4]);
        html += '<i class="bfx-p ' + p[0] + '" style="--x:' + rnd(-5, 100).toFixed(1) + '%;--s:' + s.toFixed(1) + 'px;--an:' + p[2] + ';--d:' + rnd(6, 13).toFixed(1) + 's;--dl:-' + rnd(0, 12).toFixed(1) + 's;--dx:' + rnd(-60, 60).toFixed(0) + 'px;--h:' + h + 'px"></i>';
      }
    });
    a.innerHTML = html;
    b.insertBefore(a, bg.nextSibling);
  }

  /* Clima de boss: borda vermelha pulsando e aura no chão sob o boss. */
  function bossMood(on, color) {
    var b = battle();
    if (!b) return;
    var amb = b.querySelector(':scope > .bfx-amb');
    var d = amb && amb.querySelector('.bfx-danger');
    var aura = b.querySelector(':scope > .bfx-bossaura');
    if (!on) { if (d) d.remove(); if (aura) aura.remove(); return; }
    if (amb && !d) { d = document.createElement('div'); d.className = 'bfx-danger'; amb.appendChild(d); }
    if (!aura) { aura = document.createElement('div'); aura.className = 'bfx-bossaura'; b.appendChild(aura); }
    var bc = color || '220,38,38';
    if (aura._bc !== bc) { aura.style.setProperty('--bc', bc); aura._bc = bc; }
    var mob = el('mob');
    if (mob && /bfx-(lunge|leap|recoil)/.test(mob.className)) return;
    var p = center(mob, 0, .97), x = Math.round(p.x), y = Math.round(p.y);
    if (aura._x !== x || aura._y !== y) { aura.style.left = x + 'px'; aura.style.top = y + 'px'; aura._x = x; aura._y = y; }
  }

  /* ------------------------------------------------------------------ ataque básico */
  var STYLE_BY_NAME = [
    [/morcego|bat/i, 'swoop'], [/goblin|saqueador/i, 'slash'], [/rochoso|golem|colosso|guardi/i, 'smash'],
    [/escorpi/i, 'sting'], [/lobo|fera|predador|dragão|dragao/i, 'claw'], [/ceifador|alma|sombr/i, 'scythe']
  ];
  function attackStyle() {
    var n = (el('enemyName') && el('enemyName').textContent) || '';
    for (var i = 0; i < STYLE_BY_NAME.length; i++) if (STYLE_BY_NAME[i][0].test(n)) return STYLE_BY_NAME[i][1];
    return 'claw';
  }

  /** opts.onImpact: chamado no momento do golpe (mostra o dano). opts.miss: o herói esquivou. */
  function enemyAttack(opts) {
    opts = opts || {};
    injectCSS();
    var mob = el('mob'), hero = el('runner'), b = battle();
    if (!mob || !hero || !b || reduced()) { if (opts.onImpact) opts.onImpact(); return; }
    var style = attackStyle(), boss = isBoss();
    setTimeout(function () {
      mob.style.setProperty('--lx', lungeDistance(mob, hero));
      play(mob, style === 'smash' ? 'bfx-leap' : 'bfx-lunge', style === 'smash' ? 620 : 480);
      setTimeout(function () {
        var h = center(hero, 0, .45);
        if (opts.miss) {
          play(hero, 'bfx-dodge', 420);
          add('bfx-whoosh', h.x + 10, h.y, null, 400);
          if (opts.onImpact) opts.onImpact();
          return;
        }
        var c = boss ? '248,113,113' : '255,255,255';
        if (style === 'claw' || style === 'swoop') {
          [-28, -12, 4].forEach(function (r, i) { add('bfx-claw', h.x + (i - 1) * 16, h.y + (i - 1) * 10, { r: (r + 120) + 'deg', c: boss ? '239,68,68' : '254,202,202', dl: (i * .04) + 's' }, 500); });
        } else if (style === 'slash' || style === 'scythe') {
          add('bfx-arc', h.x, h.y, { c: style === 'scythe' ? RGB.soul : '226,232,240', r: '-20deg' }, 450);
        } else if (style === 'smash') {
          var g = center(hero, 0, .98);
          add('bfx-ring', g.x, g.y, { c: '214,180,120', sz: '150px' }, 700);
          for (var i = 0; i < 6; i++) add('bfx-shatter', g.x + rnd(-30, 30), g.y - 6, { dx: rnd(-50, 50) + 'px', dy: rnd(-60, -20) + 'px' }, 550);
        } else if (style === 'sting') {
          add('bfx-orb', 0, 0, { c: RGB.poison, sz: '18px', x0: center(mob, 0, .4).x + 'px', y0: center(mob, 0, .4).y + 'px', x1: h.x + 'px', y1: h.y + 'px', t: '.18s' }, 300);
        }
        add('bfx-burst', h.x, h.y, { c: c, sz: boss ? '120px' : '80px' }, 500);
        play(hero, 'bfx-hurt', 400);
        play(b, boss ? 'bfx-shake-big' : 'bfx-shake', boss ? 620 : 420);
        if (opts.onImpact) opts.onImpact();
      }, style === 'smash' ? 330 : 240);
    }, 380);
  }

  /* ------------------------------------------------------------------ ataques carregados */
  var charge = null;
  function castStart(a) {
    injectCSS();
    castClear();
    var mob = el('mob'), hero = el('runner');
    if (!mob || !hero || !a) return;
    var c = RGB[a.effect] || '248,113,113';
    if (a.fx === 'scythe') c = RGB.soul;
    if (a.fx === 'roots') c = RGB.nature;
    mob.style.setProperty('--c', c);
    mob.classList.add('bfx-charging');
    var g = center(hero, 0, .98), m = center(mob, 0, .5);
    var warn = add('bfx-warn', g.x, g.y, { c: c }, 60000);
    var parts = [];
    if (!reduced()) for (var i = 0; i < 10; i++) {
      parts.push(add('bfx-charge', m.x, m.y, { c: c, dx: rnd(-90, 90) + 'px', dy: rnd(-90, 60) + 'px', dl: (i * .07) + 's' }, 60000));
    }
    charge = { warn: warn, parts: parts, mob: mob };
  }
  function castClear() {
    if (!charge) return;
    if (charge.warn) charge.warn.remove();
    charge.parts.forEach(function (p) { if (p) p.remove(); });
    if (charge.mob) charge.mob.classList.remove('bfx-charging');
    charge = null;
  }
  function castBreak() {
    var mob = el('mob');
    castClear();
    if (!mob) return;
    var m = center(mob, 0, .45);
    add('bfx-burst', m.x, m.y, { c: '134,239,172', sz: '130px' }, 500);
    for (var i = 0; i < 10; i++) add('bfx-shatter', m.x, m.y, { dx: rnd(-90, 90) + 'px', dy: rnd(-90, 60) + 'px' }, 550);
    play(mob, 'bfx-recoil', 420);
  }

  /** a = { effect: stun|freeze|bleed|burn, fx?: assinatura do boss } */
  function special(a, onImpact) {
    injectCSS();
    castClear();
    var mob = el('mob'), hero = el('runner'), b = battle();
    if (!mob || !hero || !b || !a || reduced()) { if (onImpact) onImpact(); return; }
    var boss = isBoss(), kind = a.fx || a.effect, c = RGB[a.effect] || '248,113,113';
    if (a.art) {   /* ataque desenhado (bossFx.js): o chefe avança, a arte acerta o herói */
      mob.style.setProperty('--lx', lungeDistance(mob, hero)); play(mob, 'bfx-lunge', 480);
      setTimeout(function () { add('bfx-flash', 0, 0, { c: c }, 420); play(hero, 'bfx-hurt', 400); play(b, boss ? 'bfx-shake-big' : 'bfx-shake', boss ? 520 : 380); if (onImpact) onImpact(); }, a.hitAt || 420);
      return;
    }
    var m = center(mob, 0, .42), h = center(hero, 0, .45), g = center(hero, 0, .98);
    var big = boss ? 1.35 : 1;
    function impact(delay) {
      setTimeout(function () {
        add('bfx-flash', 0, 0, { c: c }, 500);
        play(hero, 'bfx-hurt', 400);
        play(b, boss ? 'bfx-shake-big' : 'bfx-shake', boss ? 620 : 420);
        if (onImpact) onImpact();
      }, delay);
    }
    if (kind === 'stun' || kind === 'roots') {
      mob.style.setProperty('--lx', lungeDistance(mob, hero));
      play(mob, 'bfx-leap', 620);
      setTimeout(function () {
        for (var i = 0; i < 3; i++) add('bfx-ring', g.x, g.y, { c: kind === 'roots' ? RGB.nature : c, sz: (140 * big + i * 40) + 'px', dl: (i * .1) + 's' }, 900);
        if (kind === 'roots') for (var r = 0; r < 7; r++) add('bfx-root', g.x + rnd(-60, 60), g.y + 4, { r: rnd(-25, 25) + 'deg', h: rnd(60, 120) * big + 'px', dl: (r * .05) + 's' }, 900);
        for (var s = 0; s < 3; s++) add('bfx-star', h.x, h.y - 60, null, 1700).style.animationDelay = (s * .2) + 's';
      }, 330);
      impact(340);
    } else if (kind === 'freeze' || kind === 'blizzard') {
      var n = kind === 'blizzard' ? 14 : 8;
      for (var f = 0; f < n; f++) {
        var y0 = kind === 'blizzard' ? -20 : m.y + rnd(-30, 30), x0 = kind === 'blizzard' ? h.x + rnd(-120, 160) : m.x;
        var ang = Math.atan2(h.y - y0, h.x - x0) * 180 / Math.PI;
        add('bfx-shard', 0, 0, { r: ang + 'deg', x0: x0 + 'px', y0: y0 + 'px', x1: (h.x + rnd(-20, 20)) + 'px', y1: (h.y + rnd(-25, 25)) + 'px', t: rnd(.3, .45).toFixed(2) + 's', dl: (f * .05).toFixed(2) + 's' }, 1200);
      }
      setTimeout(function () { add('bfx-burst', h.x, h.y, { c: c, sz: 130 * big + 'px' }, 600); add('bfx-frost', 0, 0, null, 1700); }, 420);
      impact(430);
    } else if (kind === 'bleed' || kind === 'scythe') {
      mob.style.setProperty('--lx', lungeDistance(mob, hero));
      play(mob, 'bfx-lunge', 480);
      setTimeout(function () {
        var cc = kind === 'scythe' ? RGB.soul : c;
        add('bfx-arc', h.x, h.y, { c: cc, r: '-30deg' }, 450);
        add('bfx-claw', h.x, h.y, { r: '135deg', c: cc }, 500);
        add('bfx-claw', h.x, h.y, { r: '45deg', c: cc, dl: '.08s' }, 560);
        if (kind === 'scythe') for (var q = 0; q < 5; q++) add('bfx-soul', 0, 0, { x0: (h.x + rnd(-40, 40)) + 'px', y0: (h.y + rnd(-20, 30)) + 'px', x1: m.x + 'px', y1: m.y + 'px', t: '.7s', dl: (.15 + q * .08) + 's' }, 1300);
        for (var d = 0; d < 10; d++) add('bfx-drop', h.x + rnd(-20, 20), h.y + rnd(-15, 15), { c: '220,38,38', sz: rnd(5, 10) + 'px', dx: rnd(-50, 50) + 'px', dy: rnd(20, 70) + 'px', dl: rnd(0, .15) + 's' }, 900);
      }, 240);
      impact(250);
    } else {
      /* burn / breath */
      var shots = kind === 'breath' ? 9 : 3;
      for (var o = 0; o < shots; o++) {
        add('bfx-orb', 0, 0, { c: c, sz: (kind === 'breath' ? rnd(30, 48) : 40 * big) + 'px', x0: m.x + 'px', y0: m.y + 'px', x1: (h.x + rnd(-15, 15)) + 'px', y1: (h.y + rnd(-20, 20)) + 'px', t: '.45s', dl: (o * (kind === 'breath' ? .05 : .12)) + 's' }, 1000);
      }
      setTimeout(function () {
        add('bfx-burst', h.x, h.y, { c: c, sz: 150 * big + 'px' }, 600);
        for (var fl = 0; fl < 8; fl++) add('bfx-flame', g.x + rnd(-55, 55), g.y, { dl: rnd(0, .25) + 's' }, 1100);
      }, kind === 'breath' ? 450 : 470);
      impact(kind === 'breath' ? 460 : 480);
    }
  }

  function reset() { castClear(); var l = battle() && battle().querySelector(':scope > .bfx-fx'); if (l) l.innerHTML = ''; }

  global.BattleFX = {
    lite: function (on) { document.documentElement.classList.toggle("bfx-lite", !!on); try { localStorage.setItem("bfxLite", on ? "1" : "0"); } catch (e) {} },
    ambient: ambient,
    themeForBackground: function (i) { return THEME_BY_BG[i] || 'forest'; },
    bossMood: bossMood,
    enemyAttack: enemyAttack,
    castStart: castStart,
    castBreak: castBreak,
    castClear: castClear,
    special: special,
    reset: reset,
    injectCSS: injectCSS
  };
})(typeof window !== 'undefined' ? window : this);
