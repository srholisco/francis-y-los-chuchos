'use strict';
/* FRANCIS Y LOS CHUCHOS — MANDOS (gamepads) Y COOPERATIVO LOCAL
   Se carga antes que game.js. Solo define datos y funciones: lo que usa de game.js (save, ACTIONS, modActive, persist, state...)
   se lee recién cuando las funciones se ejecutan.

   ── API usada por game.js ──────────────────────────────────────────────────────────────
   padPoll()              → lee los mandos (una vez por cuadro). Devuelve los flancos: [{ pad: índice, btn: nº de botón }]
   padHeld(idx, actId)    → true si algún botón asignado a esa acción está apretado en el mando idx
   padMove(idx)           → { x, y } de -1 a 1 (stick izquierdo + cruceta)
   padAim(idx)            → { x, y, m } stick derecho (m = intensidad 0..1, 0 si está en reposo)
   padActsFor(btn)        → ids de las acciones (activas) asignadas a ese botón
   padPlayers()           → controles de los jugadores activos, en orden: ['kb', 'pad0', ...] (siempre hay al menos uno)
   padMenu(ev)            → navegación de menús con el mando (D-pad/stick, A, B)
   ── API de datos / interfaz ─────────────────────────────────────────────────────────────
   save.players[0..3]     → control asignado a cada jugador: 'kb' | 'pad<índice>' | null
   save.padKeys           → botones elegidos por acción: { accion: [btn1, btn2] } (si falta, se usa PAD_DEFAULT)
   padBind(actId)         → [btn1, btn2] vigentes
   padCtlList()           → [{ key, label, name, kind, n }]  (teclado + mandos conectados, enumerados)
   padAssign(slot, key)   → asigna un control a un jugador (un control no puede estar en dos jugadores)
   padBtnName(idx, btn)   → nombre del botón según la familia del mando (Xbox: A, B, LB…; PlayStation: ✕, ○, L1…)
   ────────────────────────────────────────────────────────────────────────────────────── */

const PAD_DEFAULT = {
  run: [4, null], attack: [7, null], throw: [5, null], pickup: [0, null], bark: [2, null], restart: [8, null], pause: [9, null], mute: [null, null],
  spell: [3, null], spellnext: [6, null], fishcall: [11, null], fishparty: [10, null], cannon: [1, null],
};
const PAD_LABELS = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VOLVER', 'INICIO', 'L3', 'R3', '↑', '↓', '←', '→', 'GUÍA'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'SHARE', 'OPTIONS', 'L3', 'R3', '↑', '↓', '←', '→', 'PS'],
};
const PAD_DEAD = .24, PAD_PLAYER_COLORS = ['#19e3ff', '#ff9a3c', '#9dff3a', '#ff6ad5', '#ffe14d'];
const PADS = {};   // mandos conectados: índice del navegador → estado
let padCap = null; // captura de botón para reasignar: { id, slot } (la interfaz la maneja)

function padFamily(id) { id = String(id || ''); if (/xbox|xinput|microsoft|045e/i.test(id)) return 'xbox'; if (/playstation|dualshock|dualsense|sony|054c|ps[345]/i.test(id)) return 'ps'; return 'gen'; }
function padPrettyName(id) {
  let s = String(id || 'Mando').replace(/\((?:[^()]*?(?:vendor|product|standard gamepad|xinput)[^()]*)\)/ig, '').replace(/\s+/g, ' ').trim();
  s = s.replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim();
  if (!s) s = 'Mando';
  return s.length > 38 ? s.slice(0, 36) + '…' : s;
}
function padBtnName(idx, btn) {
  if (btn == null) return '—';
  const P = PADS[idx], fam = P ? P.family : 'xbox', L = PAD_LABELS[fam];
  return L && L[btn] ? L[btn] : 'BOTÓN ' + btn;
}
function padBind(actId) {
  const own = save.padKeys && save.padKeys[actId];
  const b = Array.isArray(own) ? own : (PAD_DEFAULT[actId] || [null, null]);
  return [b[0] == null ? null : b[0], b[1] == null ? null : b[1]];
}
function padSetBind(actId, slot, btn) { // btn = null para vaciar; un botón solo puede tener una acción
  save.padKeys = save.padKeys || {};
  const all = {}; for (const a of ACTIONS) all[a.id] = padBind(a.id);
  if (btn != null) for (const k in all) all[k] = all[k].map(b => b === btn ? null : b);
  all[actId][slot] = btn; save.padKeys = all; persist();
}
function padResetBinds() { save.padKeys = null; persist(); }
function padActsFor(btn) { return ACTIONS.filter(a => modActive(a) && padBind(a.id).includes(btn)).map(a => a.id); }
function padHeld(idx, actId) { const P = PADS[idx]; if (!P) return false; return padBind(actId).some(b => b != null && P.down[b]); }
function padMove(idx) { const P = PADS[idx]; return P ? P.mv : { x: 0, y: 0 }; }
function padAim(idx) { const P = PADS[idx]; return P ? P.aim : { x: 0, y: 0, m: 0 }; }

