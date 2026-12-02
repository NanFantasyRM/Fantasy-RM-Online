/*
  avatarFrames.js — Fantasy RM · 14 molduras animadas para o avatar + 1 moldura para as deusas
  Sem dependências, sem imagens: tudo desenhado em código (Canvas 2D) e CSS.

  ───────────── AVATAR (14 molduras, Canvas) ─────────────
    import { AVATAR_FRAMES, attachAvatarFrame } from './avatarFrames.js';

    // 1) Em HTML/DOM: passe o elemento do avatar (div com a imagem dentro, ou a própria <img>)
    const f = attachAvatarFrame(document.querySelector('#avatar'), 'chamas');
    f.setFrame('gelo');        // troca em tempo real (ex.: quando o jogador equipa outra moldura)
    f.destroy();               // remove

    // 2) Dentro de um canvas de jogo: desenhe no seu loop
    const fr = new AvatarFrame('raio');
    fr.resize(96, 96);                       // tamanho do avatar em px
    fr.draw(ctx, x, y, dt);                  // x,y = canto superior esquerdo do avatar; dt em segundos

    AVATAR_FRAMES  → [{ id, name }, ...]   (salve só o `id` no Supabase, ex.: profiles.avatar_frame)

    Opções (attach / AvatarFrame): { radius: 20 }  → raio do canto do seu avatar em px (padrão: 20% do lado)
    Pausa sozinha quando a aba está oculta ou o avatar sai da tela. Respeita "reduzir movimento".

  ───────────── DEUSAS (1 moldura, CSS) ─────────────
    import { attachGoddessFrame } from './avatarFrames.js';
    attachGoddessFrame(cardEl, { rarity: 'Roxo' });   // Branco|Verde|Azul|Roxo|Amarelo|Laranja|Abissal (ou sem rarity = dourado)
    Barata de propósito: só animações de transform/opacity, então aguenta as 96 cartas da coleção.
    Variáveis CSS opcionais no card: --gf-r (raio do canto, padrão 16px), --gf-w (espessura, padrão 3px), --gf-bg (cor do fundo interno).
*/

