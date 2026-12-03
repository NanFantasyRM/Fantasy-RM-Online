/*
  skillSfx.js — Fantasy RM · efeitos sonoros sintetizados (Web Audio) para as 110 skills
  Sem arquivos de áudio: cada som é gerado em código, sincronizado com a animação do skillFx.js
  (carga → golpe/projétil → impacto). Cada skill tem timbre próprio: o som muda com o tipo da skill,
  o elemento (fogo, gelo, raio, veneno, sagrado, sombra, sangue), o ícone (escudo, machado, espada...),
  a classe (Guerreiro mais grave, Assassino mais agudo) e um pequeno desvio de tom único por nome.

  USO
    import { SkillFX } from './skillFx.js';
    import { SkillSfx } from './skillSfx.js';

    const sfx = new SkillSfx({ volume: 0.8 });          // cria o áudio sozinho no 1º toque/clique do jogador
    const fx  = new SkillFX({ scale: 4, ground: 95, sfx });   // pronto: toda skill agora toca o som junto

    sfx.setVolume(0.5);     // 0..1   (ex.: slider de volume nas configurações)
    sfx.mute(true);         // liga/desliga

  Navegadores só liberam áudio depois de um toque do jogador; o SkillSfx já escuta o 1º clique/toque
  da página. Antes disso os sons são descartados em silêncio (nunca quebram o jogo).
  Várias skills ao mesmo tempo: há limite de vozes e atenuação automática para não estourar.
*/

const sfxClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sfxR = (a, b) => a + Math.random() * (b - a);
const sfxHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const sfxSlug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const SFX_CLS = { Guerreiro: .88, Arqueiro: 1, Mago: 1.05, Assassino: 1.13 };
const SFX_LIM = { slash: 5, hit: 6, proj: 8, bolt: 4, icon: 5, pillar: 3, glyph: 2, spikes: 2, arch: 3, charge: 2, ult: 1, plate: 2, glass: 2 };
const SFX_PRIO = { hit: 1, arch: 1, ult: 1, charge: 1 };
/* ajuste de volume por skill (calculado medindo o som renderizado de cada uma) */
export const SFX_TRIM = /*TRIM*/{"golpe_pesado":1.25,"corte_duplo":1.12,"provocar":1.6,"investida":1.54,"postura_de_ferro":1.22,"golpe_de_escudo":1.14,"guarda_real":1.15,"provocacao_em_massa":1.37,"muralha_de_aco":1.08,"corte_do_guardiao":1.06,"furia_carmesim":1.26,"machado_brutal":1.08,"sede_de_sangue":1.16,"ruptura":1.02,"execucao":0.95,"escudo_imperial":0.87,"fortaleza_real":0.83,"desafio_do_rei":0.83,"barreira_sagrada":0.86,"julgamento_do_guardiao":0.78,"frenesi_de_sangue":0.75,"ruptura_carmesim":0.79,"furia_incontrolavel":0.85,"carnificina":0.73,"golpe_do_carrasco":0.77,"tiro_preciso":1.6,"rajada":1.6,"flecha_venenosa":1.58,"disparo_rapido":1.6,"armadilha":1.14,"flecha_perfurante":1.16,"chuva_de_flechas":1.04,"veneno_mortal":1.07,"armadilha_congelante":1.03,"olho_de_aguia":1.35,"tiro_letal":1.16,"mira_perfeita":1.14,"rajada_critica":1.15,"quebra_armadura":0.99,"disparo_explosivo":1.06,"flecha_selvagem":0.8,"armadilha_bestial":0.75,"veneno_profundo":0.79,"rajada_do_cacador":0.79,"predador_supremo":0.86,"tiro_perfurante":0.82,"marca_fatal":0.8,"disparo_de_longo_alcance":0.79,"quebra_de_armadura":0.76,"bala_do_destino":0.8,"bola_de_fogo":1.31,"raio_arcano":1.27,"gelo":1.36,"explosao":1.33,"escudo_magico":1.21,"meteoro":1.07,"tempestade_arcana":0.84,"nevasca":1.05,"relampago_supremo":0.96,"amplificacao_magica":1.36,"luz_sagrada":1.05,"cura_maior":1.09,"cura_em_grupo":1.1,"bencao_do_grupo":1.3,"maldicao_sagrada":0.99,"meteoro_arcano":0.78,"zero_absoluto":0.8,"tempestade_de_raios":0.73,"colapso_magico":0.8,"cataclismo_elemental":0.75,"furia_elemental":0.8,"prisao_de_gelo":0.8,"tempestade_flamejante":0.74,"ruptura_terrestre":0.8,"convergencia_elemental":0.8,"chama_purificadora":0.79,"sentenca_divina":0.77,"marca_do_inquisidor":0.79,"lanca_sagrada":0.81,"julgamento_celestial":0.72,"cura_divina":0.82,"santuario":0.83,"bencao_suprema":0.83,"purificacao":0.88,"luz_celestial":0.76,"corte_sombrio":1.41,"veneno":1.26,"ataque_duplo":1.27,"evasao":1.56,"emboscada":1.19,"golpe_furtivo":1.09,"hemorragia":1.08,"passo_sombrio":1.04,"danca_de_laminas":1.09,"execucao_sombria":1.01,"lamina_venenosa":1.16,"roubar_defesa":1.14,"bomba_de_fumaca":1.16,"ataque_oportunista":1.07,"maos_rapidas":1.33,"lamina_das_sombras":0.79,"hemorragia_profunda":0.8,"passo_fantasma":0.79,"mil_cortes":0.76,"execucao_noturna":0.78,"veneno_fantasma":0.79,"roubo_de_armadura":0.79,"nevoa_toxica":0.77,"golpe_oportunista":0.78,"assalto_fantasma":0.75}/*END*/;