const padRadial = (x, y, dz) => { const m = Math.hypot(x, y); if (m < dz) return { x: 0, y: 0, m: 0 }; const k = Math.min(1, (m - dz) / (1 - dz)) / m; return { x: x * k, y: y * k, m: Math.min(1, (m - dz) / (1 - dz)) }; };
function padPoll() {
  const gps = (navigator.getGamepads && navigator.getGamepads()) || [], ev = [], seen = {};
  for (const gp of gps) {
    if (!gp || !gp.connected) continue; seen[gp.index] = 1;
    let P = PADS[gp.index];
    if (!P || P.id !== gp.id) { P = PADS[gp.index] = { index: gp.index, id: gp.id, name: padPrettyName(gp.id), family: padFamily(gp.id), standard: gp.mapping === 'standard', down: [], prev: [], mv: { x: 0, y: 0 }, aim: { x: 0, y: 0, m: 0 }, nbtn: gp.buttons.length }; padChanged('conectado', P); }
    P.prev = P.down; const d = new Array(Math.max(17, gp.buttons.length)).fill(false); gp.buttons.forEach((b, i) => { d[i] = !!(b.pressed || b.value > .5); });
    const ax = i => gp.axes[i] || 0, lx = ax(0), ly = ax(1);
    // el stick izquierdo también hace de cruceta virtual (botones 12..15) para menús
    if (ly < -.6) d[12] = true; if (ly > .6) d[13] = true; if (lx < -.6) d[14] = true; if (lx > .6) d[15] = true;
    P.down = d;
    const m = padRadial(lx, ly, PAD_DEAD); let mx = m.x, my = m.y;
    const dp = gp.buttons; if (dp[14] && dp[14].pressed) mx -= 1; if (dp[15] && dp[15].pressed) mx += 1; if (dp[12] && dp[12].pressed) my -= 1; if (dp[13] && dp[13].pressed) my += 1;
    const mm = Math.hypot(mx, my); if (mm > 1) { mx /= mm; my /= mm; } P.mv = { x: mx, y: my };
    P.aim = padRadial(ax(2), ax(3), .3);
    for (let i = 0; i < d.length; i++) if (d[i] && !P.prev[i]) ev.push({ pad: gp.index, btn: i });
  }
  for (const k of Object.keys(PADS)) if (!seen[k]) { const P = PADS[k]; delete PADS[k]; padChanged('desconectado', P); }
  return ev;
}

/* ---------- controles y asignación a jugadores ---------- */
function padCtlList() {
  const list = [{ key: 'kb', kind: 'kb', n: 0, name: 'Teclado + mouse', label: 'Teclado + mouse' }];
  Object.keys(PADS).map(Number).sort((a, b) => a - b).forEach((idx, i) => { const P = PADS[idx]; list.push({ key: 'pad' + idx, kind: 'pad', idx, n: i + 1, name: P.name, family: P.family, label: 'Mando ' + (i + 1) + ' · ' + P.name }); });
  return list;
}
function padPlayersSave() { // normaliza save.players
  let p = save.players; if (!Array.isArray(p)) p = ['kb', null, null, null];
  p = [0, 1, 2, 3].map(i => (typeof p[i] === 'string' ? p[i] : null)); const seen = {};
  p = p.map(k => { if (k && !seen[k]) { seen[k] = 1; return k; } return null; }); save.players = p; return p;
}
const padAvailable = key => key === 'kb' || (/^pad\d+$/.test(key || '') && !!PADS[+key.slice(3)]);
function padAssign(slot, key) {
  const p = padPlayersSave(); if (key) for (let i = 0; i < 4; i++) if (p[i] === key) p[i] = null;
  p[slot] = key || null; save.players = p; persist(); if (typeof renderPads === 'function') renderPads();
}
/* controles de los jugadores activos, en orden de jugador. Devuelve [{ slot, key }] */
function padSlots() {
  const p = padPlayersSave(), out = [];
  p.forEach((k, slot) => { if (k && padAvailable(k)) out.push({ slot, key: k }); });
  if (!out.length) out.push({ slot: 0, key: 'kb' });
  return out;
}
const padPlayers = () => padSlots().map(s => s.key);

