/*!
 * FantasyRM Online — visual das skills
 * Ícone por nome da skill (110 ícones em /skill-icons/), cartões das telas
 * "Personagem › Skills" (Combate) e "Habilidades" (Aprimorar), filtros por efeito
 * e atualização da recarga em tempo real.
 *
 * Este arquivo só cuida da aparência. Toda a regra do jogo (efeito, custo de MP,
 * recarga, usar, aprimorar, pedra de reset) continua no index.html, que monta os
 * dados e registra as ações em FRMSkillVisual.actions.
 */
(function (global) {
  'use strict';

  var ICON_DIR = '/skill-icons/';
  var ICON_EXT = '.webp';

  /* ------------------------------------------------------------------
   * 1) Ícone por nome — as 110 skills do jogo (classe, subclasse e evolução 40).
   *    Chave sem acentos e em minúsculas. Valor = número do ícone (1 a 110).
   * ------------------------------------------------------------------ */
  var ICON_BY_NAME = {
    // Guerreiro
    'golpe pesado': 1, 'corte duplo': 5, 'provocar': 10, 'investida': 12, 'postura de ferro': 8,
    // Knight
    'golpe de escudo': 11, 'guarda real': 13, 'provocacao em massa': 9, 'muralha de aco': 19, 'corte do guardiao': 4,
    // Paladino
    'escudo imperial': 102, 'fortaleza real': 107, 'desafio do rei': 108, 'barreira sagrada': 84, 'julgamento do guardiao': 20,
    // Berserker
    'furia carmesim': 15, 'machado brutal': 16, 'sede de sangue': 36, 'ruptura': 14, 'execucao': 3,
    // Cavaleiro Negro
    'frenesi de sangue': 2, 'ruptura carmesim': 68, 'furia incontrolavel': 69, 'carnificina': 65, 'golpe do carrasco': 100,
    // Arqueiro
    'tiro preciso': 25, 'rajada': 24, 'flecha venenosa': 27, 'disparo rapido': 21, 'armadilha': 29,
    // Ranger
    'flecha perfurante': 23, 'chuva de flechas': 28, 'veneno mortal': 105, 'armadilha congelante': 54, 'olho de aguia': 26,
    // Ranger (evolução 40)
    'flecha selvagem': 22, 'armadilha bestial': 44, 'veneno profundo': 35, 'rajada do cacador': 110, 'predador supremo': 30,
    // Sniper
    'tiro letal': 104, 'mira perfeita': 22, 'rajada critica': 79, 'quebra-armadura': 7, 'disparo explosivo': 70,
    // Sentinela
    'tiro perfurante': 23, 'marca fatal': 46, 'disparo de longo alcance': 26, 'quebra de armadura': 102, 'bala do destino': 107,
    // Mago
    'bola de fogo': 61, 'raio arcano': 75, 'gelo': 53, 'explosao': 70, 'escudo magico': 60,
    // Wizard
    'meteoro': 64, 'tempestade arcana': 73, 'nevasca': 57, 'relampago supremo': 71, 'amplificacao magica': 109,
    // Arquimago
    'meteoro arcano': 62, 'zero absoluto': 52, 'tempestade de raios': 77, 'colapso magico': 96, 'cataclismo elemental': 68,
    // Elementalista
    'furia elemental': 66, 'prisao de gelo': 59, 'tempestade flamejante': 63, 'ruptura terrestre': 14, 'convergencia elemental': 80,
    // Cleric
    'luz sagrada': 87, 'cura maior': 81, 'cura em grupo': 82, 'bencao do grupo': 86, 'maldicao sagrada': 95,
    // Inquisidor
    'chama purificadora': 20, 'sentenca divina': 88, 'marca do inquisidor': 98, 'lanca sagrada': 58, 'julgamento celestial': 107,
    // Sumo Sacerdote
    'cura divina': 85, 'santuario': 83, 'bencao suprema': 90, 'purificacao': 89, 'luz celestial': 84,
    // Assassino
    'corte sombrio': 31, 'veneno': 35, 'ataque duplo': 38, 'evasao': 103, 'emboscada': 32,
    // Rogue
    'golpe furtivo': 40, 'hemorragia': 44, 'passo sombrio': 49, 'danca de laminas': 17, 'execucao sombria': 100,
    // Lâmina Sombria
    'lamina das sombras': 101, 'hemorragia profunda': 36, 'passo fantasma': 47, 'mil cortes': 43, 'execucao noturna': 42,
    // Thief
    'lamina venenosa': 33, 'roubar defesa': 93, 'bomba de fumaca': 41, 'ataque oportunista': 34, 'maos rapidas': 48,
    // Mestre das Sombras
    'veneno fantasma': 91, 'roubo de armadura': 102, 'nevoa toxica': 92, 'golpe oportunista': 50, 'assalto fantasma': 45
  };

  /* 2) Skills novas que ainda não estão na lista acima: palavra-chave no nome. */
  var ICON_BY_WORD = [
    [/meteor/, 64], [/explos/, 70], [/fogo|chama|flamejant|incend|queim/, 63],
    [/nevasca/, 57], [/gelo|congel|glacial|zero/, 53],
    [/tempestade/, 73], [/relampago|raio|trovao|choque/, 71], [/arcan|magic/, 75],
    [/ressurrei/, 88], [/cura em grupo|santuario/, 82], [/cura|purific/, 81], [/bencao/, 86], [/celestial|divin/, 84], [/sagrad|luz/, 87],
    [/maldic/, 95], [/veneno|venenos|toxic/, 35], [/sangue|hemorrag|sangr/, 36], [/fumaca|nevoa/, 41], [/fantasma/, 47],
    [/sombr|trevas|noturn/, 37], [/passo|investida|salto/, 49], [/furtiv/, 40], [/execu|carrasco/, 100],
    [/chuva de flechas/, 28], [/aguia|olho/, 26], [/armadilha/, 29], [/mira|precis/, 25], [/rajada/, 24],
    [/disparo/, 21], [/tiro/, 22], [/flecha/, 23],
    [/furia|frenesi/, 15], [/provoca|desafio/, 10], [/fortaleza|muralha|guarda/, 13], [/escudo|barreira/, 11],
    [/armadura|defesa/, 7], [/lamina|corte/, 4], [/golpe|ataque/, 1]
  ];

  /* 3) Último recurso: ícone pelo tipo de efeito que o jogo calculou. */
  var ICON_BY_TYPE = {
    burn: 63, freeze: 53, poison: 35, stun: 44, bleed: 36, armorBreak: 7, shock: 71,
    heal: 81, groupHeal: 82, groupBuff: 86, holy: 87, buff: 11
  };

  /* Nome curto de cada tipo de efeito, usado nos filtros. */
  var TYPE_LABEL = {
    strike: 'Dano', burn: 'Queimadura', freeze: 'Congelado', poison: 'Veneno', stun: 'Stun', bleed: 'Sangramento',
    armorBreak: 'Defesa ↓', shock: 'Choque', heal: 'Cura', groupHeal: 'Cura em grupo',
    groupBuff: 'Buff de grupo', holy: 'Luz sagrada', buff: 'Buff'
  };

  /* ------------------------------------------------------------------ utilidades */
  function norm(t) {
    return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad3(n) { return ('00' + n).slice(-3); }
  function secs(ms) { return (Math.round(ms / 100) / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 's'; }
  function secsNum(s) { return (Math.round(Number(s) * 10) / 10).toLocaleString('pt-BR') + 's'; }
  function overlayText(ms) { var s = ms / 1000; return s >= 10 ? String(Math.ceil(s)) : s.toFixed(1).replace('.', ','); }

  /** '#ff6a2f' -> '255,106,47' (formato usado pela variável CSS --c). */
  function rgb(hex) {
    var h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16);
    if (h.length !== 6 || isNaN(n)) return '232,183,90';
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }

  function iconNumber(name, type) {
    var n = norm(name);
    if (ICON_BY_NAME[n]) return ICON_BY_NAME[n];
    for (var i = 0; i < ICON_BY_WORD.length; i++) if (ICON_BY_WORD[i][0].test(n)) return ICON_BY_WORD[i][1];
    return ICON_BY_TYPE[type] || 107;
  }
  function iconUrl(name, type) { return ICON_DIR + 'icone-' + pad3(iconNumber(name, type)) + ICON_EXT; }

  /* ------------------------------------------------------------------ CSS */
  var CSS = [
    '.frm-view{display:flex;flex-direction:column;gap:12px;margin-top:4px;font-family:"Nunito Sans",system-ui,sans-serif;color:#dbe6ff}',
    '.frm-view *{box-sizing:border-box}',
    '.frm-box{border-radius:18px;border:1px solid #1f3a66;background:linear-gradient(180deg,rgba(16,32,70,.85),rgba(7,14,34,.92));box-shadow:0 10px 26px rgba(0,0,0,.35)}',
    /* seletor Combate / Aprimorar */
    '.frm-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:4px;border-radius:12px;background:rgba(3,8,22,.6);border:1px solid #1d3560}',
    '.frm-seg button{height:40px;border:0;border-radius:9px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;font:800 13px "Nunito Sans",sans-serif;background:transparent;color:#8fa6d1}',
    '.frm-seg button[aria-selected="true"]{background:rgba(232,183,90,.18);color:#fde68a;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),inset 0 0 0 1px rgba(232,183,90,.6);cursor:default}',
    '.frm-seg svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.frm-badge{min-width:20px;height:20px;padding:0 6px;border-radius:99px;display:inline-flex;align-items:center;justify-content:center;font:900 11px "Nunito Sans",sans-serif;background:#1f3a66;color:#8fa6d1}',
    '.frm-badge.on{background:#e8b75a;color:#1a1205}',
    /* cartões de informação */
    '.frm-info{display:flex;align-items:center;gap:12px;padding:12px 14px}',
    '.frm-info-ic{width:38px;height:38px;flex:none;border-radius:12px;display:flex;align-items:center;justify-content:center}',
    '.frm-info-ic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.frm-info-txt{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}',
    '.frm-info-tit{font:900 15px "Cinzel",Georgia,serif;color:#fff4d6}',
    '.frm-info-sub{font-size:12.5px;line-height:1.35;color:#9fb2d8}',
    '.frm-auto.on{border-color:rgba(232,183,90,.55);background:linear-gradient(135deg,rgba(232,183,90,.16),rgba(8,16,40,.92) 65%)}',
    '.frm-auto .frm-info-ic{background:rgba(51,74,115,.3);color:#7d8fb3;border:1px solid #334a73}',
    '.frm-auto.on .frm-info-ic{background:rgba(232,183,90,.2);color:#f3cf7f;border-color:rgba(232,183,90,.55)}',
    '.frm-switch{position:relative;flex:none;width:58px;height:32px;border-radius:99px;cursor:pointer;padding:0;border:1px solid #334a73;background:#0b1630;transition:background .2s}',
    '.frm-switch span{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#5b7299;transition:left .2s}',
    '.frm-auto.on .frm-switch{border-color:#ffe3a0;background:linear-gradient(180deg,#f6d48a,#c48d34);box-shadow:0 0 14px rgba(232,183,90,.45)}',
    '.frm-auto.on .frm-switch span{left:29px;background:#fffbe6;box-shadow:0 2px 6px rgba(0,0,0,.4)}',
    '.frm-counters{align-items:flex-start;border-color:rgba(74,222,128,.4);background:linear-gradient(135deg,rgba(20,83,45,.35),rgba(8,16,40,.92) 70%)}',
    '.frm-counters .frm-info-ic{background:rgba(74,222,128,.18);color:#86efac;border:1px solid rgba(74,222,128,.5)}',
    '.frm-counters p{margin:0;font-size:13.5px;line-height:1.45;color:#c6d4f0}',
    /* filtros */
    '.frm-filtros{display:flex;flex-wrap:wrap;gap:6px}',
    '.frm-filtro{--c:232,183,90;min-height:34px;padding:0 11px;border-radius:99px;cursor:pointer;font:800 12px "Nunito Sans",sans-serif;border:1px solid #24406e;background:rgba(4,10,28,.6);color:#9fb2d8}',
    '.frm-filtro[aria-pressed="true"]{border-color:rgb(var(--c));background:rgba(var(--c),.22);color:#fff}',
    /* cartão de skill */
    '.frm-lista{display:flex;flex-direction:column;gap:10px}',
    '.frm-sk{--c:232,183,90;display:flex;gap:12px;padding:12px;border-radius:18px;border:1px solid rgba(var(--c),.45);background:linear-gradient(110deg,rgba(var(--c),.1),rgba(7,14,34,.92) 45%);box-shadow:0 10px 26px rgba(0,0,0,.35);animation:frm-pop .35s both}',
    '.frm-still .frm-sk{animation:none}',
    '.frm-sk.frm-recarga{border-color:rgba(var(--c),.22)}',
    '.frm-sk.frm-max{border-color:rgba(var(--c),.6);background:linear-gradient(110deg,rgba(var(--c),.16),rgba(7,14,34,.92) 45%)}',
    '.frm-ic{position:relative;width:60px;height:60px;flex:none;border-radius:16px;overflow:hidden;border:1.5px solid rgba(var(--c),.85);box-shadow:0 0 14px rgba(var(--c),.45);background:radial-gradient(circle at 50% 35%,rgba(var(--c),.35),rgba(8,14,32,.95) 75%)}',
    '.frm-recarga .frm-ic{border-color:rgba(var(--c),.35);box-shadow:none}',
    '.frm-ic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:filter .3s}',
    '.frm-recarga .frm-ic img,.frm-semmp .frm-ic img{filter:grayscale(.45) brightness(.75)}',
    '.frm-cd{position:absolute;inset:0;display:none;align-items:center;justify-content:center;font:900 14px "Nunito Sans",sans-serif;color:#fff;text-shadow:0 1px 3px #000}',
    '.frm-recarga .frm-cd{display:flex}',
    '.frm-ic.frm-cast{animation:frm-cast .45s ease-out}',
    '.frm-corpo{display:flex;flex-direction:column;gap:6px;flex:1;min-width:0}',
    '.frm-topo{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.frm-nome{font:900 16px/1.2 "Cinzel",Georgia,serif;color:#fff4d6}',
    '.frm-nv{padding:1px 7px;border-radius:99px;border:1px solid rgba(232,183,90,.55);font:900 11px "Nunito Sans",sans-serif;color:#f3cf7f}',
    '.frm-tag{margin-left:auto;padding:2px 8px;border-radius:99px;font:900 10px "Nunito Sans",sans-serif;letter-spacing:.06em;color:rgb(var(--c));border:1px solid rgba(var(--c),.6);background:rgba(var(--c),.12)}',
    '.frm-desc{font-size:13px;line-height:1.35;color:#9fb2d8}',
    '.frm-stats{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border-radius:12px;background:rgba(3,8,22,.55);border:1px solid rgba(var(--c),.25)}',
    '.frm-stat{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;font-size:12.5px;line-height:1.3}',
    '.frm-stat-k{color:#8fa6d1;font-weight:700;min-width:104px}',
    '.frm-stat-v{color:rgb(var(--c));font-weight:900}',
    '.frm-next{color:#86efac;font-weight:900;white-space:nowrap}',
    '.frm-stat-x{color:#7d8fb3;font-size:12px}',
    '.frm-counter{align-self:flex-start;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:8px;background:rgba(34,197,94,.15);border:1px solid rgba(74,222,128,.5);font:900 11px "Nunito Sans",sans-serif;letter-spacing:.04em;color:#86efac}',
    '.frm-counter svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linejoin:round}',
    '.frm-linha{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.frm-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:99px;font:800 12px "Nunito Sans",sans-serif;background:rgba(3,8,22,.7);border:1px solid #23406e;color:#c6d4f0}',
    '.frm-chip.frm-mp{color:#93c5fd}',
    '.frm-chip svg,.frm-btn svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.frm-btn{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:84px;height:40px;padding:0 14px;border-radius:12px;font:900 13px "Cinzel",Georgia,serif;letter-spacing:.08em;cursor:pointer;border:1px solid #ffe3a0;background:linear-gradient(180deg,#f6d48a,#c48d34);color:#1a1205;transition:transform .15s,filter .15s}',
    '.frm-btn:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.12)}',
    '.frm-sk:not(.frm-recarga):not(.frm-semmp) .frm-usar{animation:frm-ready 2s ease-in-out infinite}',
    '.frm-btn:disabled{cursor:not-allowed;border-color:#2c4a7c;background:rgba(3,8,22,.8);color:#8fa6d1;font-family:"Nunito Sans",sans-serif;animation:none}',
    /* modo Aprimorar */
    '.frm-pontos{display:flex;align-items:center;gap:14px;padding:14px 16px;border-color:rgba(232,183,90,.55);background:radial-gradient(ellipse at 0% 50%,rgba(232,183,90,.25),rgba(8,16,40,.95) 70%)}',
    '.frm-medalha{width:64px;height:64px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 40% 35%,#fff1c4,#e8b75a 55%,#8a5a12);box-shadow:0 0 22px rgba(232,183,90,.6);font:900 26px "Nunito Sans",sans-serif;color:#2a1804;animation:frm-pulse 2.6s ease-in-out infinite}',
    '.frm-pedra{display:flex;align-items:center;gap:14px;padding:12px 14px;border-color:rgba(96,165,250,.45);background:linear-gradient(110deg,rgba(37,99,235,.2),rgba(8,16,40,.92) 55%)}',
    '.frm-pedra-art{width:72px;height:72px;flex:none;display:flex;align-items:center;justify-content:center}',
    '.frm-pedra-art img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 10px rgba(96,165,250,.6))}',
    '.frm-estoque{font:800 12px "Nunito Sans",sans-serif;color:#7d8fb3}',
    '.frm-estoque.on{color:#93c5fd}',
    '.frm-btn-azul{flex:none;margin-left:0;min-width:76px;height:42px;border-color:#93c5fd;background:linear-gradient(180deg,#3b82f6,#1d4ed8);color:#fff;box-shadow:0 6px 16px rgba(59,130,246,.35)}',
    '.frm-nota{margin:0;font-size:13px;color:#8fa6d1;text-align:center}',
    '.frm-nivel{font:900 12px "Nunito Sans",sans-serif;color:#f3cf7f;white-space:nowrap}',
    '.frm-barra{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px;flex:1}',
    '.frm-barra i{height:8px;border-radius:3px;background:#13254a}',
    '.frm-barra i.on{background:linear-gradient(180deg,rgba(var(--c),1),rgba(var(--c),.6));box-shadow:0 0 6px rgba(var(--c),.6)}',
    '.frm-aprimorar{align-self:flex-end;height:38px;font-size:12px;box-shadow:0 6px 16px rgba(232,183,90,.3)}',
    '.frm-maxselo{align-self:flex-end;display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px;border-radius:12px;border:1px solid rgba(250,204,21,.6);background:linear-gradient(180deg,rgba(250,204,21,.2),rgba(120,53,15,.25));font:900 12px "Cinzel",Georgia,serif;letter-spacing:.08em;color:#fde68a}',
    '.frm-maxselo svg{width:15px;height:15px;fill:#facc15;stroke:#fff3c4;stroke-width:1}',
    '.frm-vazio{padding:18px;text-align:center;color:#8fa6d1;font-size:13px}',
    /* barra de skills da luta */
    '.frm-dock{margin:10px 0 12px;padding:10px 10px 12px;border-radius:18px;border:1px solid rgba(232,183,90,.35);background:linear-gradient(180deg,rgba(14,28,62,.96),rgba(6,12,30,.97));box-shadow:0 12px 30px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.05);font-family:"Nunito Sans",system-ui,sans-serif;color:#dbe6ff;user-select:none;-webkit-user-select:none}',
    '.frm-dock *{box-sizing:border-box}',
    '.frm-dock-top{display:flex;align-items:center;gap:8px;margin-bottom:9px}',
    '.frm-dock-tit{font:900 13px "Cinzel",Georgia,serif;letter-spacing:.12em;color:#f3cf7f;margin-right:auto}',
    '.frm-pill{height:32px;padding:0 12px;border-radius:99px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;font:900 12px "Nunito Sans",sans-serif;letter-spacing:.06em;border:1px solid #334a73;background:#0b1630;color:#8fa6d1}',
    '.frm-pill svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.frm-pill.on{border-color:#ffe3a0;background:linear-gradient(180deg,#f6d48a,#c48d34);color:#1a1205;box-shadow:0 0 12px rgba(232,183,90,.4)}',
    '.frm-pill .dot{width:8px;height:8px;border-radius:50%;background:#5b7299}',
    '.frm-pill.on .dot{background:#1a7f37;box-shadow:0 0 6px #22c55e}',
    '.frm-dock-row{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}',
    '.frm-slot{--c:232,183,90;position:relative;width:100%;max-width:72px;justify-self:center;aspect-ratio:1;padding:0;border-radius:16px;overflow:visible;cursor:pointer;border:2px solid rgba(var(--c),.9);background:radial-gradient(circle at 50% 35%,rgba(var(--c),.35),rgba(8,14,32,.95) 75%);box-shadow:0 0 14px rgba(var(--c),.45),0 6px 14px rgba(0,0,0,.5);transition:transform .12s,box-shadow .2s;touch-action:manipulation}',
    '.frm-slot:active{transform:scale(.93)}',
    '.frm-slot,[data-frm-tip]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:none}',
    '.frm-slot .frm-slot-img{position:absolute;inset:0;border-radius:14px;overflow:hidden}',
    '.frm-slot img{width:100%;height:100%;object-fit:cover;display:block;transition:filter .25s;pointer-events:none}',
    '.frm-slot-cd{position:absolute;inset:0;border-radius:14px;display:none;align-items:center;justify-content:center;font:900 15px "Nunito Sans",sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000}',
    '.frm-slot-mp{position:absolute;left:50%;bottom:-8px;transform:translateX(-50%);min-width:30px;height:17px;padding:0 5px;border-radius:99px;display:flex;align-items:center;justify-content:center;font:900 10px "Nunito Sans",sans-serif;color:#cfe3ff;background:#0b1a3a;border:1px solid #3b82f6;white-space:nowrap}',
    '.frm-slot-tag{position:absolute;left:50%;top:-9px;transform:translateX(-50%);display:none;height:16px;padding:0 6px;border-radius:99px;align-items:center;font:900 9px "Nunito Sans",sans-serif;letter-spacing:.05em;color:#052e12;background:#4ade80;box-shadow:0 0 10px #22c55e;white-space:nowrap}',
    '.frm-slot.cd{border-color:rgba(var(--c),.3);box-shadow:none;cursor:default}',
    '.frm-slot.cd img{filter:grayscale(.6) brightness(.6)}',
    '.frm-slot.cd .frm-slot-cd{display:flex}',
    '.frm-slot.nomp{border-color:#2c4a7c;box-shadow:none;cursor:default}',
    '.frm-slot.nomp img{filter:grayscale(.3) brightness(.55) sepia(.3) hue-rotate(180deg)}',
    '.frm-slot.nomp .frm-slot-mp{color:#fecaca;background:#450a0a;border-color:#ef4444}',
    '.frm-slot.ready{animation:frm-slotready 2.2s ease-in-out infinite}',
    '.frm-slot.counter{border-color:#4ade80;animation:frm-counter .7s ease-in-out infinite}',
    '.frm-slot.counter .frm-slot-tag{display:flex}',
    '.frm-slot.cast{animation:frm-cast .45s ease-out}',
    '.frm-slot.vazio{border:2px dashed #2c4a7c;background:rgba(3,8,22,.6);box-shadow:none;color:#5b7299;font:900 22px "Nunito Sans",sans-serif;animation:none}',
    '.frm-dock-hint{margin-top:14px;text-align:center;font-size:11.5px;color:#6f86b3}',
    '.frm-tip{position:fixed;z-index:10050;width:min(280px,calc(100vw - 24px));padding:10px 12px;border-radius:14px;border:1px solid rgba(var(--c),.6);background:linear-gradient(180deg,#0f1f45,#070f26);box-shadow:0 16px 40px rgba(0,0,0,.6);color:#dbe6ff;font-family:"Nunito Sans",sans-serif;pointer-events:none;animation:frm-pop .18s both}',
    '.frm-tip b{font:900 15px "Cinzel",Georgia,serif;color:#fff4d6}',
    '.frm-tip .frm-stats{margin-top:6px}',
    /* montar build */
    '.frm-build{display:flex;flex-direction:column;gap:10px;font-family:"Nunito Sans",system-ui,sans-serif;color:#dbe6ff}',
    '.frm-build *{box-sizing:border-box}',
    '.frm-build-top{display:flex;align-items:center;gap:8px}',
    '.frm-build-top .frm-info-tit{margin-right:auto;font-size:16px}',
    '.frm-x{width:36px;height:36px;border-radius:10px;border:1px solid #2c4a7c;background:rgba(3,8,22,.7);color:#cfe3ff;cursor:pointer;font:900 16px sans-serif}',
    '.frm-build-hint{font-size:12.5px;color:#9fb2d8}',
    '.frm-build-hint b{color:#fde68a}',
    '.frm-build .frm-slot{animation:none}',
    '.frm-build .frm-slot.sel{border-color:#fde68a;box-shadow:0 0 0 3px rgba(250,204,21,.35),0 0 18px rgba(250,204,21,.5)}',
    '.frm-build .frm-slot-mp{font-size:9px}',
    '.frm-picks{display:flex;flex-direction:column;gap:8px}',
    '.frm-pick{--c:232,183,90;display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border-radius:14px;text-align:left;cursor:pointer;border:1px solid rgba(var(--c),.35);background:linear-gradient(110deg,rgba(var(--c),.08),rgba(7,14,34,.92) 45%);color:inherit;font:inherit}',
    '.frm-pick.on{border-color:rgba(250,204,21,.65);background:linear-gradient(110deg,rgba(250,204,21,.14),rgba(7,14,34,.92) 50%)}',
    '.frm-pick.pend{border-color:#fde68a;box-shadow:0 0 0 2px rgba(250,204,21,.35)}',
    '.frm-pick img{width:46px;height:46px;flex:none;border-radius:12px;border:1.5px solid rgba(var(--c),.8)}',
    '.frm-pick-txt{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}',
    '.frm-pick-nome{font:900 14px "Cinzel",Georgia,serif;color:#fff4d6}',
    '.frm-pick-sub{font-size:11.5px;color:#8fa6d1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.frm-pick-st{flex:none;height:26px;padding:0 9px;border-radius:99px;display:inline-flex;align-items:center;font:900 11px "Nunito Sans",sans-serif;border:1px solid #2c4a7c;color:#8fa6d1}',
    '.frm-pick.on .frm-pick-st{border-color:rgba(250,204,21,.6);color:#fde68a;background:rgba(250,204,21,.12)}',
    '@keyframes frm-slotready{0%,100%{box-shadow:0 0 10px rgba(var(--c),.35),0 6px 14px rgba(0,0,0,.5)}50%{box-shadow:0 0 20px rgba(var(--c),.7),0 6px 14px rgba(0,0,0,.5)}}',
    '@keyframes frm-counter{0%,100%{box-shadow:0 0 0 2px rgba(74,222,128,.5),0 0 14px rgba(74,222,128,.6)}50%{box-shadow:0 0 0 5px rgba(74,222,128,.25),0 0 26px rgba(74,222,128,.9)}}',
    '@keyframes frm-pop{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}',
    '@keyframes frm-cast{0%{transform:scale(1)}40%{transform:scale(1.18)}100%{transform:scale(1)}}',
    '@keyframes frm-ready{0%,100%{box-shadow:0 6px 16px rgba(232,183,90,.3)}50%{box-shadow:0 0 0 4px rgba(232,183,90,.18),0 6px 22px rgba(232,183,90,.5)}}',
    '@keyframes frm-pulse{0%,100%{box-shadow:0 0 14px rgba(232,183,90,.45)}50%{box-shadow:0 0 26px rgba(232,183,90,.75)}}',
    '@media (prefers-reduced-motion:reduce){.frm-sk,.frm-usar,.frm-medalha,.frm-ic.frm-cast,.frm-slot{animation:none!important}}'
  ].join('\n');

  function injectCSS() {
    if (typeof document === 'undefined' || document.getElementById('frm-skill-visual-css')) return;
    var st = document.createElement('style');
    st.id = 'frm-skill-visual-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ------------------------------------------------------------------ ícones SVG */
  var SVG = {
    gota: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z"/></svg>',
    relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
    escudoOk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    espadas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4"/></svg>',
    auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    coroa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 5 7l4.5 4L12 4l2.5 7L19 7l2 11z"/></svg>'
  };

  /* ------------------------------------------------------------------ estado da tela */
  var state = { filter: 'all', flash: null };

  /* Na primeira abertura os cartões entram com animação; ao redesenhar a mesma tela, não. */
  function stillClass(view) {
    return document.querySelector('.frm-view[data-view="' + view + '"]') ? ' frm-still' : '';
  }

  function segmented(mode, points) {
    var pts = Math.max(0, Math.floor(Number(points) || 0));
    return '<div class="frm-seg" role="tablist" aria-label="Modo das skills">' +
      '<button type="button" role="tab" aria-selected="' + (mode === 'combat') + '" data-frm-act="combat">' + SVG.espadas + 'Combate</button>' +
      '<button type="button" role="tab" aria-selected="' + (mode === 'upgrade') + '" data-frm-act="upgrade">' + SVG.seta + 'Aprimorar' +
      '<span class="frm-badge' + (pts > 0 ? ' on' : '') + '" aria-label="' + pts + ' pontos de skill">' + pts + '</span></button>' +
      '</div>';
  }

  /* Números reais da skill. next = mesmos números no próximo nível (tela Aprimorar). */
  function statsBlock(rows, next) {
    if (!rows || !rows.length) return '';
    return '<div class="frm-stats">' + rows.map(function (r, j) {
      var n = next && next[j], up = '';
      if (n && n.v !== r.v) up = '<span class="frm-next">→ ' + esc(n.v) + '</span>';
      else if (n && n.x !== r.x) up = '<span class="frm-next">→ ' + esc(n.x) + '</span>';
      return '<div class="frm-stat"><span class="frm-stat-k">' + esc(r.k) + '</span><span class="frm-stat-v">' + esc(r.v) + '</span>' + up +
        '<span class="frm-stat-x">' + esc(r.x) + '</span></div>';
    }).join('') + '</div>';
  }

  /* ------------------------------------------------------------------ Combate */
  /**
   * skill = { name, i, lv, type, label, color, desc, counter, mp, cd (segundos), rem (ms), playerMp }
   */
  function combatCard(k) {
    var total = Number(k.cd) * 1000, rem = Math.max(0, Number(k.rem) || 0), cooling = rem > 50;
    var noMp = !cooling && Number(k.playerMp) < Number(k.mp);
    var pct = total > 0 ? Math.min(1, rem / total) * 100 : 0;
    var cls = 'frm-sk' + (cooling ? ' frm-recarga' : '') + (noMp ? ' frm-semmp' : '');
    var btn = cooling ? secs(rem) : noMp ? 'SEM MP' : 'USAR';
    return '<article class="' + cls + '" style="--c:' + rgb(k.color) + '" data-skill="' + esc(k.name) + '" data-i="' + k.i + '" data-type="' + esc(k.type) + '">' +
      '<div class="frm-ic"><img src="' + iconUrl(k.name, k.type) + '" alt="" loading="lazy" decoding="async">' +
      '<span class="frm-cd" aria-hidden="true" style="background:conic-gradient(rgba(2,6,18,.62) ' + pct + '%,rgba(2,6,18,.05) 0)">' + (cooling ? overlayText(rem) : '') + '</span></div>' +
      '<div class="frm-corpo">' +
      '<div class="frm-topo"><span class="frm-nome">' + esc(k.name) + '</span><span class="frm-nv">Nv.' + esc(k.lv) + '</span><span class="frm-tag">' + esc(k.label) + '</span></div>' +
      '<span class="frm-desc">' + esc(k.desc) + '</span>' +
      statsBlock(k.stats) +
      (k.counter ? '<span class="frm-counter">' + SVG.escudo + 'COUNTER · Interrompe ataque carregado</span>' : '') +
      '<div class="frm-linha">' +
      '<span class="frm-chip frm-mp">' + SVG.gota + esc(k.mp) + ' MP</span>' +
      '<span class="frm-chip">' + SVG.relogio + secsNum(k.cd) + '</span>' +
      '<button type="button" class="frm-btn frm-usar" data-frm-act="use"' + (cooling || noMp ? ' disabled' : '') +
      ' aria-label="' + (cooling ? 'Recarregando ' : 'Usar ') + esc(k.name) + '">' + btn + '</button>' +
      '</div></div></article>';
  }

  function filters(skills) {
    var seen = {}, order = [];
    skills.forEach(function (k) {
      if (!seen[k.type]) { seen[k.type] = { n: 0, color: k.color, label: TYPE_LABEL[k.type] || k.label }; order.push(k.type); }
      seen[k.type].n++;
    });
    if (order.length < 2) { state.filter = 'all'; return ''; }
    if (state.filter !== 'all' && !seen[state.filter]) state.filter = 'all';
    var chip = function (key, label, color, n) {
      return '<button type="button" class="frm-filtro" style="--c:' + rgb(color) + '" aria-pressed="' + (state.filter === key) + '" data-frm-act="filter" data-filter="' + esc(key) + '">' + esc(label) + ' ' + n + '</button>';
    };
    return '<div class="frm-filtros" role="group" aria-label="Filtrar por efeito">' + chip('all', 'Todas', '#e8b75a', skills.length) +
      order.map(function (t) { return chip(t, seen[t].label, seen[t].color, seen[t].n); }).join('') + '</div>';
  }

  /**
   * o = { skills: [...], auto: bool, points: número de pontos de skill }
   */
  function combatView(o) {
    injectCSS();
    var skills = o.skills || [], auto = o.auto !== false;
    var list = skills.filter(function (k) { return state.filter === 'all' || k.type === state.filter; });
    return '<div class="frm-view' + stillClass('combat') + '" data-view="combat">' +
      segmented('combat', o.points) +
      '<section class="frm-box frm-info frm-auto' + (auto ? ' on' : '') + '" aria-label="Ataque automático">' +
      '<span class="frm-info-ic">' + SVG.auto + '</span>' +
      '<div class="frm-info-txt"><span class="frm-info-tit">Ataque automático</span><span class="frm-info-sub">' +
      (auto ? 'Ativado. As skills prontas são usadas sozinhas durante o combate.' : 'Desligado. As skills só são usadas quando você tocar em Usar.') +
      '</span></div>' +
      '<button type="button" class="frm-switch" role="switch" aria-checked="' + auto + '" aria-label="Ataque automático das skills" data-frm-act="auto"><span></span></button>' +
      '</section>' +
      '<section class="frm-box frm-info frm-counters" aria-label="Counters">' +
      '<span class="frm-info-ic">' + SVG.escudoOk + '</span>' +
      '<p><b style="color:#fff4d6">Skills e Counters.</b> Skills de <b style="color:#fde047">Stun</b> e <b style="color:#67e8f9">Congelamento</b> interrompem ataques carregados dos inimigos.</p>' +
      '</section>' +
      filters(skills) +
      '<section class="frm-lista" aria-label="Lista de skills">' +
      (list.length ? list.map(combatCard).join('') : '<div class="frm-box frm-vazio">Nenhuma skill aprendida ainda.</div>') +
      '</section></div>';
  }

  /* ------------------------------------------------------------------ Aprimorar */
  /**
   * skill = { name, lv, type, label, color, upDesc }
   * o = { skills, points, stones, stoneArt (HTML da imagem), max }
   */
  function upgradeCard(k, points, max) {
    var lv = Math.min(max, Math.max(1, Number(k.lv) || 1)), isMax = lv >= max, bars = '';
    for (var j = 0; j < max; j++) bars += '<i' + (j < lv ? ' class="on"' : '') + '></i>';
    var flash = state.flash === k.name;
    return '<article class="frm-sk' + (isMax ? ' frm-max' : '') + '" style="--c:' + rgb(k.color) + '" data-skill="' + esc(k.name) + '">' +
      '<div class="frm-ic' + (flash ? ' frm-cast' : '') + '"><img src="' + iconUrl(k.name, k.type) + '" alt="" loading="lazy" decoding="async"></div>' +
      '<div class="frm-corpo">' +
      '<div class="frm-topo"><span class="frm-nome">' + esc(k.name) + '</span><span class="frm-tag">' + esc(k.label) + '</span></div>' +
      '<span class="frm-desc">' + esc(k.upDesc || k.desc) + '</span>' +
      statsBlock(k.stats, isMax ? null : k.nextStats) +
      '<div class="frm-linha" style="gap:8px"><span class="frm-nivel">Nv.' + lv + '/' + max + '</span><div class="frm-barra" aria-hidden="true">' + bars + '</div></div>' +
      (isMax
        ? '<span class="frm-maxselo">' + SVG.coroa + 'NÍVEL MÁXIMO</span>'
        : '<button type="button" class="frm-btn frm-aprimorar" data-frm-act="up"' + (points < 1 ? ' disabled' : '') +
          ' aria-label="Aprimorar ' + esc(k.name) + ' para o nível ' + (lv + 1) + '">' + SVG.seta + 'APRIMORAR</button>') +
      '</div></article>';
  }

  function upgradeView(o) {
    injectCSS();
    var pts = Math.max(0, Math.floor(Number(o.points) || 0));
    var stones = Math.max(0, Math.floor(Number(o.stones) || 0));
    var max = Number(o.max) || 10;
    var html = '<div class="frm-view' + stillClass('upgrade') + '" data-view="upgrade">' +
      segmented('upgrade', pts) +
      '<section class="frm-box frm-pontos" aria-label="Pontos de skill">' +
      '<div class="frm-medalha">' + pts + '</div>' +
      '<div class="frm-info-txt"><span class="frm-info-tit" style="font-size:16px">Pontos de skill</span>' +
      '<span class="frm-info-sub" style="font-size:13px;color:#b9c9ea">Cada aprimoramento usa 1 ponto e sobe a habilidade 1 nível, até o Nv.' + max + '.</span></div>' +
      '</section>' +
      '<section class="frm-box frm-pedra" aria-label="Pedra de Reset de Skills">' +
      '<div class="frm-pedra-art">' + (o.stoneArt || '') + '</div>' +
      '<div class="frm-info-txt"><span class="frm-info-tit">Pedra de Reset de Skills</span>' +
      '<span class="frm-info-sub">Volta todas as habilidades ao Nv.1 e devolve os pontos gastos.</span>' +
      '<span class="frm-estoque' + (stones > 0 ? ' on' : '') + '">Em estoque: ' + stones + '</span></div>' +
      '<button type="button" class="frm-btn frm-btn-azul" data-frm-act="stone"' + (stones < 1 ? ' disabled' : '') + '>USAR</button>' +
      '</section>' +
      '<p class="frm-nota">Cada habilidade possui um efeito próprio aplicado durante o combate.</p>' +
      '<section class="frm-lista" aria-label="Aprimorar habilidades">' +
      ((o.skills || []).length ? o.skills.map(function (k) { return upgradeCard(k, pts, max); }).join('') : '<div class="frm-box frm-vazio">Nenhuma skill aprendida ainda.</div>') +
      '</section></div>';
    state.flash = null;
    return html;
  }

  /* ------------------------------------------------------------------ recarga ao vivo */
  /**
   * Atualiza os cartões de Combate já na tela, sem redesenhar a lista.
   * read(nome, índice) -> { rem (ms), total (ms), cost, mp }
   */
  function refresh(root, read) {
    var view = (root || document).querySelector('.frm-view[data-view="combat"]');
    if (!view || typeof read !== 'function') return;
    var cards = view.querySelectorAll('.frm-sk[data-i]');
    for (var c = 0; c < cards.length; c++) {
      var el = cards[c], name = el.getAttribute('data-skill'), i = Number(el.getAttribute('data-i'));
      var st;
      try { st = read(name, i); } catch (e) { return; }
      if (!st) continue;
      var rem = Math.max(0, Number(st.rem) || 0), total = Math.max(1, Number(st.total) || 1);
      var cooling = rem > 50, noMp = !cooling && Number(st.mp) < Number(st.cost);
      var was = el.classList.contains('frm-recarga');
      el.classList.toggle('frm-recarga', cooling);
      el.classList.toggle('frm-semmp', noMp);
      var cd = el.querySelector('.frm-cd');
      if (cd) {
        cd.textContent = cooling ? overlayText(rem) : '';
        cd.style.background = 'conic-gradient(rgba(2,6,18,.62) ' + (Math.min(1, rem / total) * 100) + '%,rgba(2,6,18,.05) 0)';
      }
      var btn = el.querySelector('.frm-usar');
      if (btn) {
        btn.disabled = cooling || noMp;
        var txt = cooling ? secs(rem) : noMp ? 'SEM MP' : 'USAR';
        if (btn.textContent !== txt) btn.textContent = txt;
      }
      var mpChip = el.querySelector('.frm-mp');
      if (mpChip && st.cost != null) {
        var mpTxt = st.cost + ' MP';
        if (mpChip.lastChild && mpChip.lastChild.nodeType === 3 && mpChip.lastChild.nodeValue !== mpTxt) mpChip.lastChild.nodeValue = mpTxt;
      }
      if (!was && cooling && rem > total - 1500) pulse(el);
    }
  }

  function pulse(el) {
    var ic = el && el.querySelector('.frm-ic');
    if (!ic) return;
    ic.classList.remove('frm-cast');
    void ic.offsetWidth;
    ic.classList.add('frm-cast');
  }

  /** Pulsa o ícone da skill se ela acabou de entrar em recarga (uso manual). */
  function pulseByName(name) {
    var cards = document.querySelectorAll('.frm-view[data-view="combat"] .frm-sk[data-skill]');
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-skill') === name) {
        if (cards[i].classList.contains('frm-recarga')) pulse(cards[i]);
        return;
      }
    }
  }


  /* ------------------------------------------------------------------ barra de skills da luta */
  var state2 = { pending: null };
  function slotHtml(k, opts) {
    opts = opts || {};
    if (!k) return '<button type="button" class="frm-slot vazio" data-frm-act="' + (opts.pick ? 'pickSlot' : 'build') + '" data-slot="' + opts.slot + '" aria-label="Slot ' + (opts.slot + 1) + ' vazio">+</button>';
    var total = Number(k.cd) * 1000, rem = Math.max(0, Number(k.rem) || 0), cooling = !opts.pick && rem > 50;
    var noMp = !opts.pick && !cooling && Number(k.playerMp) < Number(k.mp);
    var cls = 'frm-slot' + (opts.pick ? (opts.sel ? ' sel' : '') : cooling ? ' cd' : noMp ? ' nomp' : (k.counter && opts.counterOn ? ' counter' : ' ready'));
    var pct = total > 0 ? Math.min(1, rem / total) * 100 : 0;
    return '<button type="button" class="' + cls + '" style="--c:' + rgb(k.color) + '" data-frm-act="' + (opts.pick ? 'pickSlot' : 'cast') + '" data-slot="' + opts.slot + '" data-skill="' + esc(k.name) + '" data-i="' + k.i + '"' +
      ' data-counter="' + (k.counter ? 1 : 0) + '" title="' + esc(k.name + ' · ' + k.label + ' · ' + k.mp + ' MP · ' + secsNum(k.cd)) + '" aria-label="' + esc((opts.pick ? 'Slot ' + (opts.slot + 1) + ': ' : 'Usar ') + k.name) + '">' +
      '<span class="frm-slot-img"><img src="' + iconUrl(k.name, k.type) + '" alt="" decoding="async"></span>' +
      (opts.pick ? '' : '<span class="frm-slot-cd" aria-hidden="true" style="background:conic-gradient(rgba(2,6,18,.7) ' + pct + '%,rgba(2,6,18,.1) 0)">' + (cooling ? overlayText(rem) : '') + '</span>' +
        '<span class="frm-slot-tag">COUNTER</span>') +
      '<span class="frm-slot-mp">' + esc(k.mp) + ' MP</span></button>';
  }

  /** o = { slots: [skill|null ×6], auto, counterOn } — skill como em combatCard + i (índice usado no custo) */
  function dockView(o) {
    injectCSS();
    var slots = o.slots || [];
    var html = '<div class="frm-dock" role="group" aria-label="Skills da luta">' +
      '<div class="frm-dock-top"><span class="frm-dock-tit">SKILLS</span>' +
      '<button type="button" class="frm-pill' + (o.auto !== false ? ' on' : '') + '" data-frm-act="auto" role="switch" aria-checked="' + (o.auto !== false) + '"><span class="dot"></span>AUTO</button>' +
      '<button type="button" class="frm-pill" data-frm-act="build">' + SVG.espadas + 'Build</button></div>' +
      '<div class="frm-dock-row">';
    for (var i = 0; i < 6; i++) html += slotHtml(slots[i], { slot: i, counterOn: o.counterOn });
    return html + '</div><div class="frm-dock-hint">Toque para usar · segure para ver os detalhes</div></div>';
  }

  /** Atualiza a barra sem redesenhar. read(nome, i) -> { rem, total, cost, mp, counterOn } */
  function refreshDock(root, read) {
    var btns = (root || document).querySelectorAll('.frm-dock .frm-slot[data-skill]');
    for (var b = 0; b < btns.length; b++) {
      var el = btns[b], st;
      try { st = read(el.getAttribute('data-skill'), Number(el.getAttribute('data-i'))); } catch (e) { return; }
      if (!st) continue;
      var rem = Math.max(0, Number(st.rem) || 0), total = Math.max(1, Number(st.total) || 1);
      var cooling = rem > 50, noMp = !cooling && Number(st.mp) < Number(st.cost);
      var counter = !cooling && !noMp && st.counterOn && el.getAttribute('data-counter') === '1';
      var was = el.classList.contains('cd');
      el.classList.toggle('cd', cooling);
      el.classList.toggle('nomp', noMp);
      el.classList.toggle('counter', counter);
      el.classList.toggle('ready', !cooling && !noMp && !counter);
      var cd = el.querySelector('.frm-slot-cd');
      if (cd) {
        cd.textContent = cooling ? overlayText(rem) : '';
        cd.style.background = 'conic-gradient(rgba(2,6,18,.7) ' + (Math.min(1, rem / total) * 100) + '%,rgba(2,6,18,.1) 0)';
      }
      var mp = el.querySelector('.frm-slot-mp');
      if (mp && st.cost != null && mp.textContent !== st.cost + ' MP') mp.textContent = st.cost + ' MP';
      if (!was && cooling && rem > total - 1500) { el.classList.remove('cast'); void el.offsetWidth; el.classList.add('cast'); }
    }
  }

  /* Segurar um botão da barra mostra os detalhes da skill. */
  var tipTimer = null, tipEl = null, tipFor = null, details = null;
  function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }
  function showTip(btn) {
    hideTip();
    var name = tipName(btn);
    var k = details && details(name);
    if (!k) return;
    tipEl = document.createElement('div');
    tipEl.className = 'frm-tip';
    tipEl.style.setProperty('--c', rgb(k.color));
    tipEl.innerHTML = '<b>' + esc(k.name) + '</b> <span class="frm-tag" style="margin-left:6px;--c:' + rgb(k.color) + '">' + esc(k.label) + '</span>' +
      '<div class="frm-desc" style="margin-top:4px">' + esc(k.desc) + '</div>' + statsBlock(k.stats);
    document.body.appendChild(tipEl);
    var r = btn.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    var left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + r.width / 2 - w / 2));
    var top = r.top - h - 14; if (top < 8) top = r.bottom + 14;
    tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
  }
  /* Segurar: mostra a janela de detalhes e não usa a skill. Vale para a barra de skills e para
     qualquer botão marcado com data-frm-tip="Nome da skill" (ex.: Torre Divina). */
  var TIP_SEL = '.frm-dock .frm-slot[data-skill],[data-frm-tip]';
  var tipX = 0, tipY = 0, tipBtn = null;
  function tipName(b) { return b.getAttribute('data-skill') || b.getAttribute('data-frm-tip'); }
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(TIP_SEL) : null;
      if (tipEl) hideTip();
      tipFor = null;
      clearTimeout(tipTimer);
      if (!btn) return;
      tipBtn = btn; tipX = ev.clientX; tipY = ev.clientY;
      tipTimer = setTimeout(function () { tipFor = btn; showTip(btn); if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {} }, 380);
    }, true);
    document.addEventListener('pointermove', function (ev) {
      if (tipBtn && !tipFor && (Math.abs(ev.clientX - tipX) > 12 || Math.abs(ev.clientY - tipY) > 12)) clearTimeout(tipTimer);
    }, true);
    ['pointerup', 'pointercancel'].forEach(function (t) {
      document.addEventListener(t, function () { clearTimeout(tipTimer); tipBtn = null; }, true);
    });
    /* o toque que terminou de segurar não usa a skill */
    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(TIP_SEL) : null;
      if (btn && tipFor === btn) { ev.preventDefault(); ev.stopImmediatePropagation(); ev.stopPropagation(); }
    }, true);
    document.addEventListener('contextmenu', function (ev) { if (ev.target && ev.target.closest && ev.target.closest(TIP_SEL)) ev.preventDefault(); });
  }

  /* ------------------------------------------------------------------ montar build */
  /** o = { slots: [skill|null ×6], skills: [todas as aprendidas], selected: índice do slot ou -1 } */
  function buildView(o) {
    injectCSS();
    var slots = o.slots || [], sel = o.selected, pend = state2.pending;
    if (pend && !(o.skills || []).some(function (k) { return k.name === pend; })) pend = state2.pending = null;
    var hint = sel >= 0 ? 'Trocando o <b>Slot ' + (sel + 1) + '</b>: toque na skill que vai nele.'
      : pend ? 'Agora toque no <b>slot</b> onde quer colocar ' + esc(pend) + '.'
      : 'Toque em um <b>slot</b> e depois na skill que vai nele. Só as 6 skills da barra entram na luta.';
    var html = '<div class="frm-build">' +
      '<div class="frm-build-top"><span class="frm-info-tit">Montar build</span><button type="button" class="frm-x" data-frm-act="closeBuild" aria-label="Fechar">✕</button></div>' +
      '<div class="frm-dock-row" style="padding-top:4px;padding-bottom:10px">';
    for (var i = 0; i < 6; i++) html += slotHtml(slots[i], { slot: i, pick: true, sel: sel === i });
    html += '</div><div class="frm-build-hint">' + hint + '</div><div class="frm-picks">';
    (o.skills || []).forEach(function (k) {
      var at = -1;
      for (var j = 0; j < slots.length; j++) if (slots[j] && slots[j].name === k.name) at = j;
      var first = k.stats && k.stats[0];
      html += '<button type="button" class="frm-pick' + (at >= 0 ? ' on' : '') + (pend === k.name ? ' pend' : '') + '" style="--c:' + rgb(k.color) + '" data-frm-act="equip" data-skill="' + esc(k.name) + '">' +
        '<img src="' + iconUrl(k.name, k.type) + '" alt="" loading="lazy" decoding="async">' +
        '<span class="frm-pick-txt"><span class="frm-pick-nome">' + esc(k.name) + ' <span class="frm-nv" style="font-family:Nunito Sans,sans-serif">Nv.' + esc(k.lv) + '</span></span>' +
        '<span class="frm-pick-sub"><span style="color:rgb(' + rgb(k.color) + ');font-weight:900">' + esc(k.label) + '</span> · ' + esc(k.mp) + ' MP · ' + secsNum(k.cd) +
        (first ? ' · ' + esc(first.k) + ' ' + esc(first.v) : '') + '</span></span>' +
        '<span class="frm-pick-st">' + (at >= 0 ? 'Slot ' + (at + 1) : 'Equipar') + '</span></button>';
    });
    return html + '</div></div>';
  }

  /* ------------------------------------------------------------------ cliques */
  var actions = {};
  function onClick(ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-frm-act]') : null;
    if (!btn || btn.disabled || !btn.closest('.frm-view,.frm-dock,.frm-build')) return;
    if (tipFor && tipFor === btn) return;
    var act = btn.getAttribute('data-frm-act');
    var card = btn.closest('.frm-sk');
    var name = card ? card.getAttribute('data-skill') : null;
    var idx = card ? Number(card.getAttribute('data-i')) : 0;
    if (act === 'filter') {
      state.filter = btn.getAttribute('data-filter') || 'all';
      if (typeof actions.filter === 'function') actions.filter();
      return;
    }
    if (act === 'combat' || act === 'upgrade') {
      if (btn.getAttribute('aria-selected') === 'true') return;
    }
    if (act === 'up') state.flash = name;
    if (act === 'cast') { name = btn.getAttribute('data-skill'); idx = Number(btn.getAttribute('data-i')); if (btn.classList.contains('cd') || btn.classList.contains('nomp')) return; }
    if (act === 'pickSlot' || act === 'build') { var slot = Number(btn.getAttribute('data-slot')); if (act === 'pickSlot' && state2.pending && typeof actions.equip === 'function') { var pn = state2.pending; state2.pending = null; actions.equip(pn, slot); return; } name = isNaN(slot) ? null : slot; }
    if (act === 'equip') { name = btn.getAttribute('data-skill'); if (typeof actions.selectedSlot === 'function' && actions.selectedSlot() < 0) { state2.pending = state2.pending === name ? null : name; if (typeof actions.rebuild === 'function') actions.rebuild(); return; } state2.pending = null; if (typeof actions.equip === 'function') actions.equip(name); return; }
    var fn = actions[act];
    if (typeof fn === 'function') fn(name, idx);
  }
  if (typeof document !== 'undefined') document.addEventListener('click', onClick);

  global.FRMSkillVisual = {
    actions: actions,
    combatView: combatView,
    upgradeView: upgradeView,
    refresh: refresh,
    pulse: pulse,
    pulseByName: pulseByName,
    dockView: dockView,
    refreshDock: refreshDock,
    buildView: buildView,
    setDetails: function (fn) { details = fn; },
    iconUrl: iconUrl,
    iconNumber: iconNumber,
    rgb: rgb,
    injectCSS: injectCSS,
    ICON_BY_NAME: ICON_BY_NAME
  };
})(typeof window !== 'undefined' ? window : this);
