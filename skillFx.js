/*
  skillFx.js v2 — Fantasy RM · 110 efeitos de skill · Canvas 2D · sem dependências

  USO
    import { SkillFX } from './skillFx.js';
    // scale ~ altura do sprite / 48 (sprites de ~200px => 4). ground = px do centro do sprite até os pés.
    const fx = new SkillFX({ scale: 4, ground: 95, onHit: e => { console.log(e.to, e.power); } });

    // quando chegar o evento da skill (Supabase Realtime). casterId/targetId são opcionais e
    // servem para o personagem avançar/ser empurrado (veja offsetOf abaixo):
    fx.play('Bola de Fogo', { from: {x, y}, to: {x, y}, casterId: 'player', targetId: 'enemy' });

    // no loop do jogo:
    fx.update(dt);                       // dt em segundos (já aplica a câmera lenta internamente)
    fx.begin(ctx, W, H);                 // câmera: zoom + tremor
      // ...desenhe cenário e personagens. Para cada sprite:
      //    const o = fx.offsetOf('player');  desenhe em (x + o.x, y + o.y) com escala o.s
      fx.draw(ctx);
    fx.end(ctx, W, H);                   // overlay: escurecer, flash, nome da skill
    const stop = fx.consumeHitstop();    // opcional: congele o jogo por 'stop' segundos

  Nível da skill (inicial / Nv.20 / Nv.40) define a carga antes do golpe e a intensidade.
  Skills de Nv.40 ganham cinemática (tela escurece, nome da skill, câmera lenta no impacto);
  desligue com new SkillFX({ cinematic: false }).

  EFEITOS DESENHADOS (spritesheet) — para ficar com cara de arte pintada:
    fx.bindSheet('Bola de Fogo', { src: '/fx/fire.png', fw: 128, fh: 128, frames: 12, cols: 6,
                                   fps: 24, scale: 1.5, where: 'travel', add: true, replace: false });
    where: 'target' | 'caster' | 'travel'.  replace:true troca o efeito de código pelo sprite.
*/