/* ---------- avisos ---------- */
function padToast(txt) {
  let t = document.getElementById('pad-toast'); if (!t) { t = document.createElement('div'); t.id = 'pad-toast'; document.body.appendChild(t); }
  t.textContent = txt; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3200);
}
function padChanged(what, P) {
  padToast('🎮 ' + (what === 'conectado' ? 'Mando conectado: ' : 'Mando desconectado: ') + (P ? P.name : ''));
  if (typeof renderPads === 'function') renderPads();
  if (what === 'desconectado' && typeof padLost === 'function') padLost(P);
}

/* ---------- navegación de menús con el mando ---------- */
function padNavList() {
  const sc = document.querySelector('.screen.show'); if (!sc) return [];
  const els = [...sc.querySelectorAll('button, select, input:not([type=file]), a[href], .card')].filter(e => !e.disabled && e.offsetParent !== null);
  els.forEach(e => { if (e.tabIndex < 0) e.tabIndex = 0; });
  return els;
}
function padMenu(ev) {
  for (const { btn } of ev) {
    if (btn !== 0 && btn !== 1 && (btn < 12 || btn > 15)) continue;
    if (capturing || padCap) continue;
    const list = padNavList(); if (!list.length) continue;
    let cur = document.activeElement, i = list.indexOf(cur);
    if (btn === 0) { if (i >= 0) cur.click(); else list[0].focus(); continue; }
    if (btn === 1) { const b = document.querySelector('.screen.show .back, .screen.show [data-back]'); if (b) b.click(); continue; }
    if ((btn === 14 || btn === 15) && cur && (cur.tagName === 'SELECT' || cur.type === 'range')) {
      const dir = btn === 15 ? 1 : -1;
      if (cur.type === 'range') { cur.value = +cur.value + dir * (+cur.step || 1) * Math.max(1, Math.round((+cur.max - +cur.min) / 20)); cur.dispatchEvent(new Event('input', { bubbles: true })); cur.dispatchEvent(new Event('change', { bubbles: true })); }
      else { cur.selectedIndex = Math.max(0, Math.min(cur.options.length - 1, cur.selectedIndex + dir)); cur.dispatchEvent(new Event('change', { bubbles: true })); }
      continue;
    }
    const step = (btn === 13 || btn === 15) ? 1 : -1; i = i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length;
    list[i].focus(); list[i].scrollIntoView({ block: 'nearest' });
  }
}

/* ===== INTERFAZ DE CONTROLES (mandos, jugadores y asignación) ===== */
const _pe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* captura de botón del mando para reasignar (la llama game.js con los flancos de padPoll) */
function startPadCapture(actId, slot) {
  const a = (typeof ACTIONS !== 'undefined' ? ACTIONS : []).find(x => x.id === actId); if (!a) return;
  padCap = { id: actId, slot };
  const w = document.getElementById('capture-what'), c = document.getElementById('capture');
  if (w) w.textContent = a.name + (slot ? ' (opción 2)' : ' (opción 1)') + ' · Presioná un botón del mando…  (Esc/clic = cancelar)';
  if (c) c.classList.add('show');
}
function cancelPadCapture() { if (!padCap) return; padCap = null; const c = document.getElementById('capture'); if (c) c.classList.remove('show'); }
function padCaptureEvent(ev) {
  if (!padCap) return false;
  for (const e of ev || []) {
    if (e.btn >= 12 && e.btn <= 15) continue;
    const { id, slot } = padCap; padSetBind(id, slot, e.btn); cancelPadCapture(); renderPads(); return true;
  }
  return true;
}
document.addEventListener('keydown', e => { if (padCap && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelPadCapture(); } }, true);
document.addEventListener('mousedown', e => { if (padCap) { e.preventDefault(); e.stopPropagation(); cancelPadCapture(); } }, true);