const hueOf = h => ((h || 0) % 360 + 360) % 360;

export const SFX_VERSION = 'v7-sem-tuba';
export class SkillSfx {
  constructor(o = {}) {
    this.ac = o.ctx || null; this.ownCtx = !o.ctx; this.volume = o.volume ?? .9; this.muted = false; this.mul = 1; this.active = 0; this.win = Object.create(null); this.seeds = Object.create(null);
    if (this.ownCtx && o.autoUnlock !== false && typeof window !== 'undefined') {
      const f = () => { this.unlock(); ['pointerdown', 'keydown', 'touchstart'].forEach(e => window.removeEventListener(e, f, true)); };
      ['pointerdown', 'keydown', 'touchstart'].forEach(e => window.addEventListener(e, f, true));
    }
  }
  unlock() { return this.ensure(); }
  setVolume(v) { this.volume = sfxClamp(v, 0, 1); if (this.master) this.master.gain.value = this.volume; }
  mute(m = true) { this.muted = !!m; }

  ensure() {
    if (!this.ac) {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC) return false;
      try { this.ac = new AC({ latencyHint: 'interactive' }); } catch (e) { return false; }
    }
    if (!this.master) this.build();
    if (this.ownCtx && this.ac.state === 'suspended' && this.ac.resume) this.ac.resume().catch(() => {});
    return true;
  }
  build() {
    const ac = this.ac;
    this.master = ac.createGain(); this.master.gain.value = this.volume;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .2;
    /* corta todo o grave/médio-grave (abaixo de ~320Hz): garante que nenhum som de tuba/corneta passe */
    const hp1 = ac.createBiquadFilter(), hp2 = ac.createBiquadFilter(); [hp1, hp2].forEach(h => { h.type = 'highpass'; h.frequency.value = this.lowCut ?? 400; h.Q.value = .707; });
    this.master.connect(hp1); hp1.connect(hp2); hp2.connect(comp); comp.connect(ac.destination);
    this.dry = ac.createGain(); this.dry.connect(this.master);
    const len = Math.floor(ac.sampleRate * 1.3), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.verb = ac.createConvolver(); this.verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = .5; this.verb.connect(wet); wet.connect(this.master);
    const nl = ac.sampleRate * 2, nb = ac.createBuffer(1, nl, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1; this.nbuf = nb;
  }

  /* ───────── roteamento por evento ───────── */
  seedOf(k) {
    if (!k) return { pm: 1, v: 0, cls: '' };
    let s = this.seeds[k.name];
    if (!s) { const h = sfxHash(k.name); s = { pm: (.92 + (h % 1000) / 1000 * .2) * (SFX_CLS[k.cls] || 1), v: (h >> 10) % 3, cls: k.cls }; this.seeds[k.name] = s; }
    return s;
  }
  gate(type, t) {
    const w = this.win[type] || (this.win[type] = []); while (w.length && t - w[0] > .12) w.shift();
    const n = w.length; if (n >= (SFX_LIM[type] ?? 6)) return -1; w.push(t); return 1 / Math.sqrt(1 + n * .7);
  }
  cue(type, d = {}, when = 0) {
    if (this.muted || !this.ensure()) return;
    if (this.ownCtx && this.ac.state !== 'running') return;
    const h = this['_' + type]; if (!h) return;
    const t = this.ac.currentTime + (when || 0) + .005, k = d.k || null, sd = this.seedOf(k), att = this.gate(type, t);
    if (att < 0 || (this.active > 110 && !SFX_PRIO[type])) return;
    this.mul = att * (SFX_TRIM[sfxSlug(k ? k.name : '')] ?? 1);
    try { h.call(this, t, d, sd); } catch (e) { /* o som nunca quebra o jogo */ }
  }

  /* ───────── primitivas ───────── */
  _out(n, rev, pan) {
    if (pan && this.ac.createStereoPanner) { const p = this.ac.createStereoPanner(); p.pan.value = sfxClamp(pan, -1, 1); n.connect(p); n = p; }
    n.connect(this.dry); if (rev > 0) { const s = this.ac.createGain(); s.gain.value = rev; n.connect(s); s.connect(this.verb); }
  }
  _env(e, t, a, dur, g, sus) {
    e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a);
    const end = t + Math.max(a + .01, dur); if (sus) e.gain.setValueAtTime(g, Math.min(end - .005, t + a + (dur - a) * sus));
    e.gain.exponentialRampToValueAtTime(.0001, end);
  }
  /* nada de nota sustentada/deslizando na faixa de metais: vira batida curta e seca */
  guard(o, isFm) {
    if (Math.max(o.f, o.f2 || 0) <= 320 && o.dur > .16) o = Object.assign({}, o, { dur: .16, a: .002, sus: 0, vib: null, type: 'sine', g: (o.g ?? .2) * .8 });
    const f = Math.min(o.f, o.f2 || o.f), F = Math.max(o.f, o.f2 || o.f);
    if (o.dur > .22 && F > 140 && f < 2200) { o = Object.assign({}, o, { dur: .2, a: .003, sus: 0, vib: null, g: (o.g ?? .2) * .55 }); if (o.type === 'sawtooth' || o.type === 'square') o.type = 'triangle'; }
    else if (o.type === 'sawtooth' && o.dur > .15) o = Object.assign({}, o, { type: 'triangle' });
    return o;
  }
  _track(src) { this.active++; src.onended = () => { this.active--; }; }
  osc(o) {
    o = this.guard(o);
    if (o.f > 16000) return;
    const ac = this.ac, t = o.t, dur = o.dur, g = (o.g ?? .3) * this.mul, os = ac.createOscillator(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t);
    if (o.f2 && o.f2 !== o.f) { if (o.lin) os.frequency.linearRampToValueAtTime(o.f2, t + dur); else os.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + dur); }
    if (o.det) os.detune.value = o.det; let n = os;
    if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || .7; n.connect(f); n = f; }
    if (o.hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; n.connect(f); n = f; }
    const e = ac.createGain(); this._env(e, t, o.a ?? .004, dur, g, o.sus); n.connect(e);
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + .05); }
    this._out(e, o.rev || 0, o.pan); os.start(t); os.stop(t + dur + .05); this._track(os);
  }
  nz(o) {
    if (o.ft === 'lowpass' && Math.max(o.f || 1000, o.f2 || 0) <= 900 && o.dur > .18) o = Object.assign({}, o, { dur: .16, a: .002, g: (o.g ?? .3) * .6 });
    if ((o.ft || 'bandpass') === 'bandpass' && Math.min(o.f || 1000, o.f2 || 1e5) < 1200 && (o.q ?? .8) > .7) o = Object.assign({}, o, { q: .6 });
    const ac = this.ac, t = o.t, dur = o.dur, g = (o.g ?? .3) * this.mul, s = ac.createBufferSource(); s.buffer = this.nbuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + dur); f.Q.value = o.q ?? .8;
    s.connect(f); const e = ac.createGain(); this._env(e, t, o.a ?? .003, dur, g, o.sus); f.connect(e); this._out(e, o.rev || 0, o.pan); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); this._track(s);
  }

  /* blocos prontos */
  thump(t, f0, f1, dur, g) { this.osc({ t, f: f0, f2: f1, dur, g, a: .002 }); }
  metal(t, f, g, dur = .6, rev = .2) { [[1, 1], [2.76, .7], [5.4, .45], [8.93, .3]].forEach(([r, k], i) => this.osc({ t, f: f * r, dur: dur / (1 + i * .6), g: g * k, a: .001, rev })); this.nz({ t, dur: .025, g: g * .6, ft: 'highpass', f: 4000 }); }
  bell(t, f, g, dur = 1.2, rev = .5) { while (f < 1100) f *= 2; dur = Math.min(dur, .55); [[1, 1, 1], [2.76, .6, .6], [5.4, .35, .35], [8.93, .2, .25]].forEach(([r, k, d]) => this.osc({ t, f: f * r, dur: dur * d, g: g * k, a: .001, rev })); this.nz({ t, dur: .02, g: g * .5, ft: 'highpass', f: 5000 }); }
  chime(t, f, g, dur = .9) { while (f < 1300) f *= 2; dur = Math.min(dur, .4); this.osc({ t, f, dur, g, a: .001, rev: .5 }); this.osc({ t, f: f * 2.76, dur: dur * .4, g: g * .4, a: .001, rev: .5 }); }
  bubble(t, f, g) { this.osc({ t, f, f2: f * 2.2, dur: .07, g, a: .004, rev: .1 }); }
  crackle(t, dur, g, rate, f = 3000) { const n = Math.floor(dur * rate); for (let i = 0; i < n; i++) this.nz({ t: t + Math.random() * dur, dur: .012 + Math.random() * .02, g: g * (.3 + Math.random() * .7), ft: 'bandpass', f: f * (.5 + Math.random()), q: 1.2 }); }
  zap(t, g, dur = .18, f0 = 2400, f1 = 120) { this.osc({ t, type: 'sawtooth', f: f0, f2: f1, dur, g, a: .001, lp: 6000, vib: [90, f0 * .15] }); this.nz({ t, dur: dur * .5, g: g * .7, ft: 'highpass', f: 3000 }); }
  whoosh(t, dur, g, f0, f1, q = .9, rev = .15, pan = 0) { this.nz({ t, dur, a: dur * .4, g, ft: 'bandpass', f: f0, f2: f1, q, rev, pan }); }
  fm(o) {
    o = this.guard(o, true);
    const ac = this.ac, t = o.t, dur = o.dur, c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain();
    c.frequency.setValueAtTime(o.f, t); m.frequency.setValueAtTime(o.f * (o.r || 2.01), t);
    if (o.f2) { c.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + dur); m.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2 * (o.r || 2.01)), t + dur); }
    mg.gain.setValueAtTime(o.f * (o.idx ?? 3), t); mg.gain.exponentialRampToValueAtTime(Math.max(1, o.f * (o.idx ?? 3) * .04), t + dur); m.connect(mg); mg.connect(c.frequency);
    const e = ac.createGain(); this._env(e, t, o.a ?? .002, dur, (o.g ?? .2) * this.mul, o.sus); c.connect(e); this._out(e, o.rev || 0, o.pan);
    c.start(t); m.start(t); c.stop(t + dur + .05); m.stop(t + dur + .05); this._track(c);
  }
  growl(t, dur, f, g) { this.nz({ t, dur, a: dur * .15, g, ft: 'bandpass', f: f * 2.2, f2: f * 1.4, q: 1.6, rev: .15 }); this.nz({ t, dur, a: dur * .1, g: g * .8, ft: 'lowpass', f: f * 3, q: .5 }); }
  choir(t, dur, f, g) { this.nz({ t, dur, a: dur * .5, g: g * 1.2, ft: 'bandpass', f: f * 6, f2: f * 9, q: 2.5, rev: .7 }); this.nz({ t, dur, a: dur * .5, g: g * .6, ft: 'highpass', f: 6500, rev: .7 }); }
  riser(t, dur, g, f0, f1) { this.nz({ t, dur, a: dur * .9, g, ft: 'bandpass', f: f0, f2: f1, q: 1.4, rev: .3 }); this.nz({ t, dur, a: dur * .9, g: g * .6, ft: 'highpass', f: 5000, f2: 9000 }); this.osc({ t, f: 40, f2: 110, dur, g: g * .6, a: dur * .9 }); this.thump(t + dur * .85, 70, 40, dur * .3, g * 1.5); }
  brass(t, f, dur, g) { this.growl(t, dur, f * .9, g * 1.1); this.thump(t, f * .8, 40, dur * .6, g * 1.4); }
  /* armas */
  swish(t, g, pm, heavy) { const a = heavy ? 1 : 1.6; this.nz({ t, dur: .07 * a, a: .03 * a, g, ft: 'bandpass', f: (heavy ? 350 : 1100) * pm, f2: (heavy ? 1100 : 3600) * pm, q: 1.7, rev: .1 }); this.nz({ t: t + .06 * a, dur: .12 * a, a: .01, g: g * .9, ft: 'bandpass', f: (heavy ? 1100 : 3600) * pm, f2: (heavy ? 260 : 900) * pm, q: 1.3, rev: .15 }); this.nz({ t, dur: .2 * a, a: .08, g: g * .5, ft: 'lowpass', f: heavy ? 700 : 1500 }); if (!heavy) this.osc({ t, f: 2600 * pm, f2: 1700 * pm, dur: .13, g: g * .14, a: .03, hp: 1200 }); }
  clang(t, f, g, dur = .7) { dur = Math.min(dur, .35); [[1, 1, 1], [2.32, .8, .7], [4.25, .6, .5], [6.63, .45, .35], [9.38, .3, .22]].forEach(([r, k, d]) => { this.osc({ t, f: f * r, dur: dur * d, g: g * k * .55, a: .0008, rev: .25 }); }); this.nz({ t, dur: .03, g: g * 1.1, ft: 'highpass', f: 5000 }); this.nz({ t, dur: .08, g: g * .8, ft: 'bandpass', f: f * 4, q: 1.5 }); }
  weaponHit(t, kind, sd, g, pw) {
    const pm = sd.pm, v = sd.v;
    if (kind === 'axe') { this.thump(t, 120 * pm, 36, .38, .75 * g); this.nz({ t, dur: .22, g: .55 * g, ft: 'lowpass', f: 1200, f2: 140, q: .6, rev: .1 }); this.nz({ t, dur: .05, g: .6 * g, ft: 'bandpass', f: 1900 * pm, q: .9 }); this.clang(t + .005, 330 * pm, .22 * g, .5); this.crackle(t + .03, .25, .12 * g, 30, 1100); }
    else if (kind === 'dagger') { this.nz({ t, dur: .06, g: .5 * g, ft: 'bandpass', f: 3400 * pm, q: 1.1 }); this.clang(t, (1250 + v * 150) * pm, .2 * g, .35); this.thump(t, 170 * pm, 70, .12, .3 * g); }
    else { this.thump(t, 140 * pm, 50, .22, .5 * g); this.nz({ t, dur: .05, g: .55 * g, ft: 'bandpass', f: 2800 * pm, q: .8 }); this.clang(t, (760 + v * 110) * pm, .3 * g, .8); this.nz({ t: t + .02, dur: .25, g: .12 * g, ft: 'highpass', f: 6000, rev: .3 }); }
  }
  weaponKind(d, sd) { const k = d.k, ico = k && k.p && k.p.ico, nm = k ? k.name.toLowerCase() : ''; if (ico === 'axe' || /machado|cutelo|rachar|furia|ira |decap/.test(nm)) return 'axe'; if (ico === 'dagger' || sd.cls === 'Assassino' || /adaga|punhal|lamina/.test(nm)) return 'dagger'; return 'sword'; }
  click(t, g = .2) { this.nz({ t, dur: .012, g, ft: 'highpass', f: 3500 }); }

  /* ───────── estilo do impacto (fogo, gelo, aço...) ───────── */
  style(d, k) {
    const h = hueOf(d.h), t = k && k.t, ico = k && k.p && k.p.ico;
    if (d.kind === 'ice') return 'ice'; if (d.kind === 'holy') return 'holy';
    if (t === 'shatter') return 'steel';
    if ((t === 'shot' || t === 'volley' || t === 'storm') && (!k.p.shape || k.p.shape === 'arrow' || k.p.shape === 'spear')) return 'arrow';
    const red = h >= 330 || h < 14, green = h >= 75 && h < 165;
    if (t === 'melee' || t === 'dash' || t === 'shadow') return red ? 'blood' : green ? 'poison' : 'steel';
    if (t === 'icon' && ['shield', 'dagger', 'sword', 'axe'].includes(ico) && !green && !red) return 'steel';
    if (h >= 165 && h <= 230) return 'ice'; if (green) return 'poison';
    if (h >= 240 && h < 330) return ['zap', 'aoe', 'meteor', 'storm', 'pillar', 'mark', 'heal', 'buff'].includes(t) ? 'arcane' : 'shadow';
    if (red) return (t === 'dot' || t === 'quake' || t === 'icon') ? 'blood' : 'fire';
    if (h < 38) return 'fire';
    return (t === 'pillar' || t === 'heal' || t === 'buff') ? 'holy' : 'zap';
  }

  /* ───────── eventos ───────── */
  _charge(t, d, sd) {
    const lv = d.lv || 1, dur = Math.max(.1, d.d || .2), pm = sd.pm, h = hueOf(d.h);
    this.riser(t, dur, .06 + .06 * lv, 500 * pm, 3000 * pm);
    if (lv >= 2) { this.fm({ t, f: 200 * pm, f2: 520 * pm, r: 1.41, idx: 2, dur, g: .1, a: dur * .9, rev: .3 }); for (let i = 0; i < 5; i++) this.osc({ t: t + Math.random() * dur, f: (2400 + Math.random() * 3000) * pm, dur: .12, g: .05, rev: .5 }); }
    if (lv >= 3) { this.choir(t, dur + .3, 220 * pm, .22); this.nz({ t, dur: dur + .3, a: dur * .9, g: .22, ft: 'highpass', f: 3000, f2: 8000, rev: .4 }); }
  }
  _ult(t, d, sd) { const pm = sd.pm; this.nz({ t, dur: .5, a: .005, g: .4, ft: 'highpass', f: 1500, f2: 6000, rev: .5 }); this.clang(t, 700 * pm, .25, 1.2); this.nz({ t, dur: .08, g: .5, ft: 'bandpass', f: 2200, q: .6 }); this.crackle(t + .04, .8, .16, 30, 3500); for (let i = 0; i < 6; i++) this.osc({ t: t + .03 + i * .05, f: (2200 + Math.random() * 3500) * pm, dur: .3, g: .06, rev: .6 }); }
  _arch(t, d, sd) {
    const k = d.k; if (!k) return; const p = k.p, pm = sd.pm, lv = d.lv || 1, h = hueOf(p.h);
    switch (k.t) {
      case 'heal': {
        const n = lv >= 3 ? 5 : lv === 2 ? 4 : 3, sc = [0, 4, 7, 12, 16];
        for (let i = 0; i < n; i++) this.chime(t + i * .09, 523 * pm * Math.pow(2, sc[i] / 12), .1, .9);
        this.nz({ t, dur: .6, a: .1, g: .04, ft: 'highpass', f: 7000, rev: .5 });
        if (lv >= 2 || p.pillar) this.choir(t, 1.2, 261 * pm, .09);
        if ((p.spread || 0) > 20) this.chime(t + .3, 784 * pm, .07, 1);
        break;
      }
      case 'buff': {
        const roar = p.shake || (p.rate >= 4 && (h > 330 || h < 20 || (h > 270 && h < 300)));
        this.nz({ t, dur: .45, a: .3, g: .1, ft: 'bandpass', f: 600 * pm, f2: 3000 * pm, q: 1, rev: .2 }); this.osc({ t, type: 'triangle', f: 220 * pm, f2: 880 * pm, dur: .45, g: .12, a: .3 });
        this.chime(t + .42, 988 * pm, .09, .8); if (p.aura) this.osc({ t, f: 110 * pm, dur: 1, g: .08, a: .15, rev: .3 });
        if (roar) { this.brass(t, 95 * pm, .5, .25); this.nz({ t, dur: .45, g: .15, ft: 'bandpass', f: 500, q: .8 }); this.thump(t, 80, 40, .3, .3); }
        break;
      }
      case 'shield': {
        this.metal(t, 520 * pm, .22, .5); this.osc({ t, f: 260 * pm, dur: .6, g: .1, rev: .3 }); this.nz({ t: t + .05, dur: .4, a: .1, g: .04, ft: 'highpass', f: 6500, rev: .5 });
        if (p.kind === 'wall') { this.nz({ t, dur: .6, a: .1, g: .2, ft: 'lowpass', f: 500 }); for (let i = 0; i < 4; i++) this.thump(t + i * .08, 110, 50, .15, .25); }
        break;
      }
      case 'taunt': {
        const n = p.n || 3; this.thump(t, 70, 40, .35, .3 * (1 + (p.shake || 2) * .06));
        for (let i = 0; i < n; i++) { this.brass(t + i * .14, 98 * pm * (1 + i * .02), .22, .2); this.nz({ t: t + i * .14, dur: .15, g: .1, ft: 'bandpass', f: 700, q: .8 }); }
        break;
      }
      case 'mark': this.osc({ t, f: 1800 * pm, dur: .05, g: .12 }); this.osc({ t: t + .12, f: 2400 * pm, dur: .05, g: .12 }); this.chime(t + .4, 2200 * pm, .1, .5); if (p.glyph) this.osc({ t, f: 330 * pm, f2: 440 * pm, dur: .9, g: .08, rev: .4 }); break;
      case 'trap': this.click(t, .25); this.metal(t + .5, 900 * pm, .25, .3); this.thump(t + .5, 160, 60, .15, .3); if (p.freeze) this.crackle(t + .5, .5, .1, 30, 5000); break;
      case 'cloud': this.thump(t, 120, 60, .15, .2); this.nz({ t, dur: p.d || 1.5, a: (p.d || 1.5) * .15, g: .1, ft: 'highpass', f: 2500, f2: 1500, rev: .2 }); break;
      case 'dot': {
        const D = p.d || 1.4, green = h >= 75 && h < 165;
        if (green) for (let i = 0; i < Math.round(D * 5); i++) this.bubble(t + .05 + Math.random() * D, (260 + Math.random() * 400) * pm, .09);
        else if (h > 330 || h < 20) for (let i = 0; i < Math.round(D * 3); i++) this.osc({ t: t + Math.random() * D, f: 500 * pm, f2: 200, dur: .07, g: .07, rev: .1 });
        else this.crackle(t, D, .12, 26, 3000);
        this.nz({ t, dur: D * .8, a: D * .2, g: .05, ft: 'highpass', f: 4000 }); break;
      }
      case 'shadow': {
        const pf = tt => { this.nz({ t: tt, dur: .22, g: .2, ft: 'bandpass', f: 1200, f2: 300, q: .8, rev: .3 }); this.osc({ t: tt, f: 140 * pm, f2: 60, dur: .15, g: .18 }); };
        pf(t); this.whoosh(t + .08, .22, .16, 600 * pm, 2200 * pm); pf(t + .3); break;
      }
      case 'drain': { this.osc({ t, f: 250 * pm, f2: 900 * pm, dur: .5, g: .1, vib: [9, 40], rev: .3 }); this.nz({ t, dur: .5, a: .2, g: .1, ft: 'bandpass', f: 400, f2: 2000, q: 1.2 }); for (let i = 0; i < Math.min(8, p.n || 8); i++) this.osc({ t: t + .1 + i * .07, f: 900 * pm, dur: .06, g: .05, rev: .3 }); break; }
      case 'quake': this.nz({ t, dur: .5, a: .01, g: .4, ft: 'bandpass', f: 1400, f2: 500, q: .5 }); this.crackle(t, .7, .22, 30, 1200); this.thump(t, 140, 60, .15, .3); break;
      case 'aoe': if (p.implode) this.nz({ t, dur: .4, a: .05, g: .18, ft: 'bandpass', f: 3000, f2: 300, q: 1, rev: .3 }); else this.thump(t, 90, 50, .15, .2); break;
      case 'dash': this.whoosh(t, .26, .25, 300, 1800); this.osc({ t, f: 80, dur: .25, g: .2 }); break;
    }
  }
  _slash(t, d, sd) {
    const pm = sd.pm, c = sd.cls, wk = this.weaponKind(d, sd);
    if (c === 'Mago' || c === 'Arqueiro' && wk === 'sword' && !(d.k && d.k.t === 'melee')) { this.swish(t, .28, pm, false); this.fm({ t, f: 1400 * pm, f2: 500 * pm, r: 3.01, idx: 2, dur: .22, g: .06, rev: .4 }); for (let i = 0; i < 3; i++) this.osc({ t: t + .03 + i * .04, f: (3500 + Math.random() * 2500) * pm, dur: .15, g: .04, rev: .5 }); return; }
    if (wk === 'axe') { this.swish(t, .5, pm, true); this.nz({ t, dur: .3, a: .12, g: .3, ft: 'lowpass', f: 350, q: .5 }); }
    else if (wk === 'dagger') { this.swish(t, .32, pm * 1.1, false); }
    else { this.swish(t, .42, pm, false); this.nz({ t, dur: .2, a: .06, g: .15, ft: 'lowpass', f: 600 }); }
  }
  _hit(t, d, sd) {
    const k = d.k, pw = sfxClamp(d.pw || 1, .2, 4), pm = sd.pm, g = (.2 + .12 * pw) * .9, st = this.style(d, k);
    this.thump(t, 150 * pm, 48, .2 + .05 * pw, .5 * g * (sd.cls === 'Guerreiro' ? 1.2 : 1));
    switch (st) {
      case 'steel': this.weaponHit(t, this.weaponKind(d, sd), sd, g, pw); break;
      case 'blood': { const wk = this.weaponKind(d, sd); this.nz({ t, dur: .14, g: .4 * g, ft: 'bandpass', f: 800 * pm, f2: 250, q: .9, rev: .05 }); this.nz({ t: t + .015, dur: .1, g: .25 * g, ft: 'highpass', f: 2500 }); this.thump(t, 200 * pm, 70, .2, .45 * g); this.clang(t, (wk === 'axe' ? 330 : 900) * pm, .12 * g, .4); for (let i = 0; i < 3; i++) this.bubble(t + .06 + i * .05, (200 + Math.random() * 200) * pm, .08 * g); break; }
      case 'arrow': this.nz({ t, dur: .05, g: .4 * g, ft: 'bandpass', f: 2000 * pm, q: .8 }); this.osc({ t, f: 300 * pm, f2: 120, dur: .09, g: .28 * g, type: 'triangle' }); this.osc({ t: t + .01, f: 1400 * pm, f2: 900, dur: .05, g: .08 * g }); break;
      case 'fire': this.thump(t, 80, 30, .5, .6 * g); this.nz({ t, dur: .55 + .1 * pw, a: .01, g: .55 * g, ft: 'lowpass', f: 3400, f2: 200, q: .7, rev: .25 }); this.nz({ t, dur: .12, g: .3 * g, ft: 'highpass', f: 3000 }); this.crackle(t + .03, .5, .22 * g, 38, 2600); break;
      case 'ice': this.nz({ t, dur: .22, g: .35 * g, ft: 'highpass', f: 5000, f2: 9000 }); this.bell(t, (1900 + sd.v * 300) * pm, .12 * g, .7); this.crackle(t, .3, .1 * g, 30, 6000); for (let i = 0; i < 3; i++) this.osc({ t: t + .03 + i * .05, f: (3000 + Math.random() * 2500) * pm, dur: .18, g: .06 * g, rev: .5 }); break;
      case 'zap': this.zap(t, .34 * g, .2, 2800 * pm, 120); this.crackle(t, .3, .2 * g, 50, 4500); this.nz({ t, dur: .12, g: .4 * g, ft: 'highpass', f: 2500 }); this.thump(t, 100, 40, .25, .35 * g); break;
      case 'holy': [0, 4, 7].forEach((s, i) => this.bell(t + i * .04, 523 * pm * Math.pow(2, s / 12), .11 * g, 1.1)); this.nz({ t, dur: .4, a: .05, g: .06 * g, ft: 'highpass', f: 6000, rev: .6 }); break;
      case 'poison': this.nz({ t, dur: .18, g: .35 * g, ft: 'bandpass', f: 500 * pm, f2: 250, q: 1.4, rev: .1 }); for (let i = 0; i < 4; i++) this.bubble(t + .05 + i * .06 + Math.random() * .03, (300 + Math.random() * 400) * pm, .1 * g); break;
      case 'shadow': this.nz({ t, dur: .45, g: .35 * g, ft: 'bandpass', f: 2200, f2: 500, q: .6, rev: .5 }); this.fm({ t, f: 700 * pm, f2: 250, r: 1.41, idx: 3, dur: .3, g: .12 * g, rev: .5 }); this.crackle(t, .3, .1 * g, 24, 2000); break;
      case 'arcane': this.fm({ t, f: 900 * pm, f2: 180, r: 1.41, idx: 4, dur: .5, g: .3 * g, rev: .4 }); this.nz({ t, dur: .45, g: .3 * g, ft: 'bandpass', f: 4000, f2: 300, q: 1.2, rev: .4 }); this.zap(t, .15 * g, .2, 1800 * pm, 300); for (let i = 0; i < 6; i++) this.osc({ t: t + .02 + i * .04, f: (1500 + Math.random() * 3500) * pm, dur: .25, g: .07 * g, rev: .6 }); break;
    }
    if (pw >= 1.6) { this.nz({ t, dur: .3, g: .3 * g, ft: 'highpass', f: 2500, f2: 7000, rev: .4 }); this.clang(t, 900 * pm, .1 * g, .6); }
    if (pw >= 2.4) this.crackle(t + .1, .5, .12 * g, 24, 900);
  }
  _bolt(t, d, sd) { const pm = sd.pm; this.zap(t, .26, .2, (2400 + (hueOf(d.h) > 200 ? 0 : 500)) * pm, 130); this.crackle(t + .02, .25, .12, 36, 4500); this.thump(t, 120, 50, .12, .15); }
  _proj(t, d, sd) {
    const pm = sd.pm, D = d.dur || .4, h = hueOf(d.h), sh = d.shape || 'orb';
    if (sh === 'none') return;
    if (sh === 'arrow' || sh === 'spear') {
      const sp = sh === 'spear' ? .7 : 1;
      this.osc({ t, type: 'triangle', f: 260 * pm * sp, f2: 190 * sp, dur: .13, g: .14, lp: 1400 }); this.osc({ t: t + .01, f: 1900 * pm * sp, f2: 1300, dur: Math.min(D, .5), g: .035, hp: 900, rev: .1 });
      this.whoosh(t + .01, Math.min(D, .4), .07, 2500 * pm, 1500, 1.2);
    } else if (sh === 'bullet') { this.nz({ t, dur: .05, g: .3, ft: 'highpass', f: 2500 }); this.thump(t, 200, 60, .12, .25); this.osc({ t: t + .02, f: 2400 * pm, f2: 1600, dur: Math.min(D, .4), g: .03, hp: 1000 }); }
    else if (sh === 'ghost') this.whoosh(t, D, .18, 700 * pm, 200, .8, .3);
    else if (d.fall) { this.osc({ t, f: 1100 * pm, f2: 220, dur: D, g: .1, rev: .15 }); this.nz({ t, dur: D, a: D * .3, g: .12, ft: 'bandpass', f: 800, f2: 200, q: .8 }); }
    else if (h < 38 || h >= 330) { this.nz({ t, dur: D, a: D * .2, g: .2, ft: 'lowpass', f: 1800, f2: 700, rev: .1 }); this.osc({ t, type: 'sawtooth', f: 160 * pm, f2: 110, dur: D, g: .06, lp: 700 }); }
    else if (h >= 165 && h <= 230) { this.nz({ t, dur: D, g: .1, ft: 'highpass', f: 5000 }); this.osc({ t, f: 2400 * pm, f2: 1800, dur: D, g: .05, vib: [14, 40], rev: .3 }); }
    else if (h >= 75 && h < 165) { this.nz({ t, dur: D, g: .1, ft: 'bandpass', f: 500, f2: 300 }); for (let i = 0; i < 3; i++) this.bubble(t + Math.random() * D * .8, (300 + Math.random() * 300) * pm, .06); }
    else { this.nz({ t, dur: D, a: D * .3, g: .16, ft: 'bandpass', f: 2500 * pm, f2: 900 * pm, q: 1.6, rev: .3 }); for (let i = 0; i < 4; i++) this.osc({ t: t + Math.random() * D, f: (2500 + Math.random() * 3000) * pm, dur: .1, g: .05, rev: .5 }); }
  }
  _pillar(t, d, sd) { const pm = sd.pm, h = hueOf(d.h), dark = h > 240 && h < 330; this.choir(t, .8, (dark ? 175 : 262) * pm, .14); for (let i = 0; i < 3; i++) this.chime(t + .05 + i * .07, 523 * pm * Math.pow(2, [0, 4, 7][i] / 12), .08, .9); this.riser(t, .3, .1, 600, 3500); }
  _glyph(t, d, sd) { const pm = sd.pm; this.osc({ t, f: 220 * pm, f2: 330 * pm, dur: .6, g: .1, rev: .4 }); this.nz({ t, dur: .5, a: .1, g: .03, ft: 'highpass', f: 6000, rev: .5 }); for (let i = 0; i < 4; i++) this.click(t + i * .1, .08); }
  _spikes(t, d, sd) { const pm = sd.pm; this.crackle(t, .5, .1, 40, 5000); this.bell(t + .1, 1800 * pm, .06, .8); this.nz({ t, dur: .25, a: .1, g: .1, ft: 'highpass', f: 2000, f2: 6000 }); }
  _plate(t, d, sd) { const pm = sd.pm; this.metal(t, 640 * pm, .2, .4); this.thump(t, 160, 70, .1, .25); }
  _glass(t, d, sd) { const pm = sd.pm; this.crackle(t, .35, .14, 40, 6000); this.bell(t, 2600 * pm, .1, .6); this.nz({ t, dur: .25, g: .2, ft: 'highpass', f: 4500 }); for (let i = 0; i < 5; i++) this.osc({ t: t + .04 + i * .04, f: (3000 + Math.random() * 3000) * pm, dur: .15, g: .05, rev: .5 }); }
  _icon(t, d, sd) {
    const pm = sd.pm, m = d.mode, ico = d.ico, h = hueOf(d.h), D = d.dur || .3;
    if (m === 'fly') {
      if (ico === 'shield') { this.whoosh(t, D, .3, 500, 1800, .7); this.osc({ t, f: 180, f2: 300 * pm, dur: D, g: .12 }); this.metal(t + .02, 300 * pm, .08, .25); }
      else if (ico === 'flame') { this.nz({ t, dur: D, a: D * .2, g: .3, ft: 'lowpass', f: 2200, f2: 600, rev: .1 }); this.osc({ t, type: 'sawtooth', f: 150 * pm, f2: 110, dur: D, g: .1, lp: 600 }); }
      else if (ico === 'bomb') { this.nz({ t, dur: D, g: .1, ft: 'highpass', f: 5000 }); this.crackle(t, D, .06, 50, 5000); this.whoosh(t, D, .14, 600, 1400); }
      else if (ico === 'axe') { for (let i = 0; i < 4; i++) this.whoosh(t + i * D / 4, D / 4, .15, 600 * pm, 1400); }
      else { this.osc({ t, f: 2400 * pm, f2: 1600, dur: D, g: .07 }); this.whoosh(t, D, .15, 3000 * pm, 1800, 1.1); }
    } else if (m === 'drop') {
      this.osc({ t, f: 1500 * pm, f2: 300, dur: .26, g: .12 }); this.nz({ t, dur: .26, g: .1, ft: 'bandpass', f: 2000, f2: 400 });
      if (ico === 'sword' || ico === 'axe') this.metal(t + .26, 500 * pm, .3, .5); this.nz({ t: t + .26, dur: .2, g: .3, ft: 'lowpass', f: 500, f2: 150 }); this.thump(t + .26, 120, 45, .25, .35);
    } else if (m === 'swing') {
      this.osc({ t, type: 'sawtooth', f: 90, f2: 140, dur: .12, g: .05, lp: 500 }); this.whoosh(t + .12, .22, .45, 400 * pm, 1500, .8); this.thump(t + .12, 140, 70, .2, .2);
    } else if (m === 'guard') {
      this.metal(t, 480 * pm, .3, .6); this.osc({ t, f: 240 * pm, dur: .8, g: .14, rev: .3 }); this.chime(t + .1, 960 * pm, .08, .8); this.thump(t, 100, 60, .2, .3);
    } else if (m === 'hover') {
      switch (ico) {
        case 'reticle': this.osc({ t, f: 1800 * pm, dur: .05, g: .12 }); this.osc({ t: t + .12, f: 2400 * pm, dur: .05, g: .12 }); break;
        case 'skull': this.metal(t, 110 * pm, .2, 1.2, .4); this.osc({ t, f: 180 * pm, f2: 150, dur: .9, g: .08, vib: [5, 6], rev: .4 }); break;
        case 'eye': this.chime(t, 1800 * pm, .1, .6); this.whoosh(t, .2, .08, 1000, 3000); break;
        case 'cross': this.bell(t, 880 * pm, .14, 1.2); break;
        case 'drop': this.bubble(t, 500 * pm, .12); break;
        case 'crown': this.bell(t, 523 * pm, .12, 1); this.bell(t + .12, 784 * pm, .1, 1.2); break;
        case 'flame': this.nz({ t, dur: .3, a: .02, g: .25, ft: 'lowpass', f: 1500, f2: 300, rev: .2 }); this.thump(t, 90, 50, .2, .25); break;
        case 'snow': for (let i = 0; i < 4; i++) this.osc({ t: t + i * .05, f: (3200 + Math.random() * 2200) * pm, dur: .3, g: .06, rev: .6 }); break;
        default: this.chime(t, 880 * pm, .1, .8);
      }
    } else if (m === 'ground') {
      if (ico === 'trap') { this.click(t, .2); this.metal(t + .05, 1200 * pm, .15, .3); }
      else { this.crackle(t, .5, .1, 30, 5000); this.bell(t, 1700 * pm, .08, .9); }
    } else if (m === 'steal') {
      this.osc({ t, f: 900 * pm, f2: 250, dur: .45, g: .1, vib: [9, 40], rev: .3 }); this.nz({ t, dur: .45, g: .1, ft: 'bandpass', f: 2000, f2: 500, q: 1 }); this.chime(t + .5, 1100 * pm, .06, .5);
    } else if (m === 'orbit') {
      for (let i = 0; i < (d.n || 3); i++) this.whoosh(t + i * .04, .2, .1, 2500 * pm, 1500); this.osc({ t, f: 800 * pm, f2: 1200, dur: .45, g: .05, vib: [12, 90] });
    }
  }
}