const TAU = Math.PI * 2, PI = Math.PI;
const R = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hsl = (h, s = 100, l = 60, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${clamp(a)})`;
const seeded = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* brilho macio (sprite radial em cache) */
const SPR = new Map();
function sprite(h, s, l, core) {
  h = (((Math.round(h / 5) * 5) % 360) + 360) % 360; l = Math.round(l / 5) * 5; s = Math.round(s / 10) * 10;
  const k = h + '_' + s + '_' + l + '_' + (core ? 1 : 0);
  if (SPR.has(k)) return SPR.get(k);
  let cv = null;
  try {
    cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(64, 64) : document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (core) { gr.addColorStop(0, hsl(h, 100, 97)); gr.addColorStop(.22, hsl(h, s, l + 10, .9)); gr.addColorStop(.55, hsl(h, s, l, .3)); }
    else { gr.addColorStop(0, hsl(h, s, l, .9)); gr.addColorStop(.6, hsl(h, s, l, .35)); }
    gr.addColorStop(1, hsl(h, s, l, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  } catch (e) { cv = null; }
  SPR.set(k, cv); return cv;
}
function glow(c, x, y, r, h, l = 60, a = 1, core = true, s = 100) {
  const sp = sprite(h, s, l, core);
  if (sp) { c.globalAlpha = clamp(a); c.drawImage(sp, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  else { c.fillStyle = hsl(h, s, l, a * .5); c.beginPath(); c.arc(x, y, r * .5, 0, TAU); c.fill(); }
}
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* geometria do contorno: ponto/normal/tangente em qualquer posição u (0..1) do perímetro, com deslocamento para fora */
function makeGeo(w, h, r) {
  const segs = []; let L = 0; const add = (type, o) => { o.type = type; o.s0 = L; L += o.len; segs.push(o); };
  const ex = Math.max(0, w - 2 * r), ey = Math.max(0, h - 2 * r), q = PI / 2 * r;
  add('l', { x0: r, y0: 0, dx: 1, dy: 0, nx: 0, ny: -1, len: ex }); add('a', { cx: w - r, cy: r, a0: -PI / 2, len: q });
  add('l', { x0: w, y0: r, dx: 0, dy: 1, nx: 1, ny: 0, len: ey }); add('a', { cx: w - r, cy: h - r, a0: 0, len: q });
  add('l', { x0: w - r, y0: h, dx: -1, dy: 0, nx: 0, ny: 1, len: ex }); add('a', { cx: r, cy: h - r, a0: PI / 2, len: q });
  add('l', { x0: 0, y0: h - r, dx: 0, dy: -1, nx: -1, ny: 0, len: ey }); add('a', { cx: r, cy: r, a0: PI, len: q });
  function pt(u, off = 0) {
    u = ((u % 1) + 1) % 1; const s = u * L; let g = segs[segs.length - 1];
    for (const sg of segs) if (s < sg.s0 + sg.len) { g = sg; break; }
    const d = s - g.s0; let x, y, nx, ny, tx, ty;
    if (g.type === 'l') { x = g.x0 + g.dx * d; y = g.y0 + g.dy * d; nx = g.nx; ny = g.ny; tx = g.dx; ty = g.dy; }
    else { const a = g.a0 + (r ? d / r : 0); nx = Math.cos(a); ny = Math.sin(a); x = g.cx + nx * r; y = g.cy + ny * r; tx = -ny; ty = nx; }
    return { x: x + nx * off, y: y + ny * off, nx, ny, tx, ty };
  }
  const cornerU = i => (segs[1 + 2 * i].s0 + segs[1 + 2 * i].len / 2) / L;
  const edgeU = i => [segs[2 * i].s0 / L, (segs[2 * i].s0 + segs[2 * i].len) / L];
  return { pt, L, cornerU, edgeU };
}

class Frame {
  constructor(def, opt = {}) { this.def = def; this.opt = opt; this.t = 0; this.p = []; this.S = null; this.w = 0; this.h = 0; }
  resize(w, h) {
    if (this.S && w === this.w && h === this.h) return; this.w = w; this.h = h;
    const m = Math.min(w, h), r = this.opt.radius != null ? this.opt.radius : m * (this.def.rad ?? .2), th = m * (this.def.th ?? .085) * (this.opt.thickness || 1), self = this, geo = makeGeo(w, h, r);
    this.S = {
      w, h, r, th, t: this.t, dt: 0, L: geo.L, pt: geo.pt, rnd: seeded(this.def.id.length * 977 + 13), mid: th * .2, oe: th * .7, ie: th * .3, u0: th / 9,
      emit: o => self.emit(o), glow, hsl, R, clamp, TAU, PI,
      corner: (i, off = 0) => geo.pt(geo.cornerU(i), off), cornerU: geo.cornerU, edgeU: geo.edgeU,
      rrOff(c, off) { rr(c, -off, -off, w + 2 * off, h + 2 * off, r + off); },
      bandPath(c, oe = th * .7, ie = th * .3) { c.beginPath(); rr(c, -oe, -oe, w + 2 * oe, h + 2 * oe, r + oe); rr(c, ie, ie, w - 2 * ie, h - 2 * ie, Math.max(0, r - ie)); },
      outside(c) { c.beginPath(); c.rect(-w, -h, 3 * w, 3 * h); rr(c, 0, 0, w, h, r); c.clip('evenodd'); },
      halo(c, hue, a, spread = th * .5) {
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) { c.strokeStyle = hsl(hue, 100, 55, a / (i + 1) * .8); c.lineWidth = th * .5 + i * spread; c.beginPath(); rr(c, -th * .7 - i * spread * .5, -th * .7 - i * spread * .5, w + 2 * (th * .7 + i * spread * .5), h + 2 * (th * .7 + i * spread * .5), r + th * .7 + i * spread * .5); c.stroke(); }
        c.restore();
      },
      seg(c, o0, o1, M, fn) { for (let i = 0; i < M; i++) { const u0 = i / M, u1 = (i + 1) / M + .0015, a = geo.pt(u0, o0), b = geo.pt(u1, o0), d = geo.pt(u1, o1), e = geo.pt(u0, o1); c.fillStyle = fn(u0, i); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath(); c.fill(); } },
      lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; },
      add(c, fn) { c.save(); c.globalCompositeOperation = 'lighter'; fn(); c.restore(); },
      fillBand(c, style) { c.fillStyle = style; c.fillRect(-th * 2, -th * 2, w + th * 4, h + th * 4); },
    };
    this.p.length = 0; if (this.def.init) this.def.init(this.S);
  }
  emit(o) {
    if (this.p.length > 280) return; const life = o.life ?? 1;
    this.p.push({ x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0, ax: o.ax || 0, ay: o.ay || 0, life, max: life, r: o.r || 3, h: o.h ?? 50, dh: o.dh || 0, s: o.s ?? 100, l: o.l ?? 60, a: o.a ?? 1, add: o.add !== false, type: o.type || 'glow', grow: o.grow, back: o.back, drag: o.drag ?? 1, wob: o.wob || 0, ph: Math.random() * TAU });
  }
  upd(dt) {
    for (let i = this.p.length - 1; i >= 0; i--) {
      const p = this.p[i]; p.life -= dt; if (p.life <= 0) { this.p.splice(i, 1); continue; }
      p.vx += p.ax * dt; p.vy += p.ay * dt; if (p.drag !== 1) { const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt + (p.wob ? Math.cos(this.t * 3 + p.ph) * p.wob * dt : 0); p.y += p.vy * dt; p.h += p.dh * dt;
    }
  }
  drawP(c, back) {
    let op0 = null;
    for (const p of this.p) {
      if (!!p.back !== back) continue;
      const k = p.life / p.max, al = p.a * Math.min(1, k * 3.5) * Math.min(1, (1 - k) * 12), r = p.r * (p.grow ? 1.8 - .8 * k : .45 + .55 * k), op = p.add ? 'lighter' : 'source-over';
      if (op !== op0) { c.globalCompositeOperation = op; op0 = op; }
      switch (p.type) {
        case 'spark': {
          const A = r * 2.2 * (.6 + .4 * Math.sin(this.t * 25 + p.ph)), B = A * .22; c.fillStyle = hsl(p.h, p.s, p.l, al); c.beginPath();
          for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = i % 2 ? B : A; c.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } c.closePath(); c.fill(); glow(c, p.x, p.y, r * 2.2, p.h, p.l, al * .5, false, p.s); break;
        }
        case 'bubble':
          c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fillStyle = hsl(p.h, p.s, p.l, al * .2); c.fill(); c.strokeStyle = hsl(p.h, p.s * .7, Math.min(95, p.l + 25), al * .9); c.lineWidth = Math.max(.8, r * .18); c.stroke();
          c.fillStyle = `rgba(255,255,255,${al * .8})`; c.beginPath(); c.arc(p.x - r * .35, p.y - r * .35, r * .22, 0, TAU); c.fill(); break;
        case 'dot': c.fillStyle = hsl(p.h, p.s, p.l, al); c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); break;
        case 'streak': { const sp = Math.hypot(p.vx, p.vy) || 1, L = Math.min(r * 8, sp * .12); c.strokeStyle = hsl(p.h, p.s, p.l, al); c.lineWidth = r; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx / sp * L, p.y - p.vy / sp * L); c.stroke(); break; }
        default: glow(c, p.x, p.y, r * (p.add ? 2.4 : 1.8), p.h, p.l, al * (p.add ? 1 : .8), p.add, p.s);
      }
    }
    c.globalCompositeOperation = 'source-over';
  }
  render(c, dt) {
    dt = Math.max(0, Math.min(.05, dt || 0)); this.t += dt; const S = this.S; S.t = this.t; S.dt = dt; this.upd(dt);
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; this.drawP(c, true); this.def.draw(c, S); this.drawP(c, false); c.restore();
  }
}

/* ═══════════════════ AS 14 MOLDURAS ═══════════════════ */
const rate = (S, perSec) => { const n = S.dt * perSec; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };
const beat = t => { const m = t % 1.15; return Math.exp(-Math.pow((m - .12) / .05, 2)) + .7 * Math.exp(-Math.pow((m - .36) / .06, 2)); };

const FRAMES = [
  /* 1 ── OURO REAL: metal dourado com brilho varrendo e pedras nos cantos */
  { id: 'ouro', name: 'Ouro real', th: .085,
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 46, .2 + .08 * Math.sin(t * 2.2));
      S.bandPath(c); c.save(); c.clip('evenodd');
      S.fillBand(c, S.lin(c, -th, -th, w + th, h + th, [[0, '#6b430a'], [.22, '#f7d874'], [.45, '#b27a22'], [.7, '#ffe8a3'], [1, '#6b430a']]));
      const X = (((t * .5) % 1.7) - .35) * (w + h) / 2, a = (w + h) * .09;
      c.fillStyle = S.lin(c, X - a, X - a, X + a, X + a, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-th * 2, -th * 2, w + th * 4, h + th * 4);
      c.strokeStyle = 'rgba(90,52,6,.5)'; c.lineWidth = 1; c.beginPath(); S.rrOff(c, S.mid); c.stroke(); c.restore();
      c.lineWidth = 1.3; c.strokeStyle = 'rgba(255,243,190,.95)'; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.strokeStyle = 'rgba(70,40,4,.9)'; c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      for (let i = 0; i < 4; i++) {
        const q = S.corner(i, S.mid), rg = c.createRadialGradient(q.x - th * .15, q.y - th * .15, th * .05, q.x, q.y, th * .62);
        rg.addColorStop(0, '#fff7d6'); rg.addColorStop(.4, '#f0b94a'); rg.addColorStop(1, '#6b430a'); c.fillStyle = rg; c.beginPath(); c.arc(q.x, q.y, th * .62, 0, TAU); c.fill(); c.strokeStyle = '#4a2c05'; c.lineWidth = 1; c.stroke();
        const tw = Math.pow(Math.max(0, Math.sin(t * 2.6 + i * 1.7)), 10); if (tw > .02) S.add(c, () => { glow(c, q.x, q.y, th * 1.6 * tw + th * .5, 48, 85, tw); });
      }
      if (Math.random() < S.dt * 3) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: R(-6, 6), vy: -R(8, 22), life: R(.6, 1), r: 1.7 * S.u0, h: 48, l: 85, type: 'spark' }); }
    } },

  /* 2 ── CHAMAS: lava incandescente, línguas de fogo e brasas */
  { id: 'chamas', name: 'Chamas', th: .08,
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 18, .26 + .1 * Math.sin(t * 7) + .05 * Math.sin(t * 3));
      for (let i = rate(S, 170); i > 0; i--) {
        const q = S.pt(Math.random(), S.mid); if (q.ny > .55 && Math.random() < .75) continue; const up = q.ny > .55 ? .2 : 1;
        S.emit({ x: q.x + R(-3, 3), y: q.y, vx: q.nx * R(5, 22) + R(-14, 14), vy: -R(24, 52) * up * S.u0 + q.ny * R(0, 8), life: R(.5, .95), r: R(3.5, 7.5) * S.u0, h: R(34, 48), dh: -58, l: 56 });
      }
      if (Math.random() < S.dt * 10) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: R(-12, 12), vy: -R(30, 60) * S.u0, life: R(.8, 1.3), r: 1.6 * S.u0, h: 42, l: 78, type: 'spark' }); }
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, h + th, 0, -th, [[0, '#2a0703'], [.5, '#9b2208'], [1, '#ff8a1f']]));
      S.add(c, () => { for (let i = 0; i < 16; i++) { const q = S.pt((i / 16 + t * .03) % 1, S.mid); glow(c, q.x, q.y, th * (.6 + .25 * Math.sin(t * 4 + i * 2)), 30 + 10 * Math.sin(t * 3 + i), 60, .6); } });
      c.restore(); c.strokeStyle = hsl(35, 100, 60, .6 + .3 * Math.sin(t * 9)); c.lineWidth = 1.4; c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      c.strokeStyle = 'rgba(40,8,2,.9)'; c.beginPath(); S.rrOff(c, S.oe); c.stroke();
    } },

  /* 3 ── GELO: cristais, estalactites de gelo, brilho e neve */
  { id: 'gelo', name: 'Gelo', th: .075,
    init(S) {
      const n = Math.round(S.L / (S.th * 1.15)); S.sh = []; for (let i = 0; i < n; i++) S.sh.push({ u: (i + .5) / n + (S.rnd() - .5) / n * .5, len: S.th * (.7 + S.rnd() * 1.6), wd: S.th * (.28 + S.rnd() * .2), ph: S.rnd() * TAU });
      S.sp = []; for (let i = 0; i < 46; i++) S.sp.push({ u: S.rnd(), o: (S.rnd() * .9 - .2) * S.th, ph: S.rnd() * TAU });
    },
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 195, .2 + .06 * Math.sin(t * 2));
      S.sh.forEach(s => {
        const d = s.wd / S.L, a = S.pt(s.u - d, S.oe - 1), b = S.pt(s.u + d, S.oe - 1), tip = S.pt(s.u, S.oe + s.len * (1 + .04 * Math.sin(t * 2 + s.ph))), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(tip.x, tip.y); c.lineTo(m.x, m.y); c.closePath(); c.fillStyle = hsl(195, 80, 82, .95); c.fill();
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(tip.x, tip.y); c.lineTo(m.x, m.y); c.closePath(); c.fillStyle = hsl(207, 70, 62, .95); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .8; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(tip.x, tip.y); c.lineTo(b.x, b.y); c.stroke();
        const tw = Math.max(0, Math.sin(t * 2.2 + s.ph * 3)); if (tw > .92) S.add(c, () => glow(c, tip.x, tip.y, th * 1.1, 190, 90, (tw - .92) * 12));
      });
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, -th, -th, w + th, h + th, [[0, '#2f6f9f'], [.35, '#c6f1ff'], [.6, '#7fc8e8'], [1, '#eafcff']]));
      c.fillStyle = 'rgba(255,255,255,.8)'; S.sp.forEach(s => { const q = S.pt(s.u, s.o + S.mid), a = .4 + .6 * Math.max(0, Math.sin(t * 2 + s.ph)); c.globalAlpha = a; c.fillRect(q.x - .8, q.y - .8, 1.6, 1.6); }); c.globalAlpha = 1; c.restore();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.3; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.strokeStyle = 'rgba(40,100,150,.9)'; c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      for (let i = rate(S, 7); i > 0; i--) { const u = R(.25, .75), q = S.pt(u, S.oe + 4); S.emit({ x: q.x, y: q.y, vx: q.nx * R(4, 14), vy: R(10, 24), life: R(1.6, 2.6), r: R(1, 2) * S.u0, h: 200, l: 92, s: 40, wob: 8, type: 'dot' }); }
    } },

  /* 4 ── RAIO: arcos elétricos correndo pela borda e descargas para fora */
  { id: 'raio', name: 'Raio', th: .08,
    init(S) { S.arcs = [{ u: 0, v: .22, len: .11, tt: 0, j: [] }, { u: .33, v: -.18, len: .09, tt: 0, j: [] }, { u: .66, v: .3, len: .12, tt: 0, j: [] }]; S.fl = 0; S.nb = .8; S.bolt = null; },
    draw(c, S) {
      const { w, h, t, th, dt } = S; S.fl = Math.max(0, S.fl - dt * 4); S.nb -= dt;
      if (S.nb <= 0) { S.nb = R(.7, 1.7); S.fl = 1; S.bolt = { t: 0, u: Math.random(), j: [...Array(7)].map(() => R(-1, 1)) }; }
      S.halo(c, 215, .14 + .4 * S.fl);
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, -th, -th, w + th, h + th, [[0, '#080b22'], [.5, '#27308a'], [1, '#0a0e30']])); c.restore();
      c.strokeStyle = hsl(195, 100, 70, .55 + .35 * S.fl); c.lineWidth = 1.3; c.beginPath(); S.rrOff(c, -S.ie); c.stroke(); c.strokeStyle = 'rgba(8,10,30,.95)'; c.beginPath(); S.rrOff(c, S.oe); c.stroke();
      S.arcs.forEach(a => {
        a.u = (a.u + a.v * dt + 1) % 1; a.tt -= dt; const N = 16;
        if (a.tt <= 0 || !a.j.length) { a.tt = .05; a.j = [...Array(N + 1)].map((_, i) => i && i < N ? R(-.5, .5) : 0); }
        const pts = a.j.map((jv, i) => S.pt(a.u + a.len * i / N, S.mid + jv * th));
        S.add(c, () => [[th * .5, hsl(215, 100, 55, .28)], [th * .22, hsl(195, 100, 72, .8)], [th * .08, '#fff']].forEach(([lw, st]) => { c.strokeStyle = st; c.lineWidth = Math.max(.8, lw); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); }));
        S.add(c, () => glow(c, pts[N].x, pts[N].y, th * 1.1, 195, 80, .7));
      });
      if (S.bolt) {
        const b = S.bolt; b.t += dt; if (b.t > .2) S.bolt = null; else {
          const q = S.pt(b.u, S.oe), pts = [{ x: q.x, y: q.y }]; for (let i = 1; i <= 7; i++) pts.push({ x: q.x + q.nx * th * 5 * i / 7 + q.tx * b.j[i - 1] * th * .9, y: q.y + q.ny * th * 5 * i / 7 + q.ty * b.j[i - 1] * th * .9 });
          S.add(c, () => [[th * .5, hsl(215, 100, 60, .3 * (1 - b.t / .2))], [th * .16, hsl(190, 100, 85, 1 - b.t / .2)]].forEach(([lw, st]) => { c.strokeStyle = st; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); }));
        }
      }
    } },

  /* 5 ── NATUREZA: madeira, trepadeira com folhas, flores e vaga-lumes */
  { id: 'natureza', name: 'Natureza', th: .085,
    init(S) { S.lv = [...Array(30)].map((_, i) => ({ u: i / 30, side: i % 2 ? 1 : -1, ph: S.rnd() * TAU, s: .75 + S.rnd() * .5 })); S.ff = [...Array(7)].map(() => ({ u: S.rnd(), v: (S.rnd() - .5) * .05, ph: S.rnd() * TAU })); },
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 110, .12);
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, -th, w, h + th, [[0, '#3a2810'], [.5, '#7a5a2c'], [1, '#3a2810']]));
      c.strokeStyle = 'rgba(30,18,6,.45)'; c.lineWidth = .8; for (let i = 0; i < 70; i++) { const q = S.pt(i / 70, S.mid), a = S.pt(i / 70 + .012, S.mid + R(-.2, .2) * th); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(a.x, a.y); c.stroke(); } c.restore();
      c.strokeStyle = 'rgba(20,12,4,.9)'; c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      const vine = u => S.pt(u, S.mid + Math.sin(u * TAU * 22 + t * .8) * th * .3);
      c.strokeStyle = '#1f6a2c'; c.lineWidth = th * .26; c.beginPath(); for (let i = 0; i <= 260; i++) { const q = vine(i / 260); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.stroke();
      c.strokeStyle = '#6fd46a'; c.lineWidth = th * .08; c.beginPath(); for (let i = 0; i <= 260; i++) { const q = vine(i / 260); i ? c.lineTo(q.x - .5, q.y - .5) : c.moveTo(q.x, q.y); } c.stroke();
      S.lv.forEach((l, i) => {
        const q = vine(l.u), sw = Math.sin(t * 1.6 + l.ph) * .25, ang = Math.atan2(q.ny * l.side, q.nx * l.side) + sw, sz = th * .62 * l.s;
        c.save(); c.translate(q.x, q.y); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sz * .6, -sz * .55, sz * 1.5, 0); c.quadraticCurveTo(sz * .6, sz * .55, 0, 0); c.fillStyle = i % 3 ? '#3fae4a' : '#74d05c'; c.fill();
        c.strokeStyle = '#17501f'; c.lineWidth = .8; c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(sz * 1.3, 0); c.strokeStyle = 'rgba(210,255,190,.7)'; c.stroke(); c.restore();
      });
      for (let i = 0; i < 4; i++) {
        const q = S.corner(i, S.mid + th * .1); c.save(); c.translate(q.x, q.y); c.rotate(t * .25 + i);
        for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(th * .42, 0, th * .42, th * .24, 0, 0, TAU); c.fillStyle = i % 2 ? '#ffd1e6' : '#fff2f7'; c.fill(); c.strokeStyle = '#e07aa6'; c.lineWidth = .8; c.stroke(); }
        c.beginPath(); c.arc(0, 0, th * .22, 0, TAU); c.fillStyle = '#ffcf33'; c.fill(); c.restore();
      }
      S.add(c, () => S.ff.forEach(f => { const q = S.pt(f.u + f.v * t, S.oe + th * (.6 + .5 * Math.sin(t * .7 + f.ph)) + 4); glow(c, q.x, q.y, th * .7, 72, 62, .5 + .5 * Math.sin(t * 2.5 + f.ph)); }));
    } },

  /* 6 ── SOMBRA: fumaça roxa, cometas orbitando a borda */
  { id: 'sombra', name: 'Sombra', th: .08,
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 275, .16 + .06 * Math.sin(t * 2.4));
      for (let i = rate(S, 38); i > 0; i--) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: q.nx * R(2, 10), vy: -R(6, 16) + q.ny * 4, life: R(1.1, 1.8), r: R(6, 12) * S.u0, h: 272, s: 50, l: 20, a: .6, add: false, grow: true, back: true }); }
      for (let i = rate(S, 16); i > 0; i--) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: q.nx * R(4, 14), vy: -R(10, 26), life: R(.7, 1.2), r: R(2, 4) * S.u0, h: R(275, 295), l: 62 }); }
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, -th, -th, w + th, h + th, [[0, '#07040f'], [.5, '#2a1450'], [1, '#07040f']]));
      S.add(c, () => { for (let i = 0; i < 6; i++) { const q = S.pt((i / 6 + t * .04) % 1, S.mid); glow(c, q.x, q.y, th * 1.1, 275, 55, .35); } }); c.restore();
      c.strokeStyle = hsl(280, 90, 62, .7); c.lineWidth = 1.3; c.beginPath(); S.rrOff(c, -S.ie); c.stroke(); c.strokeStyle = 'rgba(5,2,10,.95)'; c.beginPath(); S.rrOff(c, S.oe); c.stroke();
      S.add(c, () => [0, .5].forEach(o => { const hu = t * .16 + o; for (let j = 0; j < 18; j++) { const k = 1 - j / 18, q = S.pt(hu - j * .0055, S.mid); glow(c, q.x, q.y, th * (.2 + .65 * k), 282, 55 + 25 * k * k, Math.pow(k, 1.4) * .95, j < 2); } }));
    } },

  /* 7 ── SANGUE: carmesim brilhante, gotas escorrendo e batimento cardíaco */
  { id: 'sangue', name: 'Sangue', th: .082,
    init(S) { const [a, b] = S.edgeU(2); S.dr = [...Array(7)].map((_, i) => ({ u: a + (b - a) * (.08 + .84 * (i + S.rnd() * .5) / 7), T: 2.6 + S.rnd() * 1.8, t0: S.rnd() * 5, L: S.th * (1.1 + S.rnd() * 1.6) })); },
    draw(c, S) {
      const { w, h, t, th } = S, bt = beat(t); S.halo(c, 355, .12 + .32 * bt);
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, -th, 0, h + th, [[0, '#5a0510'], [.4, '#c1121f'], [1, '#2a0206']]));
      c.fillStyle = `rgba(255,120,110,${.1 + .22 * bt})`; c.fillRect(-th * 2, -th * 2, w + th * 4, h + th * 4); c.restore();
      c.strokeStyle = 'rgba(255,170,160,.7)'; c.lineWidth = 1.4; c.beginPath(); S.rrOff(c, S.oe - 1); c.stroke(); c.strokeStyle = 'rgba(30,2,6,.95)'; c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      S.dr.forEach(d => {
        const k = ((t + d.t0) % d.T) / d.T, b = S.pt(d.u, S.oe - 1), rad = th * (.17 + .1 * Math.min(1, k / .7));
        c.fillStyle = '#b30f1e'; c.strokeStyle = '#6d0612'; c.lineWidth = .8;
        if (k < .7) { const e = 1 - Math.pow(1 - k / .7, 2), len = d.L * e; c.beginPath(); c.rect(b.x - th * .1, b.y - 1, th * .2, len + 1); c.fill(); c.beginPath(); c.arc(b.x, b.y + len, rad, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,200,200,.8)'; c.beginPath(); c.arc(b.x - rad * .35, b.y + len - rad * .3, rad * .3, 0, TAU); c.fill(); }
        else { const f = (k - .7) / .3, y = b.y + d.L + f * f * th * 5; c.globalAlpha = 1 - f; c.beginPath(); c.arc(b.x, y, rad, 0, TAU); c.fill(); c.globalAlpha = 1; }
      });
      if (Math.random() < S.dt * 14) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: q.nx * R(3, 10), vy: -R(4, 12), life: R(1, 1.7), r: R(4, 8) * S.u0, h: 355, l: 38, a: .35 + .3 * bt }); }
    } },

  /* 8 ── SAGRADO: auréola, raios de luz e partículas de luz subindo */
  { id: 'sagrado', name: 'Sagrado', th: .08,
    draw(c, S) {
      const { w, h, t, th } = S, cx = w / 2, cy = h / 2, mx = Math.max(w, h);
      c.save(); S.outside(c); S.add(c, () => {
        const g = c.createRadialGradient(cx, cy, mx * .35, cx, cy, mx * .95); g.addColorStop(0, 'rgba(255,236,170,.34)'); g.addColorStop(1, 'rgba(255,236,170,0)'); c.fillStyle = g; c.beginPath();
        for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + t * .14, d = .075; c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - d) * mx * 1.1, cy + Math.sin(a - d) * mx * 1.1); c.lineTo(cx + Math.cos(a + d) * mx * 1.1, cy + Math.sin(a + d) * mx * 1.1); c.closePath(); } c.fill();
      }); c.restore();
      S.halo(c, 48, .2 + .08 * Math.sin(t * 2));
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, -th, -th, w + th, h + th, [[0, '#d9b45a'], [.3, '#fffbe8'], [.6, '#f1d58a'], [1, '#fffef5']]));
      const X = (((t * .4) % 1.6) - .3) * (w + h) / 2, a = (w + h) * .08; c.fillStyle = S.lin(c, X - a, X - a, X + a, X + a, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-th * 2, -th * 2, w + th * 4, h + th * 4); c.restore();
      c.strokeStyle = 'rgba(190,140,40,.9)'; c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      const hy = -S.oe - th * .95 + Math.sin(t * 2) * th * .12;
      S.add(c, () => { [[th * .8, hsl(48, 100, 65, .22)], [th * .34, hsl(48, 100, 72, .8)], [th * .12, '#fffbe0']].forEach(([lw, st]) => { c.strokeStyle = st; c.lineWidth = lw; c.beginPath(); c.ellipse(cx, hy, w * .2, th * .42, 0, 0, TAU); c.stroke(); }); });
      for (let i = rate(S, 9); i > 0; i--) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: R(-5, 5), vy: -R(10, 28), life: R(1, 1.8), r: R(1.4, 2.6) * S.u0, h: 48, l: 86, type: 'spark', wob: 6 }); }
    } },

  /* 9 ── ARCANO: runas brilhantes, hexagramas e orbes mágicos orbitando */
  { id: 'arcano', name: 'Arcano', th: .085,
    init(S) { S.gl = [...Array(28)].map((_, i) => ({ u: (i + .5) / 28, k: Math.floor(S.rnd() * 6) })); },
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 262, .2 + .06 * Math.sin(t * 2.1));
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, -th, w, h + th, [[0, '#0b0826'], [.5, '#2c1f6b'], [1, '#0b0826']])); c.restore();
      c.strokeStyle = hsl(262, 90, 65, .8); c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      const g = th * .26; S.gl.forEach(o => {
        const q = S.pt(o.u, S.mid), wv = Math.pow(Math.max(0, Math.sin(o.u * TAU * 2 - t * 3)), 2), al = .35 + .65 * wv;
        c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.ty, q.tx)); c.strokeStyle = hsl(190, 100, 72, al); c.lineWidth = Math.max(1, th * .07); c.beginPath();
        switch (o.k) { case 0: c.moveTo(0, -g); c.lineTo(0, g); c.moveTo(-g * .6, 0); c.lineTo(g * .6, 0); break; case 1: c.arc(0, 0, g * .75, 0, TAU); c.moveTo(0, -g * .1); c.lineTo(0, g * .1); break;
          case 2: c.moveTo(0, -g); c.lineTo(g, g * .8); c.lineTo(-g, g * .8); c.closePath(); break; case 3: c.moveTo(-g, -g); c.lineTo(0, g); c.lineTo(g, -g); c.moveTo(0, -g); c.lineTo(0, g * .2); break;
          case 4: c.moveTo(0, -g); c.lineTo(g * .8, 0); c.lineTo(0, g); c.lineTo(-g * .8, 0); c.closePath(); break; default: c.moveTo(-g, -g * .5); c.lineTo(g, -g * .5); c.moveTo(-g, g * .5); c.lineTo(g, g * .5); c.moveTo(0, -g); c.lineTo(0, g); }
        c.stroke(); c.restore(); if (wv > .5) S.add(c, () => glow(c, q.x, q.y, th * .8, 190, 70, (wv - .5) * .8, false));
      });
      for (let i = 0; i < 4; i++) {
        const q = S.corner(i, S.mid), r0 = th * .85; c.save(); c.translate(q.x, q.y); c.rotate(t * .8 * (i % 2 ? 1 : -1)); c.fillStyle = '#120d3a'; c.beginPath(); c.arc(0, 0, r0, 0, TAU); c.fill(); c.strokeStyle = hsl(285, 100, 72, .95); c.lineWidth = 1.2; c.stroke();
        c.beginPath(); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 - PI / 2; c.lineTo(Math.cos(a) * r0 * .8, Math.sin(a) * r0 * .8); } c.closePath(); c.stroke(); c.beginPath(); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + PI / 2; c.lineTo(Math.cos(a) * r0 * .8, Math.sin(a) * r0 * .8); } c.closePath(); c.stroke(); c.restore();
        S.add(c, () => glow(c, q.x, q.y, r0 * 1.4, 285, 60, .3 + .2 * Math.sin(t * 3 + i)));
      }
      S.add(c, () => [[190, .13, 1], [285, .1, -1], [320, .17, 1]].forEach(([hu, sp, dr], i) => { for (let j = 0; j < 10; j++) { const k = 1 - j / 10, q = S.pt(dr * t * sp + i * .33 - j * .006 * dr, S.oe + th * .55); glow(c, q.x, q.y, th * (.2 + .4 * k), hu, 65, k * .95, j < 1); } }));
    } },

  /* 10 ── VENENO: gosma verde borbulhante e fumaça tóxica */
  { id: 'veneno', name: 'Veneno', th: .085,
    init(S) { S.go = [...Array(34)].map(() => ({ u: S.rnd(), r: .2 + S.rnd() * .2, ph: S.rnd() * TAU })); },
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 112, .18 + .08 * Math.sin(t * 3));
      for (let i = rate(S, 12); i > 0; i--) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: q.nx * R(2, 8), vy: -R(14, 30), life: R(1.5, 2.6), r: R(2, 6) * S.u0, h: 108, s: 100, l: 55, add: false, type: 'bubble', wob: 10 }); }
      for (let i = rate(S, 18); i > 0; i--) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: q.nx * R(3, 9), vy: -R(8, 18), life: R(1.2, 2), r: R(6, 12) * S.u0, h: 105, s: 80, l: 30, a: .5, add: false, grow: true, back: true }); }
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, -th, w, h + th, [[0, '#0b2a0e'], [.5, '#2f9f33'], [1, '#0b2a0e']])); c.restore();
      S.go.forEach(g => { const q = S.pt(g.u, S.oe - th * .1), r0 = th * g.r * (1 + .14 * Math.sin(t * 3 + g.ph)); c.fillStyle = '#2f9f33'; c.beginPath(); c.arc(q.x, q.y, r0, 0, TAU); c.fill(); c.fillStyle = 'rgba(210,255,190,.7)'; c.beginPath(); c.arc(q.x - r0 * .3, q.y - r0 * .3, r0 * .25, 0, TAU); c.fill(); });
      c.strokeStyle = hsl(110, 90, 62, .8); c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, -S.ie); c.stroke(); c.strokeStyle = 'rgba(5,25,8,.95)'; c.beginPath(); S.rrOff(c, S.oe - th * .2); c.stroke();
      S.add(c, () => { for (let i = 0; i < 10; i++) { const q = S.pt((i / 10 + t * .02) % 1, S.mid); glow(c, q.x, q.y, th * .8, 105, 60, .25 + .2 * Math.sin(t * 2.5 + i)); } });
    } },

  /* 11 ── OCEANO: água com ondas e espuma, bolhas subindo */
  { id: 'oceano', name: 'Oceano', th: .085,
    draw(c, S) {
      const { w, h, t, th } = S, N = 280, off = u => S.oe + th * .16 * (Math.sin(u * TAU * 22 - t * 3) + .5 * Math.sin(u * TAU * 13 + t * 2.2));
      S.halo(c, 195, .16);
      for (let i = rate(S, 8); i > 0; i--) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: q.nx * R(2, 8), vy: -R(14, 30), life: R(1.5, 2.4), r: R(2, 5.5) * S.u0, h: 195, s: 90, l: 65, add: false, type: 'bubble', wob: 8 }); }
      c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N, q = S.pt(u, off(u)); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.closePath(); rr(c, S.ie, S.ie, w - 2 * S.ie, h - 2 * S.ie, Math.max(0, S.r - S.ie));
      c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, -th, w, h + th, [[0, '#0a4a7a'], [.5, '#27b4d6'], [1, '#0a4a7a']]));
      S.add(c, () => { for (let i = 0; i < 12; i++) { const q = S.pt((i / 12 + t * .05) % 1, S.mid + Math.sin(t + i) * th * .25); c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.ty, q.tx)); c.fillStyle = hsl(185, 100, 75, .22 + .15 * Math.sin(t * 2 + i)); c.fillRect(-th * .7, -th * .08, th * 1.4, th * .16); c.restore(); } }); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 1.7; c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N, q = S.pt(u, off(u)); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.stroke();
      c.strokeStyle = 'rgba(180,240,255,.55)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N, q = S.pt(u, off(u) - th * .22); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.stroke();
      c.strokeStyle = 'rgba(4,40,70,.9)'; c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      if (Math.random() < S.dt * 9) { const u = Math.random(), q = S.pt(u, off(u)); S.emit({ x: q.x, y: q.y, vx: q.nx * R(8, 22), vy: -R(18, 40), ay: 90, life: R(.4, .7), r: R(1, 2) * S.u0, h: 190, l: 88, add: false, type: 'dot' }); }
    } },

  /* 12 ── CÓSMICO: nebulosa, estrelas piscando, planeta orbitando e estrela cadente */
  { id: 'cosmico', name: 'Cósmico', th: .085,
    init(S) { S.st = [...Array(52)].map(() => ({ u: S.rnd(), o: -S.th * .25 + S.rnd() * S.th * .95, ph: S.rnd() * TAU, b: S.rnd() < .22 })); S.ss = { t: 9, d: R(1.2, 2.4) }; },
    draw(c, S) {
      const { w, h, t, th, dt } = S; S.halo(c, 265, .16 + .05 * Math.sin(t * 1.8));
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, -th, w, h + th, [[0, '#070b24'], [.5, '#1a1150'], [1, '#060818']]));
      S.add(c, () => [[265, 0], [190, .33], [320, .66]].forEach(([hu, o], i) => { const q = S.pt((t * .02 + o) % 1, S.mid); glow(c, q.x, q.y, th * 3, hu, 55, .45 + .1 * Math.sin(t + i), false); }));
      S.add(c, () => S.st.forEach(s => { const q = S.pt(s.u, s.o + S.mid * .5), tw = .35 + .65 * Math.max(0, Math.sin(t * 2.2 + s.ph)); if (s.b) { c.fillStyle = `rgba(255,255,255,${tw})`; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r0 = i % 2 ? th * .05 : th * .24; c.lineTo(q.x + Math.cos(a) * r0, q.y + Math.sin(a) * r0); } c.closePath(); c.fill(); } else { c.fillStyle = `rgba(255,255,255,${tw})`; c.fillRect(q.x - .8, q.y - .8, 1.6, 1.6); } }));
      c.restore(); c.strokeStyle = hsl(265, 80, 70, .8); c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      const pu = (t * .045) % 1, pq = S.pt(pu, S.oe + th * .5), pr = th * .55, g = c.createRadialGradient(pq.x - pr * .3, pq.y - pr * .3, pr * .1, pq.x, pq.y, pr);
      g.addColorStop(0, '#bfe6ff'); g.addColorStop(.6, '#4f86d6'); g.addColorStop(1, '#1b2a6b'); c.fillStyle = g; c.beginPath(); c.arc(pq.x, pq.y, pr, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,215,160,.9)'; c.lineWidth = Math.max(1, th * .09); c.beginPath(); c.ellipse(pq.x, pq.y, pr * 1.6, pr * .45, -.4, 0, TAU); c.stroke();
      const mq = S.pt(-t * .09, S.oe + th * .45); c.fillStyle = '#d8d8f0'; c.beginPath(); c.arc(mq.x, mq.y, th * .2, 0, TAU); c.fill();
      S.ss.t += dt; if (S.ss.t > S.ss.d + .7) { S.ss.t = 0; S.ss.d = R(1.6, 3.2); S.ss.y = -th * R(1.4, 2.2); S.ss.x = w * R(.55, 1.05); }
      if (S.ss.t < .6) { const k = S.ss.t / .6, x = S.ss.x - k * w * .55, y = S.ss.y + k * th * .6, a = Math.sin(k * PI); S.add(c, () => { c.strokeStyle = S.lin(c, x, y, x + w * .16, y - th * .22, [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]); c.lineWidth = Math.max(1, th * .12); c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * .16, y - th * .22); c.stroke(); glow(c, x, y, th * .5, 200, 85, a); }); }
      if (Math.random() < dt * 6) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: R(-4, 4), vy: -R(4, 10), life: R(.8, 1.4), r: 1.4 * S.u0, h: R(190, 300), s: 80, l: 85, type: 'spark' }); }
    } },

  /* 13 ── DRAGÃO: escamas rubro-douradas, chifres nos cantos e olho de dragão */
  { id: 'dragao', name: 'Dragão', th: .09,
    draw(c, S) {
      const { w, h, t, th } = S; S.halo(c, 15, .22 + .08 * Math.sin(t * 3));
      S.bandPath(c); c.save(); c.clip('evenodd'); S.fillBand(c, S.lin(c, 0, -th, w, h + th, [[0, '#2a0508'], [.5, '#7a1410'], [1, '#2a0508']])); c.restore();
      const n = Math.round(S.L / (th * .62));
      for (let i = 0; i < n; i++) {
        const u = i / n, q = S.pt(u, S.mid + (i % 2 ? .13 : -.13) * th), sh = clamp(Math.sin(t * 2 - u * TAU * 3) * .5 + .5), ang = Math.atan2(q.ty, q.tx), r0 = th * .46;
        c.save(); c.translate(q.x, q.y); c.rotate(ang); c.beginPath(); c.arc(0, 0, r0, -PI / 2, PI / 2); c.closePath();
        const g = c.createLinearGradient(-r0, 0, r0, 0); g.addColorStop(0, hsl(8, 70, 18 + 20 * sh)); g.addColorStop(.6, hsl(i % 2 ? 40 : 12, 85, 32 + 25 * sh)); g.addColorStop(1, hsl(i % 2 ? 46 : 20, 90, 50 + 20 * sh)); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,214,120,.65)'; c.lineWidth = .7; c.stroke(); c.restore();
      }
      c.strokeStyle = 'rgba(255,200,90,.95)'; c.lineWidth = 1.4; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.strokeStyle = 'rgba(30,6,6,.95)'; c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      for (let i = 0; i < 4; i++) {
        const q = S.corner(i, S.oe * .6), tip = { x: q.x + q.nx * th * 1.9 + q.tx * th * .5 * (i % 2 ? 1 : -1), y: q.y + q.ny * th * 1.9 + q.ty * th * .5 * (i % 2 ? 1 : -1) };
        c.beginPath(); c.moveTo(q.x - q.tx * th * .5, q.y - q.ty * th * .5); c.lineTo(tip.x, tip.y); c.lineTo(q.x + q.tx * th * .5, q.y + q.ty * th * .5); c.closePath();
        const g = c.createLinearGradient(q.x, q.y, tip.x, tip.y); g.addColorStop(0, '#7a4a0a'); g.addColorStop(.5, '#f2c04a'); g.addColorStop(1, '#fff1b8'); c.fillStyle = g; c.fill(); c.strokeStyle = '#4a2a05'; c.lineWidth = 1; c.stroke();
      }
      const eu = (S.w / 2 - S.r) / S.L, eq = S.pt(eu, S.mid), m = t % 4, bl = m > 3.8 ? 1 - Math.sin((m - 3.8) / .2 * PI) * .92 : 1;
      S.add(c, () => glow(c, eq.x, eq.y, th * 1.5, 30, 55, .55 + .25 * Math.sin(t * 3)));
      c.save(); c.translate(eq.x, eq.y); c.scale(1, bl); c.beginPath(); c.ellipse(0, 0, th * .8, th * .5, 0, 0, TAU); const eg = c.createRadialGradient(0, 0, 0, 0, 0, th * .8); eg.addColorStop(0, '#fff29a'); eg.addColorStop(.6, '#ff9d1a'); eg.addColorStop(1, '#a33000'); c.fillStyle = eg; c.fill(); c.strokeStyle = '#2a0800'; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.ellipse(0, 0, th * .13, th * .44, 0, 0, TAU); c.fillStyle = '#120300'; c.fill(); c.restore();
      for (let i = rate(S, 12); i > 0; i--) { const q = S.pt(Math.random(), S.oe); if (q.ny > .55) continue; S.emit({ x: q.x, y: q.y, vx: R(-10, 10), vy: -R(30, 70), life: R(.8, 1.5), r: R(1.2, 2.4) * S.u0, h: R(20, 42), l: 65, type: 'spark' }); }
    } },

  /* 14 ── PRISMA: borda holográfica em arco-íris que gira e cintila */
  { id: 'prisma', name: 'Prisma', th: .08,
    draw(c, S) {
      const { w, h, t, th } = S; S.add(c, () => S.seg(c, S.oe, S.oe + th * .9, 120, u => hsl(u * 360 + t * 80, 100, 60, .14 + .05 * Math.sin(t * 2))));
      S.seg(c, -S.ie, S.oe, 200, u => hsl(u * 360 + t * 90, 95, 58 + 8 * Math.sin(u * TAU * 6 - t * 3), 1));
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.2; c.beginPath(); S.rrOff(c, S.oe); c.stroke(); c.strokeStyle = 'rgba(20,10,40,.85)'; c.beginPath(); S.rrOff(c, -S.ie); c.stroke();
      c.save(); S.bandPath(c); c.clip('evenodd'); S.add(c, () => { const X = (((t * .55) % 1.6) - .3) * (w + h) / 2, a = (w + h) * .07; c.fillStyle = S.lin(c, X - a, X - a, X + a, X + a, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-th * 2, -th * 2, w + th * 4, h + th * 4); }); c.restore();
      for (let i = rate(S, 10); i > 0; i--) { const q = S.pt(Math.random(), S.oe); S.emit({ x: q.x, y: q.y, vx: q.nx * R(4, 14), vy: -R(2, 14), life: R(.6, 1.1), r: R(1.5, 2.6) * S.u0, h: Math.random() * 360, l: 80, type: 'spark' }); }
    } },
];

export const AVATAR_FRAMES = FRAMES.map(f => ({ id: f.id, name: f.name }));
const DEF = Object.fromEntries(FRAMES.map(f => [f.id, f]));

/* ═══════════════════ USO DIRETO EM CANVAS DE JOGO ═══════════════════ */
export class AvatarFrame {
  constructor(id, opt = {}) { this.opt = opt; this.setFrame(id); }
  setFrame(id) { const d = DEF[id] || FRAMES[0]; this.id = d.id; this.fr = new Frame(d, this.opt); if (this.w) this.fr.resize(this.w, this.h); }
  resize(w, h = w) { this.w = w; this.h = h; this.fr.resize(w, h); }
  draw(ctx, x, y, dt = 1 / 60) { ctx.save(); ctx.translate(x, y); this.fr.render(ctx, Math.min(.05, dt)); ctx.restore(); }
}

/* ═══════════════════ USO EM HTML (DOM) ═══════════════════ */
const live = new Set(); let raf = 0, last = 0;
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function tick(now) { raf = 0; if (!live.size) return; const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || 0)); last = now; live.forEach(i => { if (i.visible) i.step(dt); }); raf = requestAnimationFrame(tick); }
function startLoop() { if (!raf && typeof document !== 'undefined' && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else startLoop(); });

class DomFrame {
  constructor(el, id, opt) {
    if (/^(IMG|CANVAS|VIDEO|INPUT)$/.test(el.tagName)) { const wrap = document.createElement('span'); wrap.style.cssText = 'position:relative;display:inline-block;line-height:0'; el.parentNode.insertBefore(wrap, el); wrap.appendChild(el); this.wrap = wrap; this.host = wrap; }
    else { this.host = el; if (getComputedStyle(el).position === 'static') { this.prevPos = el.style.position; el.style.position = 'relative'; } }
    this.opt = opt || {}; this.cv = document.createElement('canvas'); this.cv.className = 'af-canvas'; this.cv.style.cssText = 'position:absolute;pointer-events:none;z-index:5'; this.host.appendChild(this.cv);
    this.ctx = this.cv.getContext('2d'); this.visible = true; this.m = 0; this.dpr = 1; this.setFrame(id);
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(this.host);
    this.io = new IntersectionObserver(es => { this.visible = es[es.length - 1].isIntersecting; }, { rootMargin: '60px' }); this.io.observe(this.host);
    this.fit(); live.add(this); if (reduceMotion()) { for (let i = 0; i < 40; i++) this.step(1 / 30); live.delete(this); } else startLoop();
  }
  setFrame(id) { const d = DEF[id] || FRAMES[0]; this.id = d.id; this.fr = new Frame(d, this.opt); this.w = 0; this.fit(); }
  fit() {
    const w = this.host.offsetWidth, h = this.host.offsetHeight; if (!w || !h) return; const m = Math.ceil(Math.min(w, h) * .36), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.m = m; this.dpr = dpr; this.cv.width = (w + 2 * m) * dpr; this.cv.height = (h + 2 * m) * dpr; this.cv.style.cssText = `position:absolute;pointer-events:none;z-index:5;left:${-m}px;top:${-m}px;width:${w + 2 * m}px;height:${h + 2 * m}px`;
    this.w = w; this.h = h; this.fr.resize(w, h);
  }
  step(dt) {
    if (!this.w) { this.fit(); if (!this.w) return; }
    const c = this.ctx, d = this.dpr, m = this.m; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); c.setTransform(d, 0, 0, d, m * d, m * d); this.fr.render(c, dt);
  }
  destroy() { live.delete(this); this.ro.disconnect(); this.io.disconnect(); this.cv.remove(); if (this.wrap) { this.wrap.parentNode.insertBefore(this.host.firstChild, this.wrap); this.wrap.remove(); } else if (this.prevPos != null) this.host.style.position = this.prevPos; }
}
export function attachAvatarFrame(el, id = 'ouro', opt = {}) { const f = new DomFrame(el, id, opt); return { setFrame: i => f.setFrame(i), destroy: () => f.destroy(), canvas: f.cv, get id() { return f.id; } }; }

/* ═══════════════════ MOLDURA DAS DEUSAS (CSS) ═══════════════════ */
export const GODDESS_RARITY_COLORS = {
  branco: ['#e9e9f4', '#ffffff'], verde: ['#4fe08a', '#d6ffe6'], azul: ['#4fa3ff', '#d4eaff'], roxo: ['#b26cff', '#ecd9ff'],
  amarelo: ['#ffd84a', '#fff5c2'], laranja: ['#ff9a3c', '#ffe0bd'], abissal: ['#ff3d5e', '#ffd0d8'], dourado: ['#ffd36b', '#fff3c4'],
};
const GF_CSS = `
.gf{position:relative;isolation:isolate;overflow:hidden;border-radius:var(--gf-r,16px);--gf-c:#ffd36b;--gf-c2:#fff3c4;--gf-bg:#140e22;--gf-w:3px;box-shadow:0 0 16px -3px var(--gf-c),0 0 0 1px color-mix(in srgb,var(--gf-c) 35%,transparent)}
.gf::before{content:'';position:absolute;left:50%;top:50%;width:230%;aspect-ratio:1;translate:-50% -50%;z-index:-2;
  background:conic-gradient(from 0deg,color-mix(in srgb,var(--gf-c) 25%,transparent) 0 30%,var(--gf-c) 55%,var(--gf-c2) 68%,var(--gf-c) 78%,color-mix(in srgb,var(--gf-c) 25%,transparent) 92%);animation:gf-spin 3.8s linear infinite;will-change:rotate}
.gf::after{content:'';position:absolute;inset:var(--gf-w);border-radius:calc(var(--gf-r,16px) - var(--gf-w));background:var(--gf-bg);z-index:-1}
.gf-shine{position:absolute;top:-10%;bottom:-10%;left:-45%;width:32%;pointer-events:none;z-index:3;background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent);transform:translateX(0) skewX(-18deg);animation:gf-sweep 3.6s ease-in-out infinite;mix-blend-mode:screen}
.gf-sp{position:absolute;width:14px;height:14px;pointer-events:none;z-index:4;background:var(--gf-c2);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);opacity:0;filter:drop-shadow(0 0 4px var(--gf-c));animation:gf-twinkle 2.6s ease-in-out infinite}
.gf-sp.s1{left:5px;top:5px}.gf-sp.s2{right:5px;top:5px;animation-delay:.65s}.gf-sp.s3{right:5px;bottom:5px;animation-delay:1.3s}.gf-sp.s4{left:5px;bottom:5px;animation-delay:1.95s}
.gf-paused::before,.gf-paused .gf-shine,.gf-paused .gf-sp{animation-play-state:paused}
@keyframes gf-spin{to{rotate:360deg}}
@keyframes gf-sweep{0%,18%{transform:translateX(0) skewX(-18deg)}62%,100%{transform:translateX(520%) skewX(-18deg)}}
@keyframes gf-twinkle{0%,100%{opacity:0;scale:.3}45%{opacity:1;scale:1.15}70%{opacity:.2;scale:.6}}
@media (prefers-reduced-motion:reduce){.gf::before,.gf-shine,.gf-sp{animation:none}.gf-sp{opacity:.8}}
`;
let gfIO = null;
export function attachGoddessFrame(el, opt = {}) {
  if (!document.getElementById('gf-css')) { const s = document.createElement('style'); s.id = 'gf-css'; s.textContent = GF_CSS; document.head.appendChild(s); }
  const key = String(opt.rarity || 'dourado').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), [c1, c2] = GODDESS_RARITY_COLORS[key] || GODDESS_RARITY_COLORS.dourado;
  el.classList.add('gf'); el.style.setProperty('--gf-c', c1); el.style.setProperty('--gf-c2', c2);
  if (!el.querySelector(':scope > .gf-shine')) { el.insertAdjacentHTML('beforeend', '<i class="gf-shine"></i><i class="gf-sp s1"></i><i class="gf-sp s2"></i><i class="gf-sp s3"></i><i class="gf-sp s4"></i>'); }
  if (typeof IntersectionObserver !== 'undefined') { gfIO = gfIO || new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('gf-paused', !e.isIntersecting)), { rootMargin: '80px' }); gfIO.observe(el); }
  return { destroy() { gfIO && gfIO.unobserve(el); el.classList.remove('gf', 'gf-paused'); el.querySelectorAll(':scope > .gf-shine, :scope > .gf-sp').forEach(n => n.remove()); } };
}