function padSvg(P) {
  const idx = P.index, acts = ACTIONS.filter(modActive);
  const pill = (btn, x, y, anchor) => {
    const as = acts.filter(a => padBind(a.id).includes(btn)); if (!as.length) return '';
    const t = as.map(a => a.short).join('/'), w = t.length * 6 + 8, x0 = anchor === 'end' ? x - w : anchor === 'start' ? x : x - w / 2;
    return `<g><rect x="${x0}" y="${y - 7}" width="${w}" height="13" fill="${as[0].color}" stroke="#fff" stroke-width="1.5"/><text x="${x0 + w / 2}" y="${y + 3}" text-anchor="middle" class="pp">${_pe(t)}</text></g>`;
  };
  const on = btn => acts.some(a => padBind(a.id).includes(btn)) ? ' bnd' : '';
  const lab = (btn, x, y, sz) => `<text x="${x}" y="${y + 3}" text-anchor="middle" class="pl" style="font-size:${sz || 7}px">${_pe(padBtnName(idx, btn))}</text>`;
  const rect = (btn, x, y, w, h) => `<rect class="pb${on(btn)}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>` + lab(btn, x + w / 2, y + h / 2, 7);
  const circ = (btn, x, y, r, sz) => `<circle class="pb${on(btn)}" cx="${x}" cy="${y}" r="${r}"/>` + lab(btn, x, y, sz || 8);
  const dp = (x, y, w, h, t) => `<rect class="pd" x="${x}" y="${y}" width="${w}" height="${h}"/><text x="${x + w / 2}" y="${y + h / 2 + 3}" text-anchor="middle" class="pl" style="font-size:8px">${t}</text>`;
  let g = '';
  g += rect(6, 70, 8, 70, 24) + pill(6, 66, 20, 'end') + rect(4, 70, 38, 70, 18) + pill(4, 66, 47, 'end');
  g += rect(7, 340, 8, 70, 24) + pill(7, 414, 20, 'start') + rect(5, 340, 38, 70, 18) + pill(5, 414, 47, 'start');
  g += '<path class="body" d="M92 62 H388 C430 62 456 110 462 190 C468 250 440 272 418 262 C390 250 380 232 360 232 H120 C100 232 90 250 62 262 C40 272 12 250 18 190 C24 110 50 62 92 62Z"/>';
  g += circ(10, 120, 122, 26, 7) + `<text x="120" y="82" text-anchor="middle" class="rl">MOVER</text>` + pill(10, 120, 162);
  g += `<text x="190" y="170" text-anchor="middle" class="rl">MOVER</text>` + dp(176, 177, 28, 22, padBtnName(idx, 12)) + dp(176, 221, 28, 22, padBtnName(idx, 13)) + dp(150, 199, 28, 22, padBtnName(idx, 14)) + dp(202, 199, 28, 22, padBtnName(idx, 15));
  g += circ(3, 380, 90, 15) + pill(3, 380, 68) + circ(0, 380, 150, 15) + pill(0, 380, 178) + circ(2, 348, 120, 15) + pill(2, 330, 140, 'end') + circ(1, 412, 120, 15) + pill(1, 430, 140, 'start');
  g += circ(11, 290, 205, 26, 7) + pill(11, 290, 245) + `<text x="290" y="170" text-anchor="middle" class="rl">APUNTAR</text>`;
  g += rect(8, 180, 112, 56, 16) + pill(8, 208, 140) + rect(9, 244, 112, 56, 16) + pill(9, 272, 140);
  g += `<circle class="pb${on(16)}" cx="246" cy="84" r="12"/>` + lab(16, 246, 84, 5) + pill(16, 246, 62);
  return `<svg class="pad-svg" viewBox="0 0 480 280" role="img" aria-label="Mando ${_pe(P.name)}">${g}</svg>`;
}

