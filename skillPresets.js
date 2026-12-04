/* Builds salvas de skills: até 3 conjuntos das 6 skills da barra, com nome, para trocar rápido.
   Fica em P.skillPresets = [{name, skills:[...]}, ...] e vai junto no save do personagem.
   Painel "Montar build": cartões para Salvar / Usar / Renomear.
   Barra de skills da luta: botões 1·2·3 para trocar de build com um toque. */
(function () {
  'use strict';
  var N = 3;
  var editing = -1;

  function hasP() { try { return typeof P !== 'undefined' && P; } catch (e) { return false; } }
  function maxEq() { try { return MAX_EQUIPPED_SKILLS; } catch (e) { return 6; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function unlocked() { try { return allSkills(); } catch (e) { return []; } }
  function current() { try { return equippedCombatSkills(); } catch (e) { return (P && P.equippedSkills) || []; } }

  function presets() {
    if (!hasP()) return [];
    var list = Array.isArray(P.skillPresets) ? P.skillPresets : [];
    var out = [];
    for (var i = 0; i < N; i++) {
      var p = list[i] && typeof list[i] === 'object' ? list[i] : {};
      out.push({
        name: String(p.name || '').trim().slice(0, 18) || 'Build ' + (i + 1),
        skills: Array.isArray(p.skills) ? p.skills.filter(function (s) { return typeof s === 'string'; }).slice(0, maxEq()) : []
      });
    }
    P.skillPresets = out;
    return out;
  }
  function saved(p) { return p && p.skills.length > 0; }
  function same(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function activeIndex() {
    var cur = current(), list = presets();
    for (var i = 0; i < list.length; i++) if (saved(list[i]) && same(list[i].skills, cur)) return i;
    return -1;
  }
  function note(msg) { try { toast(msg); } catch (e) {} }
  function persist() { try { saveGame(true); } catch (e) {} }
  function redraw() {
    try { if (typeof skillBuildEditingSlot !== 'undefined') skillBuildEditingSlot = -1; } catch (e) {}
    try { renderQuickSkills(); } catch (e) {}
    try { renderSkillDock(true); } catch (e) {}
    try { updateSkillHud(); } catch (e) {}
    chips();
  }

  function savePreset(i) {
    if (!hasP()) return;
    var list = presets();
    list[i].skills = current().slice(0, maxEq());
    persist();
    note('💾 ' + list[i].name + ' salva');
    redraw();
  }
  function loadPreset(i) {
    if (!hasP()) return;
    var list = presets(), p = list[i];
    if (!saved(p)) return;
    var have = unlocked();
    var ok = p.skills.filter(function (s) { return have.indexOf(s) >= 0; });
    if (!ok.length) { note('Essa build não tem skills liberadas.'); return; }
    P.equippedSkills = ok.slice(0, maxEq());
    try { normalizeEquippedSkills(); } catch (e) {}
    persist();
    note('⚔️ Build: ' + p.name + (ok.length < p.skills.length ? ' (algumas skills não estão liberadas)' : ''));
    redraw();
  }
  function renamePreset(i, name) {
    var list = presets();
    name = String(name || '').trim().slice(0, 18);
    if (name) list[i].name = name;
    editing = -1;
    persist();
    redraw();
  }

  /* ------------------------------------------------------------ estilo */
  function css() {
    if (document.getElementById('frsPresetCss')) return;
    var st = document.createElement('style');
    st.id = 'frsPresetCss';
    st.textContent =
      '.frsPresets{display:flex;flex-direction:column;gap:6px;padding:9px;border:1px solid #2a3d63;border-radius:12px;background:linear-gradient(180deg,#0c1834,#081127)}' +
      '.frsPresets-tit{display:flex;align-items:center;gap:6px;font:900 11px "Nunito Sans",sans-serif;letter-spacing:.1em;color:#f3cf7f}' +
      '.frsPresets-tit small{margin-left:auto;font-weight:700;letter-spacing:0;color:#7f93bb;font-size:11px}' +
      '.frsPresets-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}' +
      '.frsPre{display:flex;flex-direction:column;gap:5px;min-width:0;padding:7px;border-radius:10px;border:1px solid #2f4470;background:#0a1430}' +
      '.frsPre.on{border-color:#f6d48a;box-shadow:0 0 0 2px rgba(246,212,138,.25),0 0 12px rgba(232,183,90,.3)}' +
      '.frsPre-nome{display:flex;align-items:center;gap:4px;min-width:0;font:900 12px "Nunito Sans",sans-serif;color:#eef3ff}' +
      '.frsPre-nome span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}' +
      '.frsPre-nome button{flex:none;width:22px;height:22px;border:0;border-radius:6px;background:#13244a;color:#9fb2d8;cursor:pointer;font-size:11px;padding:0}' +
      '.frsPre input{width:100%;height:24px;border-radius:6px;border:1px solid #f6d48a;background:#050c1e;color:#fff;font:800 12px "Nunito Sans",sans-serif;padding:0 6px}' +
      '.frsPre-ic{display:grid;grid-template-columns:repeat(6,1fr);gap:2px;min-height:18px}' +
      '.frsPre-ic img{width:100%;aspect-ratio:1;border-radius:4px;background:#050c1e;object-fit:cover}' +
      '.frsPre-vazio{font-size:11px;color:#6d80a8;line-height:18px}' +
      '.frsPre-bts{display:flex;gap:4px}' +
      '.frsPre-bts button{flex:1;height:26px;border-radius:7px;border:1px solid #334a73;background:#0f1d3d;color:#cfe0ff;font:900 11px "Nunito Sans",sans-serif;cursor:pointer;padding:0}' +
      '.frsPre-bts button.use{border-color:#ffe3a0;background:linear-gradient(180deg,#f6d48a,#c48d34);color:#1a1205}' +
      '.frsPre-bts button:disabled{opacity:.45;cursor:default}' +
      '.frsChips{display:inline-flex;gap:4px;align-items:center}' +
      '.frsChip{width:28px;height:28px;border-radius:50%;border:1px solid #334a73;background:#0b1630;color:#8fa6d1;font:900 12px "Nunito Sans",sans-serif;cursor:pointer;padding:0}' +
      '.frsChip.on{border-color:#ffe3a0;background:linear-gradient(180deg,#f6d48a,#c48d34);color:#1a1205;box-shadow:0 0 10px rgba(232,183,90,.4)}';
    document.head.appendChild(st);
  }

  function icon(s) {
    try { var f = skillEffectFor(s); return FRMSkillVisual.iconUrl(s, f && f.type); } catch (e) {}
    try { return FRMSkillVisual.iconUrl(s); } catch (e) { return ''; }
  }

  /* ------------------------------------------------------------ painel Montar build */
  function panel(keep) {
    var build = document.querySelector('#quickSkillsPanel .frm-build');
    if (!build || !hasP()) return;
    css();
    var list = presets(), act = activeIndex();
    var html = '<div class="frsPresets-tit">BUILDS SALVAS<small>monte a barra e salve</small></div><div class="frsPresets-row">';
    list.forEach(function (p, i) {
      var top = editing === i
        ? '<input type="text" maxlength="18" value="' + esc(p.name) + '" data-frs-name="' + i + '" aria-label="Nome da build">'
        : '<div class="frsPre-nome"><span title="' + esc(p.name) + '">' + esc(p.name) + '</span><button type="button" data-frs-ren="' + i + '" aria-label="Renomear ' + esc(p.name) + '">✏️</button></div>';
      var ic = saved(p)
        ? '<div class="frsPre-ic">' + p.skills.map(function (s) { return '<img src="' + esc(icon(s)) + '" alt="" title="' + esc(s) + '" loading="lazy">'; }).join('') + '</div>'
        : '<div class="frsPre-vazio">Vazia</div>';
      html += '<div class="frsPre' + (act === i ? ' on' : '') + '">' + top + ic +
        '<div class="frsPre-bts"><button type="button" class="use" data-frs-use="' + i + '"' + (!saved(p) || act === i ? ' disabled' : '') + '>' + (act === i ? 'Em uso' : 'Usar') + '</button>' +
        '<button type="button" data-frs-save="' + i + '">Salvar</button></div></div>';
    });
    html += '</div>';
    var box = keep || build.querySelector('.frsPresets');
    if (!box) {
      box = document.createElement('div');
      box.className = 'frsPresets';
      var top = build.querySelector('.frm-build-top');
      if (top) top.after(box); else build.prepend(box);
    }
    var all = build.querySelectorAll('.frsPresets');
    for (var d = 0; d < all.length; d++) if (all[d] !== box) all[d].remove();
    if (box.__html === html) return;
    box.__html = html;
    box.innerHTML = html;
    var inp = box.querySelector('[data-frs-name]');
    if (inp) { inp.focus(); inp.select(); }
  }

  /* ------------------------------------------------------------ barra da luta */
  function chips() {
    var dock = document.getElementById('rmSkillDock');
    var top = dock && dock.querySelector('.frm-dock-top');
    if (!top) return;
    var box = top.querySelector('.frsChips');
    if (!hasP()) { if (box) box.remove(); return; }
    var list = presets(), act = activeIndex(), any = list.some(saved);
    if (!any) { if (box) box.remove(); return; }
    css();
    var html = '';
    list.forEach(function (p, i) {
      if (!saved(p)) return;
      html += '<button type="button" class="frsChip' + (act === i ? ' on' : '') + '" data-frs-chip="' + i + '" title="' + esc(p.name) + '" aria-label="Usar ' + esc(p.name) + '">' + (i + 1) + '</button>';
    });
    if (!box) {
      box = document.createElement('span');
      box.className = 'frsChips';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', 'Builds salvas');
      var auto = top.querySelector('[data-frm-act="auto"]');
      top.insertBefore(box, auto || null);
    }
    if (box.innerHTML !== html) box.innerHTML = html;
  }

  /* ------------------------------------------------------------ ganchos */
  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__frsPreset) return;
    var w = function () { var r = orig.apply(this, arguments); try { after(); } catch (e) {} return r; };
    w.__frsPreset = true;
    window[name] = w;
  }
  /* O jogo redesenha o painel a cada atualização da tela (~1 s). O cartão das builds é mantido
     (o mesmo elemento volta para o lugar), assim o toque em Usar/Salvar não se perde; enquanto
     o nome está sendo digitado o painel não é redesenhado. */
  var moving = false;
  function hookPanel() {
    var orig = window.renderQuickSkills;
    if (typeof orig !== 'function' || orig.__frsPreset) return;
    var w = function () {
      var box = document.querySelector('#quickSkillsPanel .frsPresets');
      var inp = box && box.querySelector('[data-frs-name]');
      if (editing >= 0 && inp && document.activeElement === inp) return;
      moving = true;
      var r;
      try {
        if (box) box.remove();
        r = orig.apply(this, arguments);
        var build = document.querySelector('#quickSkillsPanel .frm-build');
        if (build && box) {
          var top = build.querySelector('.frm-build-top');
          if (top) top.after(box); else build.prepend(box);
        }
        panel(box && box.isConnected ? box : null);
      } catch (e) {} finally { moving = false; }
      return r;
    };
    w.__frsPreset = true;
    window.renderQuickSkills = w;
  }
  function hook() {
    hookPanel();
    wrap('renderSkillDock', chips);
  }
  hook();
  /* o painel/barra podem ser redesenhados por outros scripts: confere de vez em quando */
  setInterval(function () { hook(); chips(); var b = document.querySelector('#quickSkillsPanel .frm-build'); if (b && !b.querySelector('.frsPresets')) panel(); }, 700);

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-frs-use],[data-frs-save],[data-frs-ren],[data-frs-chip]') : null;
    if (!t) return;
    ev.preventDefault(); ev.stopPropagation();
    if (t.hasAttribute('data-frs-use')) loadPreset(+t.getAttribute('data-frs-use'));
    else if (t.hasAttribute('data-frs-chip')) loadPreset(+t.getAttribute('data-frs-chip'));
    else if (t.hasAttribute('data-frs-save')) savePreset(+t.getAttribute('data-frs-save'));
    else if (t.hasAttribute('data-frs-ren')) { editing = +t.getAttribute('data-frs-ren'); panel(); }
  });
  document.addEventListener('keydown', function (ev) {
    var t = ev.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-frs-name')) return;
    if (ev.key === 'Enter') { ev.preventDefault(); renamePreset(+t.getAttribute('data-frs-name'), t.value); }
    else if (ev.key === 'Escape') { editing = -1; panel(); }
  });
  document.addEventListener('focusout', function (ev) {
    var t = ev.target;
    if (!moving && t && t.hasAttribute && t.hasAttribute('data-frs-name') && editing === +t.getAttribute('data-frs-name')) renamePreset(editing, t.value);
  });

  window.FRMSkillPresets = { save: savePreset, load: loadPreset, rename: renamePreset, list: presets, active: activeIndex };
})();