const TAU = Math.PI * 2;
const R = (a, b) => a + Math.random() * (b - a);
const hsl = (h, s = 100, l = 60, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${Math.max(0, Math.min(1, a))})`;
/* Efeitos desenhados (spritesheets) registrados para todas as instâncias: registerSheet('Gelo', [{...}, {...}]) */
export const SHEETS = {};
const IMGS = new Map();
/* carregamento leve: as imagens só baixam quando a skill é usada pela 1ª vez, ou aos poucos depois que o jogo abriu */
const QUEUE = [];
function imgFor(src) { let img = IMGS.get(src); if (!img) { img = new Image(); img.decoding = 'async'; IMGS.set(src, img); QUEUE.push(src); } return img; }
export function loadSheetImg(img, src) { if (!img.src) img.src = src; }
export function registerSheet(name, cfgs) {
  SHEETS[slug(name)] = [].concat(cfgs).map(c => c.src ? { ...c, img: imgFor(c.src) } : { ...c });
}
if (typeof window !== 'undefined') setTimeout(function drip() { const src = QUEUE.shift(); if (!src) return; const img = IMGS.get(src); if (img && !img.src) { img.onload = img.onerror = () => setTimeout(drip, 400); img.src = src; } else drip(); }, 8000);
export const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/* sprite de brilho (gradiente radial) em cache: deixa partículas macias em vez de bolinhas duras */
const GL = new Map();
function sprite(h, l, core, sat) {
  h = (((Math.round(h / 5) * 5) % 360) + 360) % 360; l = Math.round(l / 5) * 5; sat = Math.round(sat / 10) * 10;
  const k = h + '_' + l + '_' + (core ? 1 : 0) + '_' + sat;
  if (GL.has(k)) return GL.get(k);
  let cv = null;
  try {
    cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(64, 64) : document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (core) { gr.addColorStop(0, hsl(h, 100, 97)); gr.addColorStop(.22, hsl(h, sat, l + 10, .9)); gr.addColorStop(.55, hsl(h, sat, l, .3)); }
    else { gr.addColorStop(0, hsl(h, sat, l, .9)); gr.addColorStop(.6, hsl(h, sat, l, .35)); }
    gr.addColorStop(1, hsl(h, sat, l, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  } catch (e) { cv = null; }
  GL.set(k, cv); return cv;
}
function blob(c, x, y, r, h, l = 60, a = 1, core = true, sat = 100) {
  const s = sprite(h, l, core, sat);
  if (s) { c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(s, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  else { c.fillStyle = hsl(h, sat, l, a * .6); c.beginPath(); c.arc(x, y, r * .6, 0, TAU); c.fill(); }
}
/* meia-lua afilada (corte de espada) entre os ângulos u0..u1 de um arco */
function crescent(c, x, y, r, a0, a1, u0, u1, th, fill, N = 20) {
  const o = [], n = [];
  for (let i = 0; i <= N; i++) {
    const q = i / N, an = a0 + (a1 - a0) * (u0 + (u1 - u0) * q), t = th * Math.pow(Math.sin(Math.PI * q), .7);
    o.push([x + Math.cos(an) * (r + t * .35), y + Math.sin(an) * (r + t * .35)]); n.push([x + Math.cos(an) * (r - t * .65), y + Math.sin(an) * (r - t * .65)]);
  }
  c.beginPath(); o.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  for (let i = N; i >= 0; i--) c.lineTo(n[i][0], n[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
/* fita afunilada (rastro de projétil) */
function ribbon(c, P, wm, h) {
  const n = P.length; if (n < 2) return; const A = [], B = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, w = wm * (i / (n - 1));
    A.push([P[i][0] + Math.cos(an) * w, P[i][1] + Math.sin(an) * w]); B.push([P[i][0] - Math.cos(an) * w, P[i][1] - Math.sin(an) * w]);
  }
  c.beginPath(); A.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  for (let i = n - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]);
  c.closePath(); c.fillStyle = hsl(h, 100, 62, .5); c.fill();
}

/* ícones vetoriais (unidade ~1 = raio) desenhados em código: escudo, espada, machado, caveira etc. */
function icon(c, n, s, h, a = 1) {
  c.save(); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
  const d = hsl(h, 55, 28, a), m = hsl(h, 65, 52, a), l = hsl(h, 75, 74, a), e = hsl(h, 60, 94, a);
  const fs = (fill, st, lw = .08) => { c.fillStyle = fill; c.fill(); if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(); } };
  const poly = pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
  switch (n) {
    case 'shield': {
      const P = (k = 1) => { c.beginPath(); c.moveTo(-.8 * k, -.85 * k); c.lineTo(.8 * k, -.85 * k); c.lineTo(.8 * k, .05 * k); c.bezierCurveTo(.8 * k, .55 * k, .35 * k, .85 * k, 0, 1.05 * k); c.bezierCurveTo(-.35 * k, .85 * k, -.8 * k, .55 * k, -.8 * k, .05 * k); c.closePath(); };
      P(1); fs(d, e, .11); P(.8); fs(m);
      c.beginPath(); c.moveTo(0, -.68); c.lineTo(.64, -.68); c.lineTo(.64, .05); c.bezierCurveTo(.64, .42, .3, .66, 0, .82); c.closePath(); c.fillStyle = hsl(h, 65, 38, a * .75); c.fill();
      c.strokeStyle = e; c.lineWidth = .13; c.beginPath(); c.moveTo(0, -.5); c.lineTo(0, .5); c.moveTo(-.4, -.1); c.lineTo(.4, -.1); c.stroke();
      c.fillStyle = e; [[-.64, -.7], [.64, -.7]].forEach(q => { c.beginPath(); c.arc(q[0], q[1], .07, 0, TAU); c.fill(); }); break;
    }
    case 'dagger': c.scale(.8, .8); c.translate(0, .1);
    case 'sword':
      poly([[0, -1.15], [.16, -.6], [.16, .38], [-.16, .38], [-.16, -.6]]); fs(l, e, .06);
      c.beginPath(); c.moveTo(0, -1.05); c.lineTo(0, .34); c.strokeStyle = m; c.lineWidth = .06; c.stroke();
      c.beginPath(); c.rect(-.55, .38, 1.1, .15); fs(m, e, .06); c.beginPath(); c.rect(-.07, .53, .14, .4); fs(d, e, .05); c.beginPath(); c.arc(0, 1, .12, 0, TAU); fs(m, e, .05); break;
    case 'axe':
      c.beginPath(); c.rect(-.07, -.95, .14, 1.95); fs(hsl(28, 45, 30, a), hsl(28, 40, 60, a), .05);
      [1, -1].forEach(k => { c.beginPath(); c.moveTo(.07 * k, -.92); c.bezierCurveTo(.95 * k, -1.05, 1.1 * k, .05, .07 * k, .02); c.closePath(); fs(l, e, .07); c.beginPath(); c.moveTo(.2 * k, -.7); c.quadraticCurveTo(.75 * k, -.6, .55 * k, -.2); c.strokeStyle = e; c.lineWidth = .05; c.stroke(); }); break;
    case 'skull':
      c.beginPath(); c.arc(0, -.15, .68, 0, TAU); fs(hsl(h, 20, 88, a), m, .06);
      c.beginPath(); c.rect(-.38, .3, .76, .46); fs(hsl(h, 20, 84, a), m, .06);
      c.fillStyle = hsl(h, 60, 12, a); [-.27, .27].forEach(x => { c.beginPath(); c.arc(x, -.18, .2, 0, TAU); c.fill(); }); poly([[0, .05], [-.09, .2], [.09, .2]]); c.fill();
      c.strokeStyle = hsl(h, 40, 30, a); c.lineWidth = .05; c.beginPath(); [-.15, 0, .15].forEach(x => { c.moveTo(x, .42); c.lineTo(x, .74); }); c.stroke(); break;
    case 'eye':
      c.beginPath(); c.moveTo(-1, 0); c.quadraticCurveTo(0, -.95, 1, 0); c.quadraticCurveTo(0, .95, -1, 0); c.closePath(); fs(hsl(h, 25, 94, a), m, .1);
      c.beginPath(); c.arc(0, 0, .4, 0, TAU); fs(hsl(h, 100, 52, a), d, .05); c.beginPath(); c.arc(0, 0, .17, 0, TAU); c.fillStyle = hsl(h, 60, 10, a); c.fill();
      c.beginPath(); c.arc(-.12, -.12, .07, 0, TAU); c.fillStyle = e; c.fill(); break;
    case 'cross': poly([[-.19, -.92], [.19, -.92], [.19, -.19], [.92, -.19], [.92, .19], [.19, .19], [.19, .92], [-.19, .92], [-.19, .19], [-.92, .19], [-.92, -.19], [-.19, -.19]]); fs(l, e, .08);
      c.beginPath(); c.moveTo(0, -.7); c.lineTo(0, .7); c.moveTo(-.7, 0); c.lineTo(.7, 0); c.strokeStyle = e; c.lineWidth = .08; c.stroke(); break;
    case 'drop':
      c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(.55, -.25, .7, .1, .7, .4); c.arc(0, .4, .7, 0, Math.PI); c.bezierCurveTo(-.7, .1, -.55, -.25, 0, -1); c.closePath(); fs(hsl(h, 80, 42, a), hsl(h, 80, 80, a), .07);
      c.beginPath(); c.ellipse(-.25, .3, .1, .22, .4, 0, TAU); c.fillStyle = hsl(h, 90, 90, a * .8); c.fill(); break;
    case 'crown': poly([[-.9, .6], [-.9, -.4], [-.45, .1], [0, -.7], [.45, .1], [.9, -.4], [.9, .6]]); fs(hsl(h, 100, 56, a), e, .08);
      c.beginPath(); c.rect(-.9, .45, 1.8, .22); fs(hsl(h, 90, 42, a), e, .05); c.fillStyle = e; [[-.9, -.4], [0, -.7], [.9, -.4]].forEach(q => { c.beginPath(); c.arc(q[0], q[1], .1, 0, TAU); c.fill(); }); break;
    case 'arrow':
      c.strokeStyle = e; c.lineWidth = .1; c.beginPath(); c.moveTo(0, .95); c.lineTo(0, -.6); c.stroke(); poly([[0, -1.15], [.3, -.55], [-.3, -.55]]); fs(l, e, .06);
      poly([[0, .95], [.25, .6], [0, .7]]); fs(m); poly([[0, .95], [-.25, .6], [0, .7]]); fs(m); break;
    case 'flame': {
      const F = (k, y) => { c.beginPath(); c.moveTo(0, -k + y); c.bezierCurveTo(.2 * k, -.5 * k + y, .8 * k, -.2 * k + y, .7 * k, .35 * k + y); c.bezierCurveTo(.65 * k, .8 * k + y, .2 * k, k + y, 0, k + y); c.bezierCurveTo(-.2 * k, k + y, -.7 * k, .8 * k + y, -.7 * k, .35 * k + y); c.bezierCurveTo(-.8 * k, -.1 * k + y, -.3 * k, -.3 * k + y, 0, -k + y); c.closePath(); };
      F(1, 0); fs(hsl(h, 100, 48, a), hsl(h + 15, 100, 72, a), .07); F(.62, .28); fs(hsl(h + 18, 100, 66, a)); F(.3, .55); fs(hsl(h + 30, 100, 92, a)); break;
    }
    case 'snow':
      c.strokeStyle = e; c.lineWidth = .1; c.beginPath();
      for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3, cx = Math.cos(an), sy = Math.sin(an); c.moveTo(0, 0); c.lineTo(cx * .95, sy * .95);
        [-.55, .55].forEach(o => { c.moveTo(cx * .6, sy * .6); c.lineTo(Math.cos(an + o) * .88, Math.sin(an + o) * .88); }); }
      c.stroke(); c.beginPath(); c.arc(0, 0, .16, 0, TAU); fs(l, e, .04); break;
    case 'bolt': poly([[.22, -1], [-.6, .12], [-.05, .12], [-.3, 1], [.62, -.22], [.05, -.22]]); fs(hsl(h, 100, 62, a), e, .06); break;
    case 'bomb':
      c.beginPath(); c.arc(0, .25, .68, 0, TAU); fs(hsl(h, 15, 18, a), hsl(h, 30, 55, a), .07);
      c.beginPath(); c.arc(-.22, .02, .18, 0, TAU); c.fillStyle = hsl(h, 20, 60, a * .6); c.fill();
      c.beginPath(); c.rect(-.16, -.55, .32, .2); fs(hsl(h, 10, 30, a), hsl(h, 30, 60, a), .05);
      c.strokeStyle = hsl(30, 60, 70, a); c.lineWidth = .08; c.beginPath(); c.moveTo(0, -.55); c.quadraticCurveTo(.3, -.85, .5, -.75); c.stroke();
      c.fillStyle = hsl(45, 100, 80, a); c.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = i % 2 ? .08 : .24; c.lineTo(.5 + Math.cos(an) * rr, -.78 + Math.sin(an) * rr); } c.closePath(); c.fill(); break;
    case 'reticle':
      c.strokeStyle = hsl(h, 100, 66, a); c.lineWidth = .09; c.beginPath(); c.arc(0, 0, .7, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, .3, 0, TAU); c.stroke();
      c.beginPath(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => { c.moveTo(x * .45, y * .45); c.lineTo(x * 1.05, y * 1.05); }); c.stroke(); c.fillStyle = e; c.beginPath(); c.arc(0, 0, .07, 0, TAU); c.fill(); break;
    case 'trap':
      c.beginPath(); c.arc(0, 0, .78, 0, TAU); c.strokeStyle = m; c.lineWidth = .17; c.stroke(); c.strokeStyle = e; c.lineWidth = .04; c.beginPath(); c.arc(0, 0, .86, 0, TAU); c.stroke();
      for (let i = 0; i < 10; i++) { const an = i * TAU / 10; poly([[Math.cos(an - .14) * .7, Math.sin(an - .14) * .7], [Math.cos(an) * .22, Math.sin(an) * .22], [Math.cos(an + .14) * .7, Math.sin(an + .14) * .7]]); fs(l, e, .03); }
      c.beginPath(); c.arc(0, 0, .12, 0, TAU); fs(d, e, .04); break;
  }
  c.restore();
}
function bk(u) { return 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); }

export class SkillFX {
  constructor(o = {}) {
    this.fx = []; this.p = []; this.shake = 0; this.flash = 0; this.hitstop = 0; this.sheets = {};
    this.S = o.scale || 1; this.ground = o.ground; this.gy = 22; this.onHit = o.onHit || null; this.cinematic = o.cinematic !== false;
    this.boost = 1; this.sp = new Map(); this.z = 0; this.zv = 0; this.focus = null; this.slowT = 0; this.timeScale = 1;
    this.dimT = 0; this.dimH = 50; this.fl = 0; this.flH = 50; this.banner = null; this.cast = null; this.I = o.intensity ?? 1.5; this.r = 0; this.rv = 0; this.zt = 0; this.ult = false;
  }
  get scale() { return this.S; } set scale(v) { this.S = v || 1; }
  get active() { return this.fx.length > 0 || this.p.length > 0; }
  has(name) { return !!CATALOG[slug(name)]; }
  isSupport(name) { const k = CATALOG[slug(name)]; return !!k && (['buff', 'shield', 'taunt', 'heal'].includes(k.t) || !!k.p.self); }
  shakeOffset() { const s = this.shake * Math.sqrt(this.S); return s > .3 ? { x: R(-s, s), y: R(-s, s) } : { x: 0, y: 0 }; }
  consumeHitstop() { const h = this.hitstop; this.hitstop = 0; return h; }

  play(name, o = {}) {
    const k = CATALOG[slug(name)]; if (!k) return false;
    const S = this.S; this.gy = (this.ground ?? 22 * S) / S;
    const f = o.from || { x: 70 * S, y: 150 * S }, t = o.to || f, a = { x: f.x / S, y: f.y / S }, b = { x: t.x / S, y: t.y / S };
    const lv = k.lv || 1, sup = this.isSupport(name), hue = k.p.h ?? (k.p.hs ? k.p.hs[0] : 50), boost = [1, 1, 1.25, 1.6][lv] * Math.sqrt(this.I);
    const wu = [0, .12, .2, .45][lv] * (sup ? .6 : 1) * (o.windup ?? 1), dir = Math.sign(b.x - a.x) || 1, g = { a, b, s: o.scale || 1 }, shs = [].concat(this.sheets[slug(name)] || SHEETS[slug(name)] || []), sh = shs.find(x => x.replace) || shs[0];
    shs.forEach(cf => { if (cf.img && !cf.img.src) cf.img.src = cf.src; });
    const art = shs.length > 0;
    this.boost = boost; if (!art) this.charge(a.x, a.y, wu, hue, lv); this.kick(o.casterId, 0, 0, -.1);
    if (lv === 3 && this.cinematic) { this.banner = { text: k.name, t: 0, d: wu + .95, h: hue }; if (!art) this.dimT = Math.max(this.dimT, wu + .85); this.dimH = hue; this.zt = .05; this.focus = { x: (a.x + b.x) / 2 * S, y: (a.y + b.y) / 2 * S }; }
    this.at(wu, () => {
      this.boost = boost; this.ult = lv === 3; this.zt = 0; this.flH = hue; this.cast = { t: o.targetId, dir };
      this.kick(o.casterId, (['melee', 'dash', 'shadow'].includes(k.t) || k.p.lunge || k.p.mode === 'swing') ? dir * (16 + lv * 8) : -dir * 4, 0, .18);
      if (!art && lv >= 2) this.ring(a.x, a.y + this.gy, 8, 50 * boost, .4, hue, 3, 70, .35);
      if (!art && lv === 3) { this.fl = Math.max(this.fl, .3); }
      const lead = shs.reduce((m, c) => Math.max(m, c.bolt ? (c.delay || 0) + (c.dur || .26) : c.where === 'path' ? (c.delay || 0) + .5 : 0), 0), code = () => { T[k.t].call(this, g, k.p); if (k.p.ico && k.t !== 'icon') this.iconFx(g, k.p, true); };
      if (!shs.length) code();
      else shs.forEach(cf => { if (cf.bolt) return; const D = cf.dur || .6, t = (cf.delay || 0) + (cf.where === 'path' ? .55 : cf.where === 'caster' ? .3 : .5) * D; this.at(t, () => this.spriteImpact(cf, a, b)); });
      shs.forEach(cf => { const go = () => cf.bolt ? this.bolt(cf, a, b) : this.sheet(cf, a, b, dir); cf.delay ? this.at(cf.delay, go) : go(); });
    });
    return true;
  }
  /* carga antes da skill: partículas convergindo + brilho + anel fechando */
  charge(x, y, d, h, lv) {
    if (d <= 0) return; const sc = 1 + lv * .22;
    this.run(d, (dt, k) => {
      for (let i = 0; i < lv + 1; i++) { const an = R(0, TAU), rr = R(34, 60) * sc; this.emit(x + Math.cos(an) * rr, y + Math.sin(an) * rr, 1, { h: [h - 12, h + 12], s: [rr / .22, rr / .22], a: [an + Math.PI, an + Math.PI], l: [.22, .22], r: [1.5, 3.2], drag: 1, sh: i % 2 ? 'star' : undefined }); }
    }, (c, k) => {
      c.globalCompositeOperation = 'lighter'; blob(c, x, y, (10 + 26 * k) * sc, h, 55, .3 + .5 * k);
      c.strokeStyle = hsl(h, 100, 80, .25 + .5 * k); c.lineWidth = 2 + lv; c.beginPath(); c.arc(x, y, (46 * (1 - k) + 8) * sc, 0, TAU); c.stroke();
    });
  }
  /* "molas" para o jogo: empurra/estica sprites. Use offsetOf(id) ao desenhar o sprite */
  kick(id, dx, dy, ds) {
    if (!id) return; let o = this.sp.get(id);
    if (!o) { o = { x: 0, y: 0, s: 0, vx: 0, vy: 0, vs: 0 }; this.sp.set(id, o); }
    o.vx += dx * 13; o.vy += dy * 13; o.vs += ds * 13;
  }
  offsetOf(id) { const o = this.sp.get(id); return o ? { x: o.x * this.S, y: o.y * this.S, s: 1 + o.s } : { x: 0, y: 0, s: 1 }; }
  /* câmera + overlay: chame begin() antes de desenhar o jogo e end() depois de fx.draw() */
  begin(c, w, h) {
    c.save(); const z = 1 + Math.max(-.02, Math.min(.14, this.z));
    if (Math.abs(z - 1) > .001 || Math.abs(this.r) > .0005) { const f = this.focus || { x: w / 2, y: h / 2 }; c.translate(f.x, f.y); c.rotate(this.r); c.scale(z, z); c.translate(-f.x, -f.y); }
    const s = this.shakeOffset(); c.translate(s.x, s.y);
  }
  end(c, w, h) {
    c.restore(); c.save();
    const dim = Math.min(1, this.dimT / .25);
    if (dim > 0) {
      const m = Math.max(w, h), g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, m * .75);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, hsl(this.dimH, 70, 8, .62 * dim)); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 28; i++) { const an = R(0, TAU), r0 = m * R(.3, .45), r1 = m * R(.55, .75); c.strokeStyle = hsl(this.dimH, 100, 85, .18 * dim * R(.3, 1)); c.lineWidth = R(1, 3); c.beginPath(); c.moveTo(w / 2 + Math.cos(an) * r0, h / 2 + Math.sin(an) * r0); c.lineTo(w / 2 + Math.cos(an) * r1, h / 2 + Math.sin(an) * r1); c.stroke(); }
      c.globalCompositeOperation = 'source-over';
    }
    if (this.fl > .01) { c.fillStyle = hsl(this.flH, 100, 90, Math.min(.55, this.fl)); c.fillRect(0, 0, w, h); }
    const b = this.banner;
    if (b) {
      const k = b.t / b.d, e = k < .2 ? 1 - Math.pow(1 - k / .2, 3) : 1, out = k > .8 ? (k - .8) / .2 : 0, fs = Math.round(w * .055), bx = -w * .05 + (1 - e) * -w * .8;
      c.globalAlpha = 1 - out; c.translate(0, h * .24); c.transform(1, 0, -.25, 1, 0, 0);
      const g = c.createLinearGradient(bx, 0, bx + w * 1.1, 0);
      g.addColorStop(0, hsl(b.h, 100, 50, 0)); g.addColorStop(.15, hsl(b.h, 100, 45, .6)); g.addColorStop(.85, hsl(b.h, 100, 45, .6)); g.addColorStop(1, hsl(b.h, 100, 50, 0));
      c.fillStyle = g; c.fillRect(bx, -fs * .8, w * 1.1, fs * 1.5);
      c.font = `italic 900 ${fs}px system-ui,sans-serif`; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.shadowColor = hsl(b.h, 100, 60, 1); c.shadowBlur = fs * .4;
      c.fillText(b.text.toUpperCase(), bx + w * .12 + k * w * .03, -fs * .05);
    }
    c.restore();
  }

  bindSheet(name, cfg) { const img = new Image(); img.src = cfg.src; this.sheets[slug(name)] = { ...cfg, img }; }
  /* toca artes soltas (ataques de chefes): list = [{src,fw,fh,where,size,feet,delay,dur,h,loop,noImpact}] */
  playSheets(list, o = {}) {
    const S = this.S; this.gy = (this.ground ?? 22 * S) / S;
    const f = o.from || { x: 70 * S, y: 150 * S }, t = o.to || f, a = { x: f.x / S, y: f.y / S }, b = { x: t.x / S, y: t.y / S }, dir = Math.sign(b.x - a.x) || 1;
    const shs = [].concat(list).map(c => c.img ? c : { ...c, img: imgFor(c.src) }); shs.forEach(cf => { if (cf.img && !cf.img.src) cf.img.src = cf.src; });
    shs.forEach(cf => { const go = () => this.sheet(cf, a, b, dir); cf.delay ? this.at(cf.delay, go) : go();
      if (!cf.noImpact) { const D = cf.dur || .6, t2 = (cf.delay || 0) + (cf.where === 'path' ? .55 : cf.where === 'caster' ? .3 : .5) * D; this.at(t2, () => this.spriteImpact(cf, a, b)); } });
    return true;
  }
  /* efeito novo que acompanha as artes: clarão, ondas no chão, faíscas e tremor na cor do efeito */
  spriteImpact(cf, a, b) {
    const h = cf.h ?? 50, sz = cf.size || 1.4, rad = sz * 18, self = cf.where === 'caster', p = self ? a : b, gy = this.gy;
    if (self) {
      this.ring(p.x, p.y + gy, 6, rad * 1.2, .45, h, 2, 72, .3);
      this.run(.5, (dt, k) => { if (Math.random() < .35) this.emit(p.x + R(-rad * .6, rad * .6), p.y + gy - R(0, 6), 1, { h: [h - 10, h + 10], s: [18, 50], a: [-Math.PI * .6, -Math.PI * .4], l: [.4, .7], r: [1.2, 2.4], drag: .97 }); }, 0);
      return;
    }
    this.run(.2, 0, (c, k) => { c.globalCompositeOperation = 'lighter'; blob(c, p.x, p.y, rad * (.35 + .6 * k), h, 70, (1 - k) * .5); });
    this.ring(p.x, p.y + gy * .92, 6, rad * 1.4, .35, h, 2, 70, .3);
    this.emit(p.x, p.y, Math.round(4 + sz * 2), { h: [h - 12, h + 12], s: [60, 160], l: [.2, .4], r: [1.2, 2.6], g: 160, drag: .96 });
    this.shake = Math.max(this.shake, 1 + sz);
    if (this.onHit) try { this.onHit({ to: this.cast?.t, power: sz / 1.4 }); } catch (e) {}
  }
  /* projétil de energia do herói até o alvo (cor da skill), antes do impacto desenhado */
  bolt(cf, a, b) {
    const h = cf.h ?? 50, D = cf.dur || .26, r0 = (cf.size || 1) * 9, from = { x: a.x, y: a.y - 4 }, to = { x: b.x, y: b.y - 4 };
    const pos = k => { const e = 1 - Math.pow(1 - k, 2); return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(e * Math.PI) * (cf.arc || 10) }; };
    this.run(D, (dt, k) => { const p = pos(k); this.emit(p.x, p.y, 2, { h: [h - 10, h + 10], s: [10, 40], l: [.15, .35], r: [1.5, 3.5] }); }, (c, k) => {
      c.globalCompositeOperation = 'lighter';
      for (let i = 7; i >= 0; i--) { const kk = Math.max(0, k - i * .035), p = pos(kk); blob(c, p.x, p.y, r0 * (1 - i * .09), h, 60 + (i ? 0 : 20), (1 - i / 8) * .85); }
    });
    this.at(D, () => { this.ring(to.x, to.y, 4, 26 * (cf.size || 1), .3, h, 3); this.shake = Math.max(this.shake, 3); });
  }
  sheet(cf, a, b, dir = 1) {
    const n = cf.frames || 5, where = cf.where || 'target', D = cf.dur || cf.travel || (cf.fps ? n / cf.fps : .6);
    const W = cf.weights || (n === 5 ? [.75, .9, 1, 1.35, 1.1] : Array(n).fill(1)), tot = W.reduce((x, y) => x + y, 0);
    this.run(D, 0, (c, k) => {
      const img = cf.img; if (!img || !img.complete || !img.naturalWidth) return;
      let acc = 0, fi = n - 1; for (let i = 0; i < n; i++) { acc += W[i] / tot; if (k < acc) { fi = i; break; } }
      if (cf.loop) fi = cf.loop[Math.floor(k * D * (cf.lfps || 6)) % cf.loop.length];
      const cols = cf.cols || n, sx = (fi % cols) * cf.fw, sy = Math.floor(fi / cols) * cf.fh;
      const sc = cf.size ? cf.size * 48 / cf.fh : (cf.scale || 1) / this.S, dw = cf.fw * sc, dh = cf.fh * sc;
      const kt = Math.min(1, k * (cf.lead || 1.25));
      if (where === 'path') {   // sai do herói (quadros 1-2), viaja (3) e explode no alvo (4-5)
        const sc2 = cf.size ? cf.size * 48 / cf.fh : 1, dw2 = cf.fw * sc2, dh2 = cf.fh * sc2;
        let q, f, x, yy, s2 = 1, al = 1;
        if (k < .3) { q = k / .3; f = q < .5 ? 0 : 1; x = a.x + (b.x - a.x) * .08; yy = a.y; s2 = .55 + .25 * q; }
        else if (k < .55) { q = (k - .3) / .25; const e = q * q; f = 2; x = a.x + (b.x - a.x) * (.08 + .92 * e); yy = a.y + (b.y - a.y) * e; s2 = .8; }
        else { q = (k - .55) / .45; f = q < .5 ? 3 : 4; x = b.x; yy = b.y; s2 = 1; al = q > .7 ? (1 - q) / .3 : 1; }
        const fy = cf.feet && (k < .3 || k >= .55) ? this.gy - dh2 * s2 / 2 + 4 : 0;
        c.globalAlpha = (cf.alpha ?? 1) * al; c.translate(x, yy + fy); if (dir < 0) c.scale(-1, 1);
        if (k >= .3 && k < .55) { for (let i = 1; i <= 3; i++) { c.globalAlpha = .18 * (4 - i) * al; c.drawImage(cf.img, 2 * cf.fw, 0, cf.fw, cf.fh, -dw2 * s2 / 2 - i * 14 * dir * dir, -dh2 * s2 / 2, dw2 * s2, dh2 * s2); } c.globalAlpha = (cf.alpha ?? 1) * al; }
        c.drawImage(cf.img, f * cf.fw, 0, cf.fw, cf.fh, -dw2 * s2 / 2, -dh2 * s2 / 2, dw2 * s2, dh2 * s2);
        return;
      }
      const p = where === 'travel' ? { x: a.x + (b.x - a.x) * kt, y: a.y + (b.y - a.y) * kt } : where === 'caster' ? a : where === 'mid' ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : b;
      const y = cf.feet ? this.gy - dh / 2 + (cf.sink || 4) : (cf.oy || 0);
      c.globalAlpha = (cf.alpha ?? 1) * (k > .82 ? Math.max(0, (1 - k) / .18) : k < .06 ? k / .06 : 1);
      c.translate(p.x + (cf.ox || 0) * dir, p.y + y);
      if (where === 'travel') { c.rotate(Math.atan2(b.y - a.y, b.x - a.x) * (cf.rot ?? 0)); if (dir < 0) c.scale(-1, 1); }
      else if (dir < 0 && cf.flip !== false) c.scale(-1, 1);
      if (cf.add) c.globalCompositeOperation = 'lighter';
      c.drawImage(img, sx, sy, cf.fw, cf.fh, -dw / 2, -dh / 2, dw, dh);
      if (cf.glow) { c.globalCompositeOperation = 'lighter'; c.globalAlpha *= cf.glow; c.drawImage(img, sx, sy, cf.fw, cf.fh, -dw / 2, -dh / 2, dw, dh); }
    });
  }

  update(dt) {
    const real = dt; if (this.slowT > 0) { this.slowT -= real; this.timeScale = .3; } else this.timeScale = 1; dt *= this.timeScale;
    const old = this.fx; this.fx = []; const keep = [];
    for (const f of old) if (f.u(dt)) keep.push(f);
    this.fx = keep.concat(this.fx);
    for (const p of this.p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d; }
    this.p = this.p.filter(p => p.life > 0);
    this.shake *= Math.exp(-10 * dt); this.flash = Math.max(0, this.flash - dt);
    for (const [id, o] of this.sp) {
      for (const q of ['x', 'y', 's']) { const v = 'v' + q; o[v] += (-180 * o[q] - 14 * o[v]) * real; o[q] += o[v] * real; }
      if (Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.s) + Math.abs(o.vx) + Math.abs(o.vy) + Math.abs(o.vs) < .01) this.sp.delete(id);
    }
    this.zv += (-180 * (this.z - this.zt) - 16 * this.zv) * real; this.z += this.zv * real; this.rv += (-180 * this.r - 16 * this.rv) * real; this.r += this.rv * real;
    this.dimT = Math.max(0, this.dimT - real); this.fl = Math.max(0, this.fl - real * 2.2);
    if (this.banner) { this.banner.t += real; if (this.banner.t >= this.banner.d) this.banner = null; }
  }

  draw(c) {
    c.save(); c.scale(this.S, this.S); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const f of this.fx) if (f.d) { c.save(); f.d(c); c.restore(); }
    let add = null;
    for (const p of this.p) {
      if (p.add !== add) { c.globalCompositeOperation = p.add ? 'lighter' : 'source-over'; add = p.add; }
      const t = p.life / p.max, al = t * (p.al ?? 1), r = p.r * (p.grow ? 1.6 - .6 * t : .4 + .6 * t);
      if (!p.sh) {
        if (p.st) { const sp = Math.hypot(p.vx, p.vy); c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx)); c.scale(1 + Math.min(sp / 50, 5), .45); blob(c, 0, 0, r * 1.8, p.h, p.l, al); c.restore(); }
        else blob(c, p.x, p.y, r * (p.add ? 2.4 : 1.7), p.h, p.l, al * (p.add ? 1 : .8), p.add, p.sat);
      } else {
        c.fillStyle = c.strokeStyle = hsl(p.h, p.sat, p.l, al); c.lineWidth = Math.max(1, r * .5); c.beginPath();
        if (p.sh === 'sq') { c.fillRect(p.x - r * .6, p.y - r * .6, r * 1.2, r * 1.2); continue; }
        if (p.sh === 'star') {
          const tw = .6 + .4 * Math.sin((p.max - p.life) * 30 + p.x), A = r * 1.8 * tw, B = A * .25; c.beginPath();
          for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = i % 2 ? B : A; i ? c.lineTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr) : c.moveTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); }
          c.closePath(); c.fill(); blob(c, p.x, p.y, r * 2.4, p.h, p.l, al * .6); continue;
        }
        if (p.sh === '+') { c.moveTo(p.x - r, p.y); c.lineTo(p.x + r, p.y); c.moveTo(p.x, p.y - r); c.lineTo(p.x, p.y + r); }
        else { const d = p.sh === '^' ? 1 : -1; c.moveTo(p.x - r, p.y + d * r * .5); c.lineTo(p.x, p.y - d * r * .5); c.lineTo(p.x + r, p.y + d * r * .5); }
        c.stroke();
      }
    }
    c.restore();
  }

  /* ---------- primitivas ---------- */
  emit(x, y, n, o) {
    const a = o.a || [0, TAU], s = o.s || [20, 100], l = o.l || [.3, .6], r = o.r || [2, 4], h = o.h, rm = 1 + (this.I - 1) * .5;
    n = Math.max(1, Math.round(n * this.I));
    for (let i = 0; i < n; i++) {
      const an = R(a[0], a[1]), sp = R(s[0], s[1]), lf = R(l[0], l[1]);
      this.p.push({ x: x + (o.dx ? R(-o.dx, o.dx) : 0), y: y + (o.dy ? R(-o.dy, o.dy) : 0), vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, g: o.g || 0, drag: o.drag || .98, life: lf, max: lf, r: R(r[0], r[1]) * rm, h: Array.isArray(h) ? R(h[0], h[1]) : h, l: o.L || 60, sat: o.sat ?? 100, add: o.add !== false, sh: o.sh, grow: o.grow, al: o.al, st: o.st });
    }
  }
  at(d, fn) { let t = 0; this.fx.push({ u: dt => { t += dt; if (t >= d) { fn(); return false; } return true; } }); }
  run(d, fn, draw) { let t = 0; this.fx.push({ u: dt => { t += dt; if (fn) fn(dt, Math.min(t / d, 1), t); return t < d; }, d: draw && (c => draw(c, Math.min(t / d, 1))) }); }

  ring(x, y, r0, r1, d, h, w = 3, L = 65, sy = 1) {
    this.run(d, 0, (c, k) => {
      const e = k * (2 - k), r = r0 + (r1 - r0) * e, f = 1 - k; c.globalCompositeOperation = 'lighter';
      c.beginPath(); c.ellipse(x, y, r, r * sy, 0, 0, TAU);
      c.strokeStyle = hsl(h, 100, L, .28 * f); c.lineWidth = w * 3.2; c.stroke();
      c.strokeStyle = hsl(h, 100, Math.min(L + 25, 95), f); c.lineWidth = w * (1 - k * .5) + .5; c.stroke();
    });
  }
  halo(x, y, r, d, h, al = .5) {
    this.run(d, 0, (c, k) => { const e = k < .2 ? k / .2 : k > .7 ? (1 - k) / .3 : 1; c.globalCompositeOperation = 'lighter'; blob(c, x, y, r * (1.6 + Math.sin(k * 9) * .08), h, 55, al * e); });
  }
  flare(x, y, size, h, d = .28) {
    const rays = [...Array(8 + Math.min(10, Math.round(size / 5)))].map(() => ({ a: R(0, TAU), l: R(.8, 1.6) }));
    this.run(d, 0, (c, k) => {
      const f = 1 - k, e = Math.sqrt(k); c.globalCompositeOperation = 'lighter'; blob(c, x, y, size * (1.2 + e), h, 52, f * .6);
      rays.forEach(q => {
        const L = size * q.l * (.6 + e * 1.4), w = size * .12 * f; c.fillStyle = hsl(h, 80, 88, f); c.beginPath();
        c.moveTo(x + Math.cos(q.a + 1.57) * w, y + Math.sin(q.a + 1.57) * w); c.lineTo(x + Math.cos(q.a) * L, y + Math.sin(q.a) * L); c.lineTo(x + Math.cos(q.a - 1.57) * w, y + Math.sin(q.a - 1.57) * w); c.closePath(); c.fill();
      });
    });
  }

  impact(b, h, pw = 1, kind) {
    pw *= this.boost; const n = Math.round(22 * pw);
    if (kind === 'ice') this.emit(b.x, b.y, n, { h: [190, 210], L: 80, s: [60, 200 * pw], l: [.3, .6], r: [1.5, 3.5], g: 260, sh: 'sq' });
    else if (kind === 'holy') this.emit(b.x, b.y, n, { h: [45, 55], L: 75, s: [30, 130], a: [-2.7, -.4], l: [.4, .8], r: [2, 4], g: -30, sh: '+' });
    else this.emit(b.x, b.y, n, { h: [h - 12, h + 12], s: [60, 230 * pw], l: [.25, .65], r: [1.5, 4], g: 140, st: 1 });
    if (pw >= 1.2) this.emit(b.x, b.y + this.gy - 4, Math.round(6 * pw), { h: [30, 40], L: 45, sat: 30, s: [20, 90], a: [-3, -.1], l: [.4, .8], r: [5, 10], add: false, al: .5, grow: true });
    this.ring(b.x, b.y, 6, 34 * pw + 10, .35, h, 3); this.flare(b.x, b.y, 16 * pw + 8, kind === 'ice' ? 200 : kind === 'holy' ? 48 : h);
    if (pw >= 1.6) { this.at(.08, () => this.ring(b.x, b.y + this.gy, 10, 70 * pw, .5, h, 4, 70, .3)); this.halo(b.x, b.y, 38 * pw, .6, h, .35); }
    if (pw >= 1) this.aftermath(b, h, pw);
    this.shake = Math.max(this.shake, 3.5 * pw); this.flash = Math.max(this.flash, .18 * Math.min(pw, 1.6)); this.hitstop = Math.max(this.hitstop, Math.min(.08, .03 * pw));
    if (pw >= 1.2) { this.zv += Math.min(.07, .018 * pw) * 13; this.focus = { x: b.x * this.S, y: b.y * this.S }; }
    if (pw >= 2) { this.fl = Math.max(this.fl, Math.min(.5, .1 * pw)); this.flH = h; this.rv += R(-1, 1) * Math.min(.03, .008 * pw) * 13; }
    if (this.ult && pw >= 2.4) this.slowT = Math.max(this.slowT, .14);
    if (this.cast && this.cast.t) this.kick(this.cast.t, this.cast.dir * Math.min(24, 9 * pw), 0, -.05 * Math.min(pw, 2));
    if (this.onHit) this.onHit({ to: { x: b.x * this.S, y: b.y * this.S }, power: pw, hue: h, kind: kind || 'hit' });
  }

  /* ícones temáticos: escudo que voa/aparece, machado que balança, espada que cai, caveira, olho... */
  iconFx(g, p, nohit) {
    const { a, b, s } = g, h = p.ih ?? p.h ?? 50, sz = (p.sz || 22) * s, n = p.n || 1, mode = p.mode || 'fly', ico = p.ico, dir = Math.sign(b.x - a.x) || 1;
    const POINT = ico === 'sword' || ico === 'dagger' || ico === 'arrow';
    const G = (c, x, y, rot, sc, al) => { c.save(); c.translate(x, y); c.rotate(rot); c.globalCompositeOperation = 'lighter'; blob(c, 0, 0, sc * sz * 1.9, h, 55, al * .5); c.globalCompositeOperation = 'source-over'; icon(c, ico, Math.max(.001, sc * sz), h, al); c.restore(); };
    const hit = (t, q) => { if (nohit) return; if (p.after) T[p.after.t].call(this, { a, b: t, s }, p.after.p); else this.impact(t, h, (p.pw || 1) * q, p.kind); };
    const flyOne = (f0, t0, last) => {
      const dist = Math.hypot(t0.x - f0.x, t0.y - f0.y), D = Math.max(.24, dist / (p.spd || 620)), arc = (p.arc || 0) * s, hist = [], ang = Math.atan2(t0.y - f0.y, t0.x - f0.x);
      let X = f0.x, Y = f0.y, kk = 0, tt = 0;
      const rot = () => POINT ? ang + Math.PI / 2 : ico === 'flame' ? ang - Math.PI / 2 : ico === 'axe' ? tt * 18 : ico === 'bomb' ? tt * 9 : 0;
      this.run(D, (dt, k, t) => {
        tt = t; kk = Math.pow(k, p.ease || 1.3); X = f0.x + (t0.x - f0.x) * kk; Y = f0.y + (t0.y - f0.y) * kk - Math.sin(kk * Math.PI) * arc;
        hist.push([X, Y]); if (hist.length > 12) hist.shift();
        this.emit(X, Y, 2, { h: [h - 12, h + 12], s: [5, 40], l: [.2, .4], r: [1.5, 3.5], sh: Math.random() < .3 ? 'star' : undefined });
      }, c => { c.globalCompositeOperation = 'lighter'; ribbon(c, hist, sz * .5, h); G(c, X, Y, rot(), .75 + .5 * kk, 1); });
      this.at(D, () => {
        const r0 = rot(); this.run(.32, 0, (c, k) => G(c, t0.x, t0.y, r0, 1.1 + .7 * k, (1 - k) * .9));
        hit(t0, last ? 1 : .5);
      });
    };
    const go = () => {
      if (mode === 'fly') for (let i = 0; i < n; i++) this.at(i * (p.gap ?? .09), () => {
        const sp = n > 1;
        flyOne({ x: a.x + dir * 14 * s, y: a.y + (sp ? R(-12, 12) * s : 0) }, { x: b.x + (sp ? R(-10, 10) * s : 0), y: b.y + (sp ? R(-14, 14) * s : 0) }, i === n - 1);
      });
      else if (mode === 'drop') for (let i = 0; i < n; i++) this.at(i * (p.gap ?? .18), () => {
        const tx = b.x + (n > 1 ? R(-40, 40) * s : 0), ty = b.y - sz * .5, y0 = ty - 130 * s, tilt = R(-.12, .12), D = .26, last = i === n - 1;
        this.run(D + .7, 0, (c, k) => {
          const t = k * (D + .7), fall = Math.min(t / D, 1), y = y0 + (ty - y0) * fall * fall, f = t < D ? 1 : 1 - (t - D) / .7;
          if (t < D) { c.globalCompositeOperation = 'lighter'; ribbon(c, [[tx, y - 100 * s * fall], [tx, y]], sz * .45, h); }
          G(c, tx, y, Math.PI + tilt, 1, f);
        });
        this.at(D, () => { hit({ x: tx, y: b.y }, last ? 1 : .5); this.emit(tx, b.y + this.gy - 4, 12, { h: [30, 42], L: 40, sat: 35, s: [40, 150], a: [-2.8, -.35], g: 400, l: [.4, .8], r: [2, 4], add: false, sh: 'sq' }); });
      });
      else if (mode === 'swing') {
        const px = b.x - dir * 24 * s, py = b.y - 6 * s, W = .2, r = t => t < .12 ? -1.2 - .3 * t / .12 : t < .12 + W ? -1.5 + 3.4 * Math.pow((t - .12) / W, 1.8) : 1.9;
        this.run(.12 + W + .3, 0, (c, k) => {
          const t = k * (.12 + W + .3), f = t > .12 + W + .12 ? 1 - (t - .12 - W - .12) / .18 : 1;
          for (let j = 5; j >= 0; j--) { const rr = r(Math.max(0, t - j * .018)); c.save(); c.translate(px, py); c.rotate(rr * dir); c.translate(0, -sz * .95); G(c, 0, 0, 0, 1, (j ? (1 - j / 6) * .35 : 1) * f); c.restore(); }
        });
        this.at(.12 + W * .85, () => hit(b, 1));
      }
      else if (mode === 'guard') {
        const x = a.x + dir * (p.off ?? 26) * s, y = a.y - 2 * s, D = p.d || 1.5;
        this.ring(x, y, 8, sz * 1.6, .45, h, 3, 70, .8); this.emit(x, y, 14, { h: [h - 10, h + 10], L: 80, s: [40, 120], l: [.3, .6], r: [1.5, 3], sh: 'star' });
        this.run(D, 0, (c, k) => G(c, x, y, 0, (k < .2 ? bk(k / .2) : 1) * (1 + .03 * Math.sin(k * 28)), k > .8 ? (1 - k) / .2 : 1));
        this.at(.6, () => this.ring(x, y, sz * .6, sz * 1.5, .5, h, 2, 75, .9));
      }
      else if (mode === 'hover') {
        const o = p.self ? a : b, D = p.d || 1.1, hy = (p.hy ?? 44) * s;
        this.run(D, 0, (c, k) => G(c, o.x, o.y - hy - k * 8 * s + Math.sin(k * 14) * 1.5 * s, 0, (k < .2 ? bk(k / .2) : 1) * (1 + .05 * Math.sin(k * 20)), k > .75 ? (1 - k) / .25 : 1));
        this.at(.05, () => this.emit(o.x, o.y - hy, 8, { h: [h - 10, h + 10], L: 80, s: [30, 90], l: [.3, .5], r: [1.5, 3], sh: 'star' }));
      }
      else if (mode === 'ground') {
        const x = b.x, y = b.y + this.gy - 2 * s, D = p.d || 1.1;
        this.ring(x, y, 6, sz * 1.2, .4, h, 2, 70, .5);
        this.run(D, 0, (c, k) => { c.translate(x, y); c.scale(1, .5); c.rotate(k * .4); G(c, 0, 0, 0, k < .15 ? bk(k / .15) : 1, (k > .75 ? (1 - k) / .25 : 1) * .95); });
      }
      else if (mode === 'steal') for (let i = 0; i < n; i++) this.at(.15 + i * .09, () => {
        const f0 = { x: b.x + R(-10, 10) * s, y: b.y + R(-14, 14) * s }, t0 = { x: a.x, y: a.y - 6 * s }, D = .5, arc = R(-30, 30) * s, hist = []; let X = f0.x, Y = f0.y;
        this.run(D, (dt, k) => { const e = k * k * (3 - 2 * k); X = f0.x + (t0.x - f0.x) * e; Y = f0.y + (t0.y - f0.y) * e - Math.sin(e * Math.PI) * arc; hist.push([X, Y]); if (hist.length > 10) hist.shift(); },
          (c, k) => { c.globalCompositeOperation = 'lighter'; ribbon(c, hist, sz * .4, h); G(c, X, Y, 0, 1 - k * .45, 1); });
        this.at(D, () => { this.emit(t0.x, t0.y, 8, { h: [h - 10, h + 10], s: [20, 90], l: [.2, .4], r: [1.5, 3], sh: 'star' }); if (i === n - 1) this.ring(a.x, a.y, 6, 30 * s, .4, h, 2); });
      });
      else if (mode === 'orbit') {
        const R0 = (p.r || 34) * s, fly = p.fly !== false, D = fly ? .5 : (p.d || 1.1), list = [...Array(n)].map((_, i) => ({ an: i * TAU / n, x: a.x, y: a.y }));
        this.run(D, (dt) => list.forEach(q => { q.an += dt * 10; q.x = a.x + Math.cos(q.an) * R0; q.y = a.y + Math.sin(q.an) * R0 * .8; if (Math.random() < .5) this.emit(q.x, q.y, 1, { h: [h - 10, h + 10], s: [5, 25], l: [.2, .35], r: [1.5, 2.5] }); }),
          (c, k) => { const e = k < .15 ? k / .15 : !fly && k > .8 ? (1 - k) / .2 : 1; list.forEach(q => G(c, q.x, q.y, q.an + Math.PI, e, e)); });
        if (fly) this.at(D, () => list.forEach((q, i) => this.at(i * .07, () => flyOne({ x: q.x, y: q.y }, { x: b.x + R(-10, 10) * s, y: b.y + R(-14, 14) * s }, i === n - 1))));
      }
    };
    p.delay ? this.at(p.delay, go) : go();
  }

  /* resto do impacto que fica no ar: brasas e fumaça (fogo/sangue), neve (gelo), bolhas (veneno), fumaça roxa (sombra) */
  aftermath(b, h, pw) {
    const hh = ((h % 360) + 360) % 360, n = Math.round(8 * pw);
    if (hh < 65 || hh > 335) {
      this.emit(b.x, b.y, n, { dx: 20, h: [h - 8, h + 14], L: 62, s: [10, 50], a: [-2.2, -.9], l: [.8, 1.6], r: [1.5, 3], g: -30, sh: 'star' });
      this.emit(b.x, b.y, Math.round(n * .6), { dx: 22, h: [0, 20], L: 25, sat: 10, s: [8, 25], a: [-2, -1.1], l: [.9, 1.6], r: [8, 14], add: false, al: .45, grow: true, g: -20 });
    } else if (hh >= 170 && hh <= 225) this.emit(b.x, b.y - 10, n, { dx: 30, h: [190, 205], L: 88, s: [10, 40], a: [0, TAU], l: [.9, 1.6], r: [1.5, 3], g: 25, sh: 'star' });
    else if (hh >= 80 && hh < 170) this.emit(b.x, b.y, n, { dx: 20, h: [hh - 10, hh + 10], L: 50, s: [10, 35], a: [-2.3, -.8], l: [.8, 1.4], r: [3, 6], add: false, al: .6, g: -40 });
    else if (hh >= 240 && hh < 320) {
      this.emit(b.x, b.y, Math.round(n * .8), { dx: 20, h: [hh - 10, hh + 10], L: 30, sat: 60, s: [10, 40], a: [-2.4, -.7], l: [.9, 1.6], r: [8, 14], add: false, al: .5, grow: true, g: -15 });
      this.emit(b.x, b.y, Math.round(n * .5), { dx: 20, h: [hh - 10, hh + 10], L: 75, s: [10, 40], a: [-2.4, -.7], l: [.7, 1.3], r: [1.5, 3], sh: 'star', g: -20 });
    } else this.emit(b.x, b.y, n, { dx: 20, h: [hh - 10, hh + 10], L: 70, s: [10, 50], a: [-2.4, -.7], l: [.7, 1.4], r: [1.5, 3], sh: 'star', g: -25 });
  }

  slash(x, y, r, a0, a1, d, h, w = 4) {
    this.run(d, (dt, k) => {
      const e = Math.min(k * 1.8, 1), an = a0 + (a1 - a0) * e, tg = an + (a1 < a0 ? -1.57 : 1.57);
      if (k < .6) this.emit(x + Math.cos(an) * r, y + Math.sin(an) * r, 2, { h: [h - 10, h + 10], s: [40, 160], a: [tg - .5, tg + .5], l: [.15, .3], r: [1, 2.5], st: 1 });
    }, (c, k) => {
      const e = Math.min(k * 1.8, 1), f = 1 - k, u0 = Math.max(0, e - .8), an = a0 + (a1 - a0) * e; c.globalCompositeOperation = 'lighter';
      crescent(c, x, y, r, a0, a1, u0, e, w * 5.5 * f + 2, hsl(h, 100, 58, .5 * f));
      crescent(c, x, y, r, a0, a1, u0, e, w * 3 * f + 1, hsl(h, 90, 75, .85 * f));
      crescent(c, x, y, r, a0, a1, Math.max(u0, e - .55), e, w * 1.4 * f + .6, hsl(h, 40, 98, f));
      crescent(c, x, y, r * 1.14, a0, a1, Math.max(0, u0 - .1), Math.max(0, e - .12), w * 3 * f + 1, hsl(h, 100, 60, .28 * f));
      blob(c, x + Math.cos(an) * r, y + Math.sin(an) * r, w * 3.2, h, 65, f * .9);
    });
  }

  bolt(x0, y0, x1, y1, d, h, w = 2.5, amp = 16) {
    let pts = [], forks = [], lt = -1;
    const jag = (ax, ay, bx, by, n, am) => { const o = []; for (let i = 0; i <= n; i++) { const k = i / n, m = i > 0 && i < n; o.push([ax + (bx - ax) * k + (m ? R(-am, am) : 0), ay + (by - ay) * k + (m ? R(-am, am) * .4 : 0)]); } return o; };
    const gen = () => { pts = jag(x0, y0, x1, y1, 9, amp); forks = []; for (let i = 0; i < 2; i++) { const q = pts[2 + Math.floor(R(0, 5))]; forks.push(jag(q[0], q[1], q[0] + R(-40, 40), q[1] + R(20, 60) * (y1 >= y0 ? 1 : -1), 4, amp * .7)); } };
    this.run(d, (dt, k, t) => { if (t - lt > .05) { lt = t; gen(); } }, (c, k) => {
      const f = 1 - k; c.globalCompositeOperation = 'lighter';
      const line = (P, lw, al, L) => { c.strokeStyle = hsl(h, 100, L, al); c.lineWidth = lw; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
      line(pts, w * 7, .18 * f, 60); line(pts, w * 3.2, .4 * f, 70); line(pts, w, f, 96);
      forks.forEach(F => { line(F, w * 2, .3 * f, 70); line(F, w * .6, f, 96); });
      blob(c, x1, y1, w * 9, h, 60, f);
    });
  }

  pillar(x, y, w, d, h, sh = '+') {
    this.run(d, (dt, k) => { if (k < .8) this.emit(x + R(-w, w), y + R(-20, 20), 1, { h: [h - 8, h + 8], L: 75, a: [-1.7, -1.4], s: [40, 90], l: [.4, .8], r: [1.5, 3], sh }); }, (c, k) => {
      const e = k < .25 ? k / .25 : 1 - (k - .25) / .75, ww = w * e; c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(x - ww, 0, x + ww, 0);
      g.addColorStop(0, hsl(h, 90, 60, 0)); g.addColorStop(.35, hsl(h, 90, 68, .5 * e)); g.addColorStop(.5, hsl(h, 100, 95, .95 * e)); g.addColorStop(.65, hsl(h, 90, 68, .5 * e)); g.addColorStop(1, hsl(h, 90, 60, 0));
      c.fillStyle = g; c.fillRect(x - ww, -10, ww * 2, y + this.gy + 10); blob(c, x, y + this.gy, ww * 3.2, h, 60, e * .8);
    });
  }

  glyph(x, y, r, d, h, sides = 6) {
    this.run(d, 0, (c, k) => {
      const e = k < .15 ? k / .15 : k > .8 ? (1 - k) / .2 : 1; c.globalCompositeOperation = 'lighter';
      c.translate(x, y + this.gy); c.scale(1, .35); blob(c, 0, 0, r * 1.3, h, 55, .35 * e);
      c.strokeStyle = hsl(h, 70, 65, e); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r * .82, 0, TAU);
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + k * 1.5; c.moveTo(Math.cos(a) * r * .82, Math.sin(a) * r * .82); c.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95); }
      c.stroke(); c.strokeStyle = hsl(h, 100, 88, e); c.lineWidth = 2; c.beginPath();
      for (let i = 0; i <= sides; i++) { const a = i * TAU / sides + k * 3; i ? c.lineTo(Math.cos(a) * r * .7, Math.sin(a) * r * .7) : c.moveTo(Math.cos(a) * r * .7, Math.sin(a) * r * .7); }
      c.stroke();
    });
  }

  spikes(x, y, n, rad, hgt, d, h, o = {}) {
    const L = o.L ?? 75, sat = o.sat ?? 70, list = [...Array(n)].map(() => ({ x: x + (n > 1 ? R(-rad, rad) : 0), h: hgt * R(.7, 1.2), w: R(5, 9) }));
    this.run(d, 0, (c, k) => {
      const e = k < .25 ? k / .25 : 1, f = k > .85 ? (1 - k) / .15 : 1, yb = y + this.gy;
      list.forEach(s => {
        const hh = s.h * e;
        c.fillStyle = hsl(h, sat, L + 8, .9 * f); c.beginPath(); c.moveTo(s.x - s.w, yb); c.lineTo(s.x, yb - hh); c.lineTo(s.x, yb); c.closePath(); c.fill();
        c.fillStyle = hsl(h, sat, L - 18, .9 * f); c.beginPath(); c.moveTo(s.x + s.w, yb); c.lineTo(s.x, yb - hh); c.lineTo(s.x, yb); c.closePath(); c.fill();
        c.strokeStyle = hsl(h, sat, 95, f); c.lineWidth = 1.2; c.beginPath(); c.moveTo(s.x - s.w, yb); c.lineTo(s.x, yb - hh); c.lineTo(s.x + s.w, yb); c.stroke();
      });
      c.globalCompositeOperation = 'lighter'; blob(c, x, yb, rad * 1.4 + 10, h, 60, .35 * f);
    });
    if (o.shatter !== false) this.at(d * .85, () => this.emit(x, y + 10, n * 3, { h: [h - 10, h + 10], L: 85, s: [40, 160], a: [-3, -.1], g: 300, l: [.3, .6], r: [1.5, 3], sh: 'sq' }));
  }

  proj(a, b, o = {}) {
    const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1, ext = o.pierce ? 70 : 0;
    const ex = b.x + dx / dist * ext, ey = b.y + dy / dist * ext, D = o.dur || Math.max(.2, (dist + ext) / (o.spd || 460)), hk = dist / (dist + ext);
    const h = o.h ?? 30, sz = o.sz || 5, arc = o.arc || 0, shape = o.shape || 'orb';
    let t = 0, X = a.x, Y = a.y, px = X, py = Y, ang = Math.atan2(dy, dx), done = false; const hist = [];
    this.fx.push({
      u: dt => {
        t += dt; const k = Math.min(t / D, 1); px = X; py = Y;
        const kk = shape === 'orb' ? Math.pow(k, 1.5) : k; X = a.x + (ex - a.x) * kk; Y = a.y + (ey - a.y) * kk - Math.sin(kk * Math.PI) * arc;
        if (Math.hypot(X - px, Y - py) > .01) ang = Math.atan2(Y - py, X - px);
        hist.push([X, Y]); if (hist.length > 12) hist.shift();
        if (shape === 'orb' && Math.random() < .7) this.emit(X + R(-sz, sz), Y + R(-sz, sz), 1, { h: [h - 10, h + 10], L: 80, s: [10, 40], a: [0, TAU], l: [.25, .5], r: [1.5, 2.5], sh: 'star' });
        const tr = o.trail ?? 3; if (tr) this.emit(X, Y, tr, { h: [h - 10, h + 10], s: [5, 35], l: [.15, .35], r: [sz * .3, sz * .7] });
        if (!done && k >= hk) { done = true; if (o.done) o.done(X, Y); }
        return k < 1;
      },
      d: c => {
        if (shape === 'none') return;
        c.globalCompositeOperation = 'lighter'; ribbon(c, hist, sz * (shape === 'orb' ? 1.6 : .7), h);
        c.translate(X, Y); c.rotate(ang);
        if (shape === 'orb') { const pu = 1 + .15 * Math.sin(t * 40); blob(c, 0, 0, sz * 3.4 * pu, h, 55, .8); blob(c, 0, 0, sz * 1.5 * pu, h, 80, 1); }
        else if (shape === 'ghost') { c.globalCompositeOperation = 'source-over'; c.strokeStyle = hsl(h, 60, 70, .6); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, sz, 0, TAU); c.stroke(); blob(c, 0, 0, sz * 1.6, h, 40, .35); }
        else {
          const L = shape === 'spear' ? sz * 5 : shape === 'bullet' ? sz * 2.2 : sz * 3.4;
          c.strokeStyle = hsl(h, o.sat ?? 30, 85); c.lineWidth = shape === 'spear' ? 3 : shape === 'bullet' ? sz * .7 : 2;
          c.beginPath(); c.moveTo(-L, 0); c.lineTo(0, 0); c.stroke();
          if (shape !== 'bullet') { c.fillStyle = hsl(h, o.sat ?? 60, 90); c.beginPath(); c.moveTo(sz * .9, 0); c.lineTo(-sz * .4, -sz * .5); c.lineTo(-sz * .4, sz * .5); c.closePath(); c.fill(); }
          blob(c, 0, 0, sz * (shape === 'arrow' ? 1.6 : 2.6), h, 70, shape === 'arrow' ? .5 : .8);
        }
      }
    });
  }
}

/* ---------- arquétipos (cada skill do catálogo aponta para um deles) ---------- */
const T = {
  icon(g, p) { this.iconFx(g, p, false); },
  melee(g, p) {
    const { b, s } = g, n = p.n || 1, gap = p.gap ?? .11, r = (p.r || 30) * s * 1.3, h = p.h ?? 30;
    for (let i = 0; i < n; i++) this.at(i * gap, () => {
      const last = i === n - 1, flip = p.rand ? Math.random() < .5 : i % 2, rot = p.rand ? R(-.6, .6) : 0;
      const a0 = (flip ? -.8 : -2.3) + rot, a1 = flip ? a0 - 2.6 : a0 + 2.6, jx = p.rand ? R(-14, 14) * s : 0, jy = p.rand ? R(-12, 12) * s : 0;
      this.slash(b.x + jx, b.y + jy, r * (p.rand ? R(.8, 1.2) : 1), a0, a1, .26, h, p.w || 4);
      this.at(.09, () => {
        this.emit(b.x + jx, b.y + jy, last ? 10 : 4, { h: [h - 10, h + 10], s: [40, 150], l: [.15, .3], r: [1, 3] });
        if (last || !p.rand) this.impact(b, h, (p.pw || 1) * (last ? 1 : .45), p.kind); else this.shake = Math.max(this.shake, 2);
      });
    });
    if (p.fin) this.at(n * gap + .12, () => {
      this.run(.3, 0, (c, k) => { c.strokeStyle = hsl(h, 90, 85, 1 - k); c.lineWidth = 6 * (1 - k) + 1; c.beginPath(); c.moveTo(b.x - 40 * s, b.y - 50 * s); c.lineTo(b.x + 40 * s, b.y + 50 * s); c.moveTo(b.x + 40 * s, b.y - 50 * s); c.lineTo(b.x - 40 * s, b.y + 50 * s); c.stroke(); });
      this.impact(b, h, 2, p.kind); this.shake = 10;
    });
    if (p.dot !== undefined) this.at(.25, () => T.dot.call(this, g, { h: p.dot, d: 1.2 }));
  },
  dash(g, p) {
    const { a, b, s } = g, h = p.h ?? 30, dr = Math.sign(b.x - a.x) || 1;
    this.run(.26, (dt, k) => { const x = a.x + (b.x - 24 * s - a.x) * k; this.emit(x - dr * 10 * s, a.y + R(-20, 20) * s, 4, { h: [h - 8, h + 8], L: 85, s: [200, 380], a: dr > 0 ? [Math.PI - .05, Math.PI + .05] : [-.05, .05], l: [.15, .3], r: [1.5, 3], st: 1 }); });
    this.proj(a, { x: b.x - 24 * s, y: b.y }, { shape: 'none', h, sz: 9 * s, trail: 7, dur: .26, done: () => { if (p.shield) this.ring(b.x - 10 * s, b.y, 6, 34 * s, .35, h, 5, 70); this.impact(b, h, p.pw || 1.3); } });
  },
  shot(g, p) {
    const { a, b, s } = g;
    this.proj(a, b, { shape: p.shape || 'arrow', h: p.h ?? 40, sz: (p.sz || 5) * s, spd: p.spd || 560, arc: (p.arc || 0) * s, pierce: p.pierce, trail: p.trail, sat: p.sat,
      done: () => { this.impact(b, p.h ?? 40, p.pw || .8, p.kind); if (p.dot !== undefined) this.at(.1, () => T.dot.call(this, g, { h: p.dot, d: 1 })); } });
  },
  volley(g, p) {
    const { a, b, s } = g, n = p.n || 4;
    for (let i = 0; i < n; i++) this.at(i * (p.gap ?? .09), () => {
      const t = { x: b.x, y: b.y + R(-(p.spread || 10), p.spread || 10) * s };
      this.proj({ x: a.x, y: a.y + R(-6, 6) * s }, t, { shape: p.shape || 'arrow', h: p.h ?? 50, sz: 5 * s, spd: p.spd || 640, done: () => this.impact(t, p.h ?? 50, p.pw || .5) });
    });
  },
  storm(g, p) {
    const { b, s } = g, n = p.n || 12, D = p.d || 1.2, rad = (p.rad || 70) * s, h = p.h ?? 30;
    if (p.glyph !== undefined) this.glyph(b.x, b.y, rad * .8, D + .3, p.glyph);
    if (p.snow) this.run(D, () => this.emit(b.x + R(-rad, rad), b.y - 110, 2, { h: [195, 210], L: 90, s: [50, 90], a: [1.3, 1.8], l: [.9, 1.4], r: [1, 2.5], g: 120 }));
    for (let i = 0; i < n; i++) this.at(R(0, D), () => {
      const tx = b.x + R(-rad, rad), ty = b.y + R(-rad * .3, rad * .3), q = { x: tx, y: ty };
      if (p.kind === 'bolt') { this.bolt(tx + R(-20, 20), -20, tx, ty - 10, .3, h, p.w || 2, 14); this.impact(q, h, .5); }
      else this.proj({ x: tx + R(20, 50), y: -20 }, q, { shape: p.shape || 'arrow', h, sz: (p.sz || 5) * s, spd: p.spd || 900, trail: p.trail, done: () => this.impact(q, p.ih ?? h, p.pw || .45, p.ik) });
    });
  },
  zap(g, p) {
    const { a, b, s } = g, n = p.n || 1, h = p.h ?? 55;
    for (let i = 0; i < n; i++) this.at(i * .12, () => {
      if (p.sky) this.bolt(b.x + R(-25, 25), -20, b.x, b.y - 14, .4, h, p.w || 3, 16);
      else this.bolt(a.x + 20 * s, a.y, b.x, b.y, .4, h, p.w || 3, 12);
      this.at(.05, () => this.impact(b, h, (p.pw || 1) * (i === n - 1 ? 1 : .5)));
    });
  },
  meteor(g, p) {
    const { b, s } = g, n = p.n || 1, hs = p.hs || [p.h ?? 25];
    for (let i = 0; i < n; i++) this.at(i * (p.gap || .22), () => {
      const h = hs[i % hs.length], tx = b.x + (n > 1 ? R(-45, 45) * s : 0), q = { x: tx, y: b.y };
      this.proj({ x: tx + R(110, 150), y: -40 }, q, { shape: 'orb', h, sz: (p.sz || 11) * s, trail: 6, spd: 700, done: () => {
        this.impact(q, h, p.pw || 2, p.kind); this.ring(tx, b.y + this.gy, 10, 70 * s, .5, h, 4, 65, .4);
        this.emit(tx, b.y + this.gy - 4, 14, { h: [25, 40], L: 35, s: [40, 160], a: [-2.8, -.3], g: 420, l: [.4, .8], r: [2, 4], add: false, sh: 'sq', sat: 40 });
      } });
    });
  },
  aoe(g, p) {
    const o = p.self ? g.a : g.b, s = g.s, h = p.h ?? 30, r = (p.r || 64) * s;
    const go = () => {
      this.impact(o, h, p.pw || 1.6, p.kind); this.ring(o.x, o.y + 8, 8, r, .45, h, 4, 65, .5); this.ring(o.x, o.y, 4, r * .7, .35, p.h2 ?? h, 3);
      this.emit(o.x, o.y, 28, { h: [h - 15, h + 15], s: [r * 1.2, r * 2.4], l: [.2, .45], r: [2, 5], drag: .9 });
    };
    if (p.implode) {
      this.run(.4, () => { for (let i = 0; i < 4; i++) { const an = R(0, TAU); this.emit(o.x + Math.cos(an) * r, o.y + Math.sin(an) * r, 1, { h: [h - 15, h + 15], s: [r * 2.4, r * 2.4], a: [an + Math.PI, an + Math.PI], l: [.4, .4], r: [2, 4] }); } });
      this.at(.42, go);
    } else go();
  },
  freeze(g, p) {
    const { b, s } = g, h = p.h ?? 200;
    this.impact(b, h, p.pw || 1, 'ice'); this.spikes(b.x, b.y, p.n || 5, (p.rad || 22) * s, (p.hgt || 36) * s, p.d || 1, h);
    if (p.ring) this.ring(b.x, b.y + this.gy, 6, p.ring * s, .6, h, 3, 80, .4);
  },
  quake(g, p) {
    const { a, b, s } = g, h = p.h ?? 30, gy = b.y + this.gy, x0 = a.x + 24 * s, x1 = b.x, pts = [];
    for (let i = 0; i <= 14; i++) pts.push([x0 + (x1 - x0) * i / 14, gy + (i && i < 14 ? R(-6, 6) : 0)]);
    this.run(.9, (dt, k) => { if (k < .5) this.emit(x0 + (x1 - x0) * k * 2, gy, 2, { h: [h - 10, h + 10], L: p.red ? 50 : 35, s: [40, 120], a: [-2.6, -.5], g: 380, l: [.3, .6], r: [2, 4], add: false, sat: 50, sh: 'sq' }); }, (c, k) => {
      const e = Math.min(k * 2, 1), f = k > .7 ? (1 - k) / .3 : 1, part = pts.slice(0, Math.max(2, Math.ceil(pts.length * e)));
      c.strokeStyle = hsl(h, 90, 60, f); c.lineWidth = 3; c.beginPath(); part.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke();
      c.strokeStyle = hsl(h, 100, 90, f * .7); c.lineWidth = 1; c.stroke();
    });
    this.at(.45, () => this.impact(b, h, p.pw || 1.6));
  },
  heal(g, p) {
    const { b, s } = g, h = p.h ?? 135, sp = (p.spread || 16) * s, D = p.d || 1, r = (p.r || 46) * s;
    this.halo(b.x, b.y, 34 * s, D, h); this.ring(b.x, b.y + this.gy - 2, 6, r, .7, h, 3, 65, .4); this.at(.3, () => this.ring(b.x, b.y + this.gy - 2, 6, r, .7, h + 15, 3, 70, .4));
    this.run(D, (dt, k) => { if (k < .85) this.emit(b.x, b.y + 18, p.rate || 3, { dx: sp, h: [h - 10, h + 15], L: 70, s: [30, 75], a: [-1.9, -1.2], l: [.6, 1], r: [2.5, 4.5], sh: '+' }); });
    if (p.pillar) this.pillar(b.x, b.y, 18 * s, D, h);
  },
  buff(g, p) {
    const o = g.a, s = g.s, h = p.h ?? 200, sp = (p.spread || 18) * s, D = p.d || 1.1;
    this.halo(o.x, o.y, 34 * s, D, h); this.ring(o.x, o.y + this.gy - 2, 8, (p.r || 38) * s, .5, h, 3, 70, .4);
    this.run(D, (dt, k) => { if (k < .85) this.emit(o.x, o.y + 20, p.rate || 2, { dx: sp, h: [h - 8, h + 8], L: 70, s: [35, 70], a: [-1.75, -1.4], l: [.5, .9], r: [3, 5], sh: p.sh || '^' }); },
      p.aura ? (c, k) => { c.strokeStyle = hsl(h, 80, 65, (1 - k) * .6); c.lineWidth = 3; c.beginPath(); c.ellipse(o.x, o.y, 24 * s * (1 + k * .2), 30 * s * (1 + k * .2), 0, 0, TAU); c.stroke(); } : undefined);
    if (p.pillar) this.pillar(o.x, o.y, 16 * s, D, h);
    if (p.shake) this.shake = p.shake;
  },
  shield(g, p) {
    const o = g.a, s = g.s, h = p.h ?? 210, D = p.d || 1.5, r = (p.r || 34) * s;
    this.halo(o.x, o.y, r * .9, D, h, .35); this.ring(o.x, o.y, 10, r + 14, .5, h, 3);
    if (p.kind === 'wall') this.run(D, 0, (c, k) => {
      const e = k < .2 ? k / .2 : 1, f = k > .75 ? (1 - k) / .25 : 1;
      for (let i = 0; i < 4; i++) { c.fillStyle = hsl(h, 20, 45, f); c.strokeStyle = hsl(h, 40, 80, f); c.lineWidth = 2; c.beginPath(); c.rect(o.x + 28 * s, o.y - 36 * s + i * 22 * s, 12 * s, 20 * s * e); c.fill(); c.stroke(); }
    });
    else this.run(D, 0, (c, k) => {
      const e = k < .15 ? k / .15 : 1, f = k > .8 ? (1 - k) / .2 : 1, hex = p.kind !== 'dome';
      c.translate(o.x, o.y); c.strokeStyle = hsl(h, 70, 72, f); c.fillStyle = hsl(h, 70, 70, .16 * f); c.lineWidth = 3; c.beginPath();
      if (hex) { c.rotate(k * 2); for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3, rr = r * e; i ? c.lineTo(Math.cos(q) * rr, Math.sin(q) * rr) : c.moveTo(Math.cos(q) * rr, Math.sin(q) * rr); } c.closePath(); }
      else c.arc(0, 6 * s, r * 1.15 * e, Math.PI, TAU);
      c.fill(); c.stroke();
    });
    if (p.kind === 'dome' && p.glyph !== undefined) this.glyph(o.x, o.y, r, D, h);
  },
  taunt(g, p) {
    const o = g.a, s = g.s, h = p.h ?? 10, n = p.n || 3;
    for (let i = 0; i < n; i++) this.at(i * .14, () => this.ring(o.x + 10 * s, o.y - 6 * s, 6, (p.r || 50) * s, .5, h, 4, 62));
    this.run(.9, 0, (c, k) => { c.fillStyle = hsl(h, 90, 70, 1 - k); c.font = `bold ${Math.round(26 * s * (1 + k * .3))}px sans-serif`; c.textAlign = 'center'; c.fillText('!', o.x, o.y - 34 * s - k * 16); });
    this.shake = Math.max(this.shake, p.shake || 2);
  },
  pillar(g, p) {
    const { b, s } = g, h = p.h ?? 48, n = p.n || 1;
    if (p.glyph) this.glyph(b.x, b.y, 50 * s, (p.d || .7) + .4, h);
    for (let i = 0; i < n; i++) this.at(i * .2, () => {
      const x = b.x + (n > 1 ? R(-50, 50) * s : 0);
      this.pillar(x, b.y, (p.w || 16) * s, p.d || .7, h, p.sh || '+');
      this.at(.18, () => this.impact({ x, y: b.y }, h, p.pw || 1.1, p.kind || 'holy'));
    });
  },
  mark(g, p) {
    const o = p.self ? g.a : g.b, s = g.s, h = p.h ?? 0, D = p.d || 1;
    this.run(D, 0, (c, k) => {
      const e = k < .4 ? 1 - k / .4 : 0, r = (14 + e * 40) * s, f = k > .8 ? (1 - k) / .2 : 1;
      c.strokeStyle = hsl(h, 100, 65, f); c.lineWidth = 2; c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.stroke();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => { c.beginPath(); c.moveTo(o.x + x * (r - 6), o.y + y * (r - 6)); c.lineTo(o.x + x * (r + 10), o.y + y * (r + 10)); c.stroke(); });
    });
    this.at(.4, () => { this.ring(o.x, o.y, 4, 28 * s, .3, h, 2); this.flash = Math.max(this.flash, .1); });
    if (p.glyph) this.glyph(o.x, o.y, 34 * s, D, h, 5);
  },
  trap(g, p) {
    const { b, s } = g, h = p.h ?? 40;
    this.glyph(b.x, b.y, 30 * s, .9, h, p.sides || 4);
    this.at(.5, () => {
      if (p.freeze) T.freeze.call(this, g, { h: 200, n: 4, rad: 20, hgt: 30, d: .9 });
      else { this.spikes(b.x, b.y, 4, 18 * s, 30 * s, .6, h, { L: 60, sat: 30 }); this.impact(b, h, 1.1); }
      if (p.claw) for (let i = 0; i < 3; i++) this.slash(b.x - 14 * s + i * 14 * s, b.y, 24 * s, -2.2, -.9, .25, h, 3);
    });
  },
  cloud(g, p) {
    const { b, s } = g, h = p.h ?? 110, D = p.d || 1.6, rad = (p.r || 36) * s, sat = p.sat ?? 70, L = p.L || 40;
    if (p.burst) this.emit(b.x, b.y, 22, { h: [h - 5, h + 5], L, sat, s: [20, 90], l: [.6, 1.1], r: [8, 16], add: false, al: .5, grow: true });
    this.run(D, (dt, k) => { if (k < .8) this.emit(b.x, b.y + 8, p.rate || 3, { dx: rad, dy: rad * .35, h: [h - 12, h + 12], L, sat, s: [4, 22], a: [-3.5, -.5], l: [.8, 1.4], r: [8, 16], add: false, al: .4, grow: true }); });
  },
  dot(g, p) {
    const { b, s } = g, h = p.h ?? 110, D = p.d || 1.4;
    if (p.hit) this.impact(b, h, p.hit);
    this.run(D, (dt, k) => {
      if (k > .9) return;
      this.emit(b.x, b.y - 10 * s, p.rate || 2, { dx: 14 * s, h: [h - 8, h + 8], L: p.L || 50, s: [5, 25], a: [1.2, 1.9], l: [.4, .7], r: [2, 3.5], g: 160 });
      if (Math.random() < .15) this.emit(b.x, b.y, 1, { dx: 12 * s, h: [h - 8, h + 8], s: [10, 30], a: [-1.9, -1.2], l: [.4, .7], r: [3, 5], add: false, al: .6 });
    }, (c, k) => { c.strokeStyle = hsl(h, 80, 55, (1 - k) * .5); c.lineWidth = 3; c.beginPath(); c.ellipse(b.x, b.y, 22 * s, 26 * s, 0, 0, TAU); c.stroke(); });
  },
  shadow(g, p) {
    const { a, b, s } = g, h = p.h ?? 265, dest = p.back ? { x: a.x - 60 * s, y: a.y } : { x: b.x - 34 * s, y: b.y };
    const smoke = q => this.emit(q.x, q.y, 16, { h: [h - 10, h + 10], L: 35, s: [10, 70], l: [.4, .8], r: [8, 16], add: false, sat: 60, al: .5, grow: true });
    smoke(a);
    this.proj(a, dest, { shape: 'ghost', h, sz: 20 * s, dur: p.back ? .25 : .3, trail: 2, done: () => {
      smoke(dest);
      if (p.slash) T.melee.call(this, { a: dest, b, s }, { n: p.slash, h: h + 10, rand: p.slash > 2, gap: .08, r: 28 });
    } });
  },
  drain(g, p) {
    const { a, b, s } = g, h = p.h ?? 210, n = p.n || 8;
    this.ring(b.x, b.y, 6, 34 * s, .4, h);
    for (let i = 0; i < n; i++) this.at(i * .07, () => this.proj({ x: b.x + R(-14, 14), y: b.y + R(-18, 18) }, { x: a.x, y: a.y + R(-10, 10) }, { shape: 'orb', h, sz: 3.2 * s, dur: .45, arc: R(-30, 30), trail: 2, done: () => this.emit(a.x, a.y, 3, { h: [h - 10, h + 10], s: [20, 60], l: [.2, .4], r: [1.5, 3] }) }));
    this.at(n * .07 + .4, () => this.ring(a.x, a.y, 6, 30 * s, .4, h));
  },
  shatter(g, p) {
    const { a, b, s } = g, h = p.h ?? 30;
    this.proj(a, b, { shape: p.shape || 'arrow', h, sz: 5 * s, spd: 620, done: () => {
      this.run(.8, 0, (c, k) => {
        const f = k < .5 ? 1 : 1 - (k - .5) / .5; c.translate(b.x, b.y);
        icon(c, 'shield', 24 * s, 215, f);
        if (k > .15) { c.strokeStyle = hsl(h, 100, 70, f); c.beginPath(); c.moveTo(-6 * s, -24 * s); c.lineTo(2 * s, -6 * s); c.lineTo(-8 * s, 4 * s); c.lineTo(4 * s, 24 * s); c.stroke(); }
      });
      this.at(.45, () => { this.emit(b.x, b.y, 22, { h: [200, 220], sat: 25, L: 70, s: [50, 170], g: 340, l: [.4, .8], r: [2, 4], sh: 'sq' }); this.impact(b, h, 1.2); });
    } });
  }
};

/* ---------- catálogo: 110 habilidades ---------- */
export const CATALOG = {};
const def = (cls, tier, rows) => rows.forEach(([name, t, p = {}]) => { CATALOG[slug(name)] = { name, cls, tier, t, p, lv: /Nv\. 40/.test(tier) ? 3 : /Nv\. 20/.test(tier) ? 2 : 1 }; });

def('Guerreiro', 'Guerreiro (inicial)', [
  ['Golpe Pesado', 'melee', { h: 30, r: 34, pw: 1.5, w: 5 }],
  ['Corte Duplo', 'melee', { h: 30, n: 2 }],
  ['Provocar', 'taunt', { h: 15 }],
  ['Investida', 'dash', { h: 30 }],
  ['Postura de Ferro', 'buff', { h: 210, aura: 1, d: 1.2 }]]);
def('Guerreiro', 'Knight (Nv. 20)', [
  ['Golpe de Escudo', 'dash', { h: 210, shield: 1, pw: 1.4 }],
  ['Guarda Real', 'shield', { h: 210, kind: 'dome' }],
  ['Provocação em Massa', 'taunt', { h: 15, n: 5, r: 95, shake: 5 }],
  ['Muralha de Aço', 'shield', { h: 210, kind: 'wall' }],
  ['Corte do Guardião', 'melee', { h: 200, r: 40, pw: 1.6, w: 6 }]]);
def('Guerreiro', 'Berserker (Nv. 20)', [
  ['Fúria Carmesim', 'buff', { h: 355, aura: 1, rate: 4, shake: 4, r: 50 }],
  ['Machado Brutal', 'melee', { h: 5, r: 42, pw: 2, w: 7 }],
  ['Sede de Sangue', 'drain', { h: 350, n: 10 }],
  ['Ruptura', 'melee', { h: 355, n: 2, pw: 1.3, dot: 355 }],
  ['Execução', 'melee', { h: 355, n: 2, fin: 1, pw: 1.5 }]]);
def('Guerreiro', 'Paladino (Nv. 40)', [
  ['Escudo Imperial', 'shield', { h: 48, kind: 'dome', r: 38 }],
  ['Fortaleza Real', 'buff', { h: 48, aura: 1, pillar: 1 }],
  ['Desafio do Rei', 'taunt', { h: 48, n: 4, r: 80, shake: 4 }],
  ['Barreira Sagrada', 'shield', { h: 52, kind: 'hex', r: 42 }],
  ['Julgamento do Guardião', 'melee', { h: 48, kind: 'holy', r: 44, pw: 1.8 }]]);
def('Guerreiro', 'Cavaleiro Negro (Nv. 40)', [
  ['Frenesi de Sangue', 'melee', { h: 350, n: 4, rand: 1, gap: .08 }],
  ['Ruptura Carmesim', 'quake', { h: 355, red: 1, pw: 1.8 }],
  ['Fúria Incontrolável', 'buff', { h: 285, aura: 1, rate: 5, shake: 5, r: 50 }],
  ['Carnificina', 'melee', { h: 355, n: 6, rand: 1, gap: .07, pw: 1.6, r: 36 }],
  ['Golpe do Carrasco', 'melee', { h: 355, r: 48, pw: 2.4, w: 8 }]]);

def('Arqueiro', 'Arqueiro (inicial)', [
  ['Tiro Preciso', 'shot', { h: 55, spd: 700 }],
  ['Rajada', 'volley', { n: 4, h: 55 }],
  ['Flecha Venenosa', 'shot', { h: 110, dot: 110 }],
  ['Disparo Rápido', 'shot', { h: 55, spd: 1000 }],
  ['Armadilha', 'trap', { h: 40 }]]);
def('Arqueiro', 'Ranger (Nv. 20)', [
  ['Flecha Perfurante', 'shot', { h: 55, pierce: 1, sz: 6, spd: 800 }],
  ['Chuva de Flechas', 'storm', { n: 16, d: 1.2, rad: 70, h: 55, pw: .4 }],
  ['Veneno Mortal', 'dot', { h: 110, d: 1.8, rate: 3, hit: .6 }],
  ['Armadilha Congelante', 'trap', { h: 200, freeze: 1 }],
  ['Olho de Águia', 'mark', { self: 1, h: 55, d: 1.2 }]]);
def('Arqueiro', 'Sniper (Nv. 20)', [
  ['Tiro Letal', 'shot', { h: 0, shape: 'spear', sz: 5, spd: 900, pw: 1.6 }],
  ['Mira Perfeita', 'mark', { h: 55 }],
  ['Rajada Crítica', 'volley', { n: 3, h: 30, pw: .9, spread: 6 }],
  ['Quebra-Armadura', 'shatter', { h: 30 }],
  ['Disparo Explosivo', 'shot', { h: 25, shape: 'orb', sz: 6, pw: 2, spd: 620 }]]);
def('Arqueiro', 'Ranger (Nv. 40)', [
  ['Flecha Selvagem', 'shot', { h: 125, pierce: 1, sz: 6 }],
  ['Armadilha Bestial', 'trap', { h: 125, claw: 1 }],
  ['Veneno Profundo', 'dot', { h: 130, d: 2, rate: 4, hit: .8, L: 45 }],
  ['Rajada do Caçador', 'volley', { n: 7, h: 125, gap: .07, spread: 14 }],
  ['Predador Supremo', 'buff', { h: 125, aura: 1, rate: 4, r: 46 }]]);
def('Arqueiro', 'Sentinela (Nv. 40)', [
  ['Tiro Perfurante', 'shot', { h: 200, pierce: 1, shape: 'spear', sz: 5, pw: 1.3 }],
  ['Marca Fatal', 'mark', { h: 0, glyph: 1 }],
  ['Disparo de Longo Alcance', 'shot', { h: 50, shape: 'bullet', spd: 1400, sz: 4 }],
  ['Quebra de Armadura', 'shatter', { h: 25, shape: 'spear' }],
  ['Bala do Destino', 'shot', { h: 48, shape: 'bullet', spd: 900, sz: 6, pw: 2.4 }]]);

def('Mago', 'Mago (inicial)', [
  ['Bola de Fogo', 'shot', { h: 25, shape: 'orb', sz: 9, spd: 380, arc: 20, trail: 5, pw: 1.4 }],
  ['Raio Arcano', 'zap', { h: 270, w: 3 }],
  ['Gelo', 'freeze', { n: 3, rad: 16, hgt: 30, d: .9 }],
  ['Explosão', 'aoe', { h: 25, pw: 1.8, r: 70 }],
  ['Escudo Mágico', 'shield', { h: 215, kind: 'hex' }]]);
def('Mago', 'Wizard (Nv. 20)', [
  ['Meteoro', 'meteor', { h: 25 }],
  ['Tempestade Arcana', 'storm', { kind: 'bolt', h: 270, n: 10, d: 1.2, rad: 70, glyph: 270 }],
  ['Nevasca', 'storm', { shape: 'orb', h: 200, sz: 3, n: 20, d: 1.6, rad: 80, ik: 'ice', snow: 1 }],
  ['Relâmpago Supremo', 'zap', { sky: 1, n: 3, w: 5, h: 55, pw: 1.6 }],
  ['Amplificação Mágica', 'buff', { h: 275, aura: 1, sh: '+' }]]);
def('Mago', 'Cleric (Nv. 20)', [
  ['Luz Sagrada', 'pillar', { h: 48, pw: 1.2 }],
  ['Cura Maior', 'heal', { h: 135 }],
  ['Cura em Grupo', 'heal', { h: 135, spread: 60, rate: 7, r: 90 }],
  ['Bênção do Grupo', 'buff', { h: 48, spread: 60, rate: 5, sh: '+', r: 80 }],
  ['Maldição Sagrada', 'pillar', { h: 290, pw: 1.2, sh: 'v' }]]);
def('Mago', 'Arquimago (Nv. 40)', [
  ['Meteoro Arcano', 'meteor', { h: 280, pw: 2.6, sz: 14 }],
  ['Zero Absoluto', 'freeze', { n: 14, rad: 70, hgt: 62, ring: 90, d: 1.5, pw: 2 }],
  ['Tempestade de Raios', 'storm', { kind: 'bolt', h: 55, n: 16, d: 1.6, rad: 85, w: 2.5 }],
  ['Colapso Mágico', 'aoe', { h: 280, implode: 1, pw: 2.4, r: 80 }],
  ['Cataclismo Elemental', 'meteor', { hs: [25, 200, 55], n: 5, gap: .18, pw: 1.8, sz: 9 }]]);
def('Mago', 'Elementalista (Nv. 40)', [
  ['Fúria Elemental', 'aoe', { h: 25, h2: 200, pw: 1.8, r: 76 }],
  ['Prisão de Gelo', 'freeze', { n: 7, rad: 26, hgt: 50, d: 1.6, ring: 50 }],
  ['Tempestade Flamejante', 'storm', { shape: 'orb', h: 20, sz: 5, n: 18, d: 1.5, rad: 75, trail: 3, pw: .6 }],
  ['Ruptura Terrestre', 'quake', { h: 30 }],
  ['Convergência Elemental', 'aoe', { h: 25, h2: 200, implode: 1, pw: 2.4, r: 84 }]]);
def('Mago', 'Inquisidor (Nv. 40)', [
  ['Chama Purificadora', 'pillar', { h: 38, pw: 1.4, sh: '^' }],
  ['Sentença Divina', 'pillar', { h: 48, pw: 1.8, glyph: 1 }],
  ['Marca do Inquisidor', 'mark', { h: 48, glyph: 1 }],
  ['Lança Sagrada', 'shot', { h: 48, shape: 'spear', sz: 6, spd: 760, pw: 1.6, kind: 'holy' }],
  ['Julgamento Celestial', 'pillar', { h: 48, n: 4, pw: 1.4, glyph: 1, d: .8 }]]);
def('Mago', 'Sumo Sacerdote (Nv. 40)', [
  ['Cura Divina', 'heal', { h: 140, pillar: 1, r: 60, rate: 5 }],
  ['Santuário', 'shield', { h: 48, kind: 'dome', r: 56, glyph: 1 }],
  ['Bênção Suprema', 'buff', { h: 48, aura: 1, pillar: 1, sh: '+', rate: 5, r: 56 }],
  ['Purificação', 'aoe', { h: 175, self: 1, r: 70, pw: .6, kind: 'holy' }],
  ['Luz Celestial', 'pillar', { h: 55, n: 2, pw: 1.6, d: 1 }]]);

def('Assassino', 'Assassino (inicial)', [
  ['Corte Sombrio', 'melee', { h: 270, r: 30 }],
  ['Veneno', 'dot', { h: 110, hit: .6 }],
  ['Ataque Duplo', 'melee', { h: 210, n: 2, gap: .08 }],
  ['Evasão', 'shadow', { back: 1, h: 265 }],
  ['Emboscada', 'shadow', { slash: 2, h: 265 }]]);
def('Assassino', 'Rogue (Nv. 20)', [
  ['Golpe Furtivo', 'melee', { h: 270, r: 34, pw: 1.7, w: 5 }],
  ['Hemorragia', 'melee', { h: 355, dot: 355 }],
  ['Passo Sombrio', 'shadow', { slash: 1, h: 265 }],
  ['Dança de Lâminas', 'melee', { h: 210, n: 6, rand: 1, gap: .09, r: 30 }],
  ['Execução Sombria', 'melee', { h: 280, n: 2, fin: 1, pw: 1.5 }]]);
def('Assassino', 'Thief (Nv. 20)', [
  ['Lâmina Venenosa', 'melee', { h: 110, dot: 110 }],
  ['Roubar Defesa', 'drain', { h: 210 }],
  ['Bomba de Fumaça', 'cloud', { h: 0, sat: 0, L: 55, d: 1.2, rate: 6, r: 44, burst: 1 }],
  ['Ataque Oportunista', 'melee', { h: 50, n: 2, pw: 1.3, gap: .1 }],
  ['Mãos Rápidas', 'buff', { h: 50, rate: 4, d: .9 }]]);
def('Assassino', 'Lâmina Sombria (Nv. 40)', [
  ['Lâmina das Sombras', 'melee', { h: 275, r: 38, pw: 1.6, w: 6 }],
  ['Hemorragia Profunda', 'dot', { h: 355, d: 2, hit: 1, rate: 4, L: 45 }],
  ['Passo Fantasma', 'shadow', { slash: 1, h: 285 }],
  ['Mil Cortes', 'melee', { h: 275, n: 12, rand: 1, gap: .05, r: 32, pw: 2 }],
  ['Execução Noturna', 'melee', { h: 285, n: 2, fin: 1, pw: 2 }]]);
def('Assassino', 'Mestre das Sombras (Nv. 40)', [
  ['Veneno Fantasma', 'cloud', { h: 150, L: 50, d: 1.6, r: 34 }],
  ['Roubo de Armadura', 'drain', { h: 265 }],
  ['Névoa Tóxica', 'cloud', { h: 105, L: 42, d: 2.2, r: 60, rate: 4 }],
  ['Golpe Oportunista', 'melee', { h: 275, n: 3, gap: .09, pw: 1.4 }],
  ['Assalto Fantasma', 'shadow', { slash: 4, h: 280 }]]);

/* ---------- visuais ligados ao NOME de cada skill (ícone + movimento) ---------- */
const ICO = (name, o) => {
  const k = CATALOG[slug(name)]; if (!k) throw new Error('skill desconhecida: ' + name);
  if (o.t) { k.t = o.t; delete o.t; }
  k.p = { ...k.p, ...o };
};
// Guerreiro
ICO('Postura de Ferro', { ico: 'shield', mode: 'guard', h: 210, sz: 20, off: 22, d: 1.3 });
ICO('Golpe de Escudo', { t: 'icon', ico: 'shield', mode: 'fly', h: 210, sz: 30, pw: 1.5, spd: 700, ease: 1.6, lunge: 1 });
ICO('Guarda Real', { ico: 'shield', mode: 'guard', h: 210, sz: 32, off: 28 });
ICO('Muralha de Aço', { ico: 'shield', mode: 'guard', h: 215, sz: 40, off: 34, d: 1.6 });
ICO('Fúria Carmesim', { ico: 'flame', mode: 'hover', self: 1, h: 355, sz: 18, d: 1.3 });
ICO('Machado Brutal', { t: 'icon', ico: 'axe', mode: 'swing', h: 5, sz: 28, pw: 2 });
ICO('Sede de Sangue', { ico: 'drop', mode: 'steal', h: 350, sz: 12, n: 4 });
ICO('Execução', { ico: 'skull', mode: 'hover', h: 355, sz: 16, delay: .5, d: 1 });
ICO('Escudo Imperial', { ico: 'shield', mode: 'guard', h: 48, sz: 36, off: 28, d: 1.6 });
ICO('Fortaleza Real', { ico: 'shield', mode: 'guard', h: 48, sz: 30, off: 26, d: 1.6 });
ICO('Desafio do Rei', { ico: 'crown', mode: 'hover', self: 1, h: 48, sz: 20, d: 1.2 });
ICO('Barreira Sagrada', { ico: 'shield', mode: 'guard', h: 52, sz: 34, off: 28, d: 1.6 });
ICO('Julgamento do Guardião', { t: 'icon', ico: 'sword', mode: 'drop', h: 48, sz: 30, pw: 1.8, kind: 'holy' });
ICO('Fúria Incontrolável', { ico: 'flame', mode: 'hover', self: 1, h: 285, sz: 18, d: 1.3 });
ICO('Golpe do Carrasco', { t: 'icon', ico: 'axe', mode: 'swing', h: 355, sz: 34, pw: 2.4 });
// Arqueiro
ICO('Tiro Preciso', { ico: 'reticle', mode: 'hover', h: 55, sz: 18, d: .45, hy: 0 });
ICO('Flecha Venenosa', { ico: 'drop', mode: 'hover', h: 110, sz: 12, delay: .3, d: 1 });
ICO('Armadilha', { ico: 'trap', mode: 'ground', h: 40, sz: 20, d: 1.1 });
ICO('Veneno Mortal', { ico: 'skull', mode: 'hover', h: 110, sz: 15, d: 1.5 });
ICO('Armadilha Congelante', { ico: 'snow', mode: 'ground', h: 200, sz: 22, d: 1.2 });
ICO('Olho de Águia', { ico: 'eye', mode: 'hover', self: 1, h: 55, sz: 20, d: 1.2 });
ICO('Tiro Letal', { ico: 'reticle', mode: 'hover', h: 0, sz: 20, d: .5, hy: 0 });
ICO('Mira Perfeita', { ico: 'reticle', mode: 'hover', h: 55, sz: 24, d: 1, hy: 0 });
ICO('Disparo Explosivo', { t: 'icon', ico: 'bomb', mode: 'fly', h: 25, sz: 12, arc: 30, spd: 520, after: { t: 'aoe', p: { h: 25, pw: 2, r: 60 } } });
ICO('Armadilha Bestial', { ico: 'trap', mode: 'ground', h: 125, sz: 22, d: 1.1 });
ICO('Veneno Profundo', { ico: 'skull', mode: 'hover', h: 130, sz: 17, d: 1.8 });
ICO('Predador Supremo', { ico: 'eye', mode: 'hover', self: 1, h: 125, sz: 22, d: 1.3 });
ICO('Marca Fatal', { ico: 'skull', mode: 'hover', h: 0, sz: 15, delay: .4, d: 1 });
// Mago
ICO('Bola de Fogo', { t: 'icon', ico: 'flame', mode: 'fly', h: 25, sz: 14, arc: 22, spd: 420, pw: 1.4 });
ICO('Gelo', { ico: 'snow', mode: 'hover', h: 200, sz: 16, d: 1, hy: 0 });
ICO('Escudo Mágico', { ico: 'shield', mode: 'guard', h: 215, sz: 28, off: 26, d: 1.5 });
ICO('Cura Maior', { ico: 'cross', mode: 'hover', h: 135, sz: 16, d: 1.1 });
ICO('Cura em Grupo', { ico: 'cross', mode: 'hover', h: 135, sz: 20, d: 1.2 });
ICO('Bênção do Grupo', { ico: 'cross', mode: 'hover', self: 1, h: 48, sz: 17, d: 1.2 });
ICO('Maldição Sagrada', { ico: 'skull', mode: 'hover', h: 290, sz: 16, delay: .25, d: 1.2 });
ICO('Zero Absoluto', { ico: 'snow', mode: 'ground', h: 200, sz: 50, d: 1.6 });
ICO('Chama Purificadora', { ico: 'flame', mode: 'hover', h: 38, sz: 18, d: 1.1, hy: 10 });
ICO('Sentença Divina', { ico: 'sword', mode: 'drop', h: 48, sz: 34 });
ICO('Marca do Inquisidor', { ico: 'eye', mode: 'hover', h: 48, sz: 20, d: 1 });
ICO('Julgamento Celestial', { ico: 'sword', mode: 'drop', h: 48, sz: 26, n: 3 });
ICO('Cura Divina', { ico: 'cross', mode: 'hover', h: 140, sz: 24, d: 1.3 });
ICO('Santuário', { ico: 'shield', mode: 'guard', h: 48, sz: 40, off: 30, d: 1.8 });
ICO('Bênção Suprema', { ico: 'cross', mode: 'hover', self: 1, h: 48, sz: 20, d: 1.3 });
ICO('Purificação', { ico: 'cross', mode: 'hover', self: 1, h: 175, sz: 18, d: 1.1 });
// Assassino
ICO('Veneno', { ico: 'drop', mode: 'hover', h: 110, sz: 12, d: 1.2 });
ICO('Hemorragia', { ico: 'drop', mode: 'hover', h: 355, sz: 12, delay: .2, d: 1.2 });
ICO('Dança de Lâminas', { t: 'icon', ico: 'dagger', mode: 'orbit', n: 5, h: 210, sz: 16, pw: .7, r: 36 });
ICO('Execução Sombria', { ico: 'skull', mode: 'hover', h: 280, sz: 16, delay: .5, d: 1 });
ICO('Lâmina Venenosa', { t: 'icon', ico: 'dagger', mode: 'fly', h: 110, sz: 14, spd: 760, pw: 1, after: { t: 'dot', p: { h: 110, hit: .8, d: 1.4 } } });
ICO('Roubar Defesa', { ico: 'shield', mode: 'steal', h: 210, sz: 14, n: 1 });
ICO('Bomba de Fumaça', { t: 'icon', ico: 'bomb', mode: 'fly', h: 0, sz: 12, arc: 30, spd: 480, after: { t: 'cloud', p: { h: 0, sat: 0, L: 55, d: 1.2, rate: 6, r: 44, burst: 1 } } });
ICO('Mãos Rápidas', { ico: 'dagger', mode: 'orbit', fly: false, n: 3, self: 1, h: 50, sz: 12, d: 1.1, r: 30 });
ICO('Hemorragia Profunda', { ico: 'drop', mode: 'hover', h: 355, sz: 15, d: 1.8 });
ICO('Execução Noturna', { ico: 'skull', mode: 'hover', h: 285, sz: 18, delay: .5, d: 1 });
ICO('Veneno Fantasma', { ico: 'skull', mode: 'hover', h: 150, sz: 14, d: 1.5 });
ICO('Roubo de Armadura', { ico: 'shield', mode: 'steal', h: 265, sz: 15, n: 1 });
ICO('Névoa Tóxica', { ico: 'skull', mode: 'hover', h: 105, sz: 16, d: 2 });