function renderPads() {
  const box = document.getElementById('pad-ctl'); if (!box) return;
  if (typeof save === 'undefined' || !save || typeof ACTIONS === 'undefined') return;
  const list = padCtlList(), pl = padPlayersSave(), slotOf = {}; pl.forEach((k, i) => { if (k) slotOf[k] = i; });
  const badge = key => slotOf[key] != null ? `<span class="pj" style="--c:${PAD_PLAYER_COLORS[slotOf[key]]}">JUGADOR ${slotOf[key] + 1}</span>` : '<span class="pj none">SIN JUGADOR</span>';
  const act = ACTIONS.filter(modActive), nAss = pl.filter(k => k && padAvailable(k)).length;
  const focus = document.activeElement && document.activeElement.closest && document.activeElement.closest('#pad-ctl') ? document.activeElement.getAttribute('data-f') : null;
  let h = `<div class="mod-box pad-box"><h3>JUGADORES</h3><div class="pad-note">${nAss >= 2 ? `<b>COOPERATIVO LOCAL</b> · ${nAss} jugadores` : 'Elegí qué control usa cada jugador. Con 2 o más controles asignados, la partida es <b>cooperativa local</b>.'}</div><div class="pad-slots">`;
  for (let s = 0; s < 4; s++) {
    h += `<div class="pad-slot"><span class="pj" style="--c:${PAD_PLAYER_COLORS[s]}">JUGADOR ${s + 1}</span><select data-slot="${s}" data-f="sl${s}" aria-label="Control del jugador ${s + 1}"><option value="">— sin jugador —</option>` +
      list.map(c => `<option value="${c.key}"${pl[s] === c.key ? ' selected' : ''}>${_pe(c.label)}</option>`).join('') + '</select></div>';
  }
  h += '</div><div class="pad-note small">Siempre hay al menos un jugador: si no asignás ninguno, se usa el teclado.</div></div>';
  h += `<div class="mod-box pad-box"><h3>CONTROL 0 · Teclado + mouse</h3><div class="pad-head">${badge('kb')}</div><div class="pad-note small">Sus teclas se configuran en la ilustración del teclado y en la tabla de arriba.</div></div>`;
  const pads = list.filter(c => c.kind === 'pad');
  if (!pads.length) h += '<div class="mod-box pad-box"><h3>MANDOS</h3><div class="pad-note">Conectá un mando (Xbox 360, etc.) y apretá cualquier botón para que el navegador lo detecte</div></div>';
  pads.forEach(c => {
    const P = PADS[c.idx]; if (!P) return;
    h += `<div class="mod-box pad-box"><h3>MANDO ${c.n} · ${_pe(c.name)}</h3><div class="pad-head">${badge(c.key)}<span class="pad-fam">${P.family === 'xbox' ? 'XBOX' : P.family === 'ps' ? 'PLAYSTATION' : 'GENÉRICO'}</span></div>${padSvg(P)}`;
    h += '<table class="pad-tbl">' + act.map(a => `<tr><td>${_pe(a.name)}</td>` + [0, 1].map(sl => { const b = padBind(a.id)[sl]; return `<td><span class="pad-cell"><button data-act="${a.id}" data-sl="${sl}" data-f="b${c.idx}${a.id}${sl}" class="${b == null ? 'empty' : ''}">${_pe(padBtnName(c.idx, b))}</button>${b != null ? `<button class="x" data-clr="${a.id}" data-sl="${sl}" title="Quitar" aria-label="Quitar">✕</button>` : ''}</span></td>`; }).join('') + '</tr>').join('') + '</table></div>';
  });
  if (pads.length) h += '<div class="btns"><button class="back" id="pad-reset" data-f="rst">RESTABLECER BOTONES DEL MANDO</button></div>';
  box.innerHTML = h;
  box.querySelectorAll('select[data-slot]').forEach(sel => { sel.onchange = () => padAssign(+sel.dataset.slot, sel.value || null); });
  box.querySelectorAll('button[data-act]').forEach(b => { b.onclick = () => startPadCapture(b.dataset.act, +b.dataset.sl); });
  box.querySelectorAll('button[data-clr]').forEach(b => { b.onclick = () => { padSetBind(b.dataset.clr, +b.dataset.sl, null); renderPads(); }; });
  const r = document.getElementById('pad-reset'); if (r) r.onclick = () => { padResetBinds(); renderPads(); };
  if (focus) { const f = box.querySelector(`[data-f="${focus}"]`); if (f) f.focus(); }
}
