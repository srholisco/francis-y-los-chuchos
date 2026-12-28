'use strict';
/* FRANCIS Y LOS CHUCHOS — controles táctiles (celular y tablet).
   Dos palancas (mover / apuntar y disparar) y botones en pantalla, con tamaño, opacidad, lado, botones y posiciones
   personalizables. Si el celular está vertical se gira todo para jugar en horizontal.
   Se carga después de game.js: game.js solo llama a estas funciones si existen. */
const T_DEF = { mode: 'auto', scale: 1, op: .75, swap: false, rot: true, fireAim: true, runToggle: true, hide: {}, pos: {}, sz: {}, autoFull: true };
/* posición inicial de cada control (fracción del ancho y del alto) */
const T_POS = {
  ls: [.15, .54], rs: [.88, .62], attack: [.73, .85], pickup: [.65, .64], throw: [.79, .50], bark: [.60, .86], run: [.35, .86], pause: [.05, .24],
  spell: [.44, .66], spellnext: [.38, .52], fishcall: [.50, .52], fishparty: [.56, .66], cannon: [.32, .66]
};
const T_BTNS = [
  { id: 'attack', lbl: 'AUTO-ATAQUE', r: 38, ic: 'M0 -9a9 9 0 1 0 .1 0M0 -12V-6M0 6V12M-12 0H-6M6 0H12' },
  { id: 'pickup', lbl: 'RECOGER', r: 30, ic: 'M-8 2V8H8V2M0 -9V3M-4 -1L0 3L4 -1' },
  { id: 'throw', lbl: 'ARROJAR', r: 30, ic: 'M-9 7C-6 -6 4 -9 8 -3M3 -4L8 -3L7 2' },
  { id: 'bark', lbl: 'LADRAR', r: 30, ic: 'M-10 -8H10V4H2L-4 9V4H-10Z' },
  { id: 'run', lbl: 'CORRER', r: 30, ic: 'M-9 -7L-2 0L-9 7M-1 -7L6 0L-1 7' },
  { id: 'pause', lbl: 'PAUSA', r: 22, ic: 'M-5 -8V8M5 -8V8' },
  { id: 'spell', lbl: 'HECHIZO', r: 30, ic: 'M0 -10L3 -3L10 -3L4.5 2L6.5 9L0 5L-6.5 9L-4.5 2L-10 -3L-3 -3Z' },
  { id: 'spellnext', lbl: 'CAMBIAR', r: 26, ic: 'M-9 -3H7L3 -7M9 3H-7L-3 7' },
  { id: 'fishcall', lbl: 'PECES', r: 30, ic: 'M-10 0C-5 -8 3 -8 7 0C3 8 -5 8 -10 0ZM7 0L12 -5V5Z' },
  { id: 'fishparty', lbl: 'FIESTA', r: 26, ic: 'M-3 7V-8L7 -10V5M-3 7a3 3 0 1 1-.1 0M7 5a3 3 0 1 1-.1 0' },
  { id: 'cannon', lbl: 'CAÑÓN', r: 30, ic: 'M-11 -2H6L11 -6V6L6 2H-11ZM-6 6V10' }
];
const T = {
  on: false, vis: false, edit: false, u: 1, sig: '', mouseAt: -1e9, fireT: 0, stickFire: false, btnHeld: { attack: false, run: false }, runOn: false,
  ls: { id: null, x: 0, y: 0 }, rs: { id: null, x: 0, y: 0 }, down: {}, els: {}, drag: null
};
const tcfg = () => { if (!save.touch || !save.touch._v) { save.touch = Object.assign(JSON.parse(JSON.stringify(T_DEF)), save.touch || {}, { _v: 1 }); } return save.touch; };
const tSave = () => { if (typeof persist === 'function') persist(); };
const tCoarse = () => matchMedia('(pointer:coarse)').matches;
const tOn = () => { const m = tcfg().mode; return m === 'always' || (m === 'auto' && tCoarse()); };
const tRot = () => tcfg().rot && innerHeight > innerWidth && tCoarse();
function touchView() { const rot = tRot(); return { rot, w: rot ? innerHeight : innerWidth, h: rot ? innerWidth : innerHeight }; }
const tLocal = e => (tRot() ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });
const tU = id => T.u * ((tcfg().sz || {})[id] || 1);
const tAct = id => ACTIONS.find(a => a.id === id);
const tBtnList = () => T_BTNS.filter(b => { const a = tAct(b.id); return a && modActive(a); });

/* ---------- lo que lee el juego ---------- */
const touchLive = () => T.on && performance.now() - T.mouseAt > 4000;
function touchHeld(id) { return id === 'attack' ? ((T.btnHeld.attack && !!T.auto) || T.stickFire) : id === 'run' ? T.runOn : false; }
function touchState() {
  const l = T.ls, r = T.rs, ml = Math.hypot(l.x, l.y), mr = Math.hypot(r.x, r.y), dz = .16;
  return {
    x: ml > dz ? l.x / ml : 0, y: ml > dz ? l.y / ml : 0, m: ml > dz ? Math.min(1, (ml - dz) / (1 - dz) * 1.25) : 0,
    aimOn: mr > .28, ang: Math.atan2(r.y, r.x), am: Math.min(1, mr), live: touchLive(), auto: T.auto
  };
}

/* ---------- pantalla horizontal ---------- */
function tApply() {
  const v = touchView(), c = tcfg(), b = document.body;
  document.documentElement.classList.toggle('rot', v.rot);
  b.style.width = v.rot ? v.w + 'px' : ''; b.style.height = v.rot ? v.h + 'px' : '';
  T.u = Math.max(.5, v.h / 400) * c.scale;
  const L = $('touch'); if (L) { L.style.setProperty('--u', T.u + 'px'); L.style.setProperty('--op', c.op); }
  tLayout();
}
function tFull() {
  const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
  if (f) { const p = f.call(d); if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); }
}

/* ---------- los controles en pantalla ---------- */
let L_ = null;
function tPos(id) { const c = tcfg(), p = c.pos[id] || T_POS[id] || [.5, .5]; return [c.swap ? 1 - p[0] : p[0], p[1]]; }
function tLayout() {
  for (const id in T.els) {
    const e = T.els[id], p = tPos(id), hid = !!tcfg().hide[id];
    e.style.left = p[0] * 100 + '%'; e.style.top = p[1] * 100 + '%'; e.style.setProperty('--u', tU(id) + 'px'); e.classList.toggle('sel', T.edit && T.sel === id);
    e.classList.toggle('gone', hid && !T.edit); e.classList.toggle('off', hid && T.edit);
  }
}
function tBuild() {
  if (!L_) { L_ = document.createElement('div'); L_.id = 'touch'; document.body.appendChild(L_); }
  L_.textContent = ''; T.els = {};
  const mk = (id, cls, color, lbl) => { const e = document.createElement('div'); e.className = 'tc-el ' + cls; e.dataset.id = id; e.style.setProperty('--c', color); T.els[id] = e; L_.appendChild(e); return e; };
  for (const [id, lbl, col] of [['ls', 'MOVER', '#19e3ff'], ['rs', 'APUNTAR', '#ff2d95']]) {
    const e = mk(id, 'tc-stick', col); e.innerHTML = '<i class="tc-knob"></i><span class="tc-lbl">' + lbl + '</span>';
    e.onpointerdown = ev => tDown(ev, id, e);
  }
  for (const b of tBtnList()) {
    const a = tAct(b.id), e = mk(b.id, 'tc-btn', a.color); e.style.setProperty('--r', b.r);
    e.innerHTML = '<svg viewBox="-13 -13 26 26"><path d="' + b.ic + '"/></svg><span class="tc-lbl">' + b.lbl + '</span>';
    e.onpointerdown = ev => tDown(ev, b.id, e);
  }
  const bar = document.createElement('div'); bar.id = 'touch-bar';
  bar.innerHTML = '<span>ARRASTRÁ CADA CONTROL A DONDE QUIERAS</span><div class="tb-r"><span>TAMAÑO</span><button data-k="scale" data-d="-1">−</button><b id="tb-scale"></b><button data-k="scale" data-d="1">+</button>' +
    '<span>OPACIDAD</span><button data-k="op" data-d="-1">−</button><b id="tb-op"></b><button data-k="op" data-d="1">+</button></div>' +
    '<div class="tb-r"><span id="tb-selname">TOCÁ UN CONTROL PARA CAMBIARLE EL TAMAÑO</span><button data-k="sel" data-d="-1">−</button><b id="tb-sel"></b><button data-k="sel" data-d="1">+</button></div>' +
    '<div class="tb-r"><button id="tb-reset">RESTABLECER</button><button id="tb-done">LISTO</button></div>';
  L_.appendChild(bar);
  $('tb-reset').onclick = () => { const c = tcfg(); c.pos = {}; c.sz = {}; tSave(); tApply(); tBar(); };
  $('tb-done').onclick = () => tEditEnd();
  bar.querySelectorAll('button').forEach(b => { b.onpointerdown = e => e.stopPropagation(); if (b.dataset.k) b.onclick = () => tStep(b.dataset.k, +b.dataset.d); });
  tBar();
  tApply();
  T.runOn = T.runOn && !!T.els.run; if (T.els.run) T.els.run.classList.toggle('on', T.runOn);
}
function tStickVec(id, e) {
  const el = T.els[id], p = tLocal(e), v = touchView(), c = tPos(id), R = 62 * tU(id);
  let dx = (p.x - c[0] * v.w) / R, dy = (p.y - c[1] * v.h) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
  const s = T[id]; s.x = dx; s.y = dy;
  el.style.setProperty('--kx', dx * 40 * tU(id) + 'px'); el.style.setProperty('--ky', dy * 40 * tU(id) + 'px');
}
function tDown(e, id, el) {
  e.preventDefault(); e.stopPropagation();
  if (T.edit) { T.sel = id; tLayout(); tBar(); const p = tLocal(e), v = touchView(), c = tPos(id); T.drag = { id, pid: e.pointerId, ox: p.x - c[0] * v.w, oy: p.y - c[1] * v.h }; try { el.setPointerCapture(e.pointerId); } catch (_) {} return; }
  if (typeof initAudio === 'function') initAudio();
  try { el.setPointerCapture(e.pointerId); } catch (_) {}
  el.classList.add('down');
  if (id === 'ls' || id === 'rs') { T[id].id = e.pointerId; tStickVec(id, e); return; }
  T.down[id] = e.pointerId;
  if (id === 'attack') { T.btnHeld.attack = true; T.fireT = 0; tAuto(); }
  else if (id === 'run') { if (tcfg().runToggle) { T.runOn = !T.runOn; el.classList.toggle('on', T.runOn); } else T.runOn = true; }
  else dispatchFor('kb', null, [id]);
}
function tMove(e) {
  if (e.pointerType === 'mouse') T.mouseAt = performance.now();
  if (T.edit && T.drag && T.drag.pid === e.pointerId) {
    const p = tLocal(e), v = touchView(), c = tcfg(), id = T.drag.id;
    let fx = (p.x - T.drag.ox) / v.w, fy = (p.y - T.drag.oy) / v.h; fx = Math.max(.04, Math.min(.96, fx)); fy = Math.max(.06, Math.min(.94, fy));
    c.pos[id] = [c.swap ? 1 - fx : fx, fy]; tLayout(); return;
  }
  for (const id of ['ls', 'rs']) if (T[id].id === e.pointerId) tStickVec(id, e);
}
function tUp(e) {
  if (T.drag && T.drag.pid === e.pointerId) { T.drag = null; tSave(); return; }
  for (const id of ['ls', 'rs']) if (T[id].id === e.pointerId) { const s = T[id]; s.id = null; s.x = s.y = 0; const el = T.els[id]; if (el) { el.style.setProperty('--kx', '0px'); el.style.setProperty('--ky', '0px'); el.classList.remove('down'); } }
  for (const id in T.down) if (T.down[id] === e.pointerId) {
    delete T.down[id]; const el = T.els[id]; if (el) el.classList.remove('down');
    if (id === 'attack') T.btnHeld.attack = false;
    if (id === 'run' && !tcfg().runToggle) T.runOn = false;
  }
}
function tRelease() {
  for (const id of ['ls', 'rs']) { const s = T[id]; s.id = null; s.x = s.y = 0; }
  T.down = {}; T.btnHeld.attack = false; T.stickFire = false; if (!tcfg().runToggle) T.runOn = false;
  for (const id in T.els) { const e = T.els[id]; e.classList.remove('down'); if (e.classList.contains('tc-stick')) { e.style.setProperty('--kx', '0px'); e.style.setProperty('--ky', '0px'); } }
}
/* auto-ataque: apunta solo al enemigo más cercano que se ve y, si hay uno al alcance, ataca */
function tAuto() {
  T.auto = null; if (!T.btnHeld.attack || typeof players === 'undefined') return;
  const me = players.find(p => p.ctl === 'kb' && !p.dead); if (!me || !enemies) return;
  const def = W[me.weapon ? me.weapon.k : 'fists'] || W.fists, range = def.melee ? (def.range || 20) + 34 : def.grenade ? 190 : Math.min(300, (def.speed || 300) * (def.life || 1));
  let best = null, bd = range;
  for (const e of enemies) { if (!targetable(e)) continue; const d = Math.hypot(e.x - me.x, e.y - me.y); if (d < bd && los(me.x, me.y, e.x, e.y)) { best = e; bd = d; } }
  if (best) T.auto = { ang: Math.atan2(best.y - me.y, best.x - me.x), d: bd };
}
function touchTick(dt) {
  T.on = tOn();
  const want = T.edit || (T.on && state === 'play' && !document.querySelector('.screen.show'));
  if (!L_ || want !== T.vis) { if (!L_) tBuild(); T.vis = want; L_.classList.toggle('show', want); L_.classList.toggle('edit', T.edit); if (!want) tRelease(); }
  if (!want) return;
  const sig = tBtnList().map(b => b.id).join(',') + '|' + tcfg().swap;
  if (sig !== T.sig) { T.sig = sig; tBuild(); L_.classList.toggle('show', want); L_.classList.toggle('edit', T.edit); }
  if (T.edit) return;
  const c = tcfg(), aiming = c.fireAim && Math.hypot(T.rs.x, T.rs.y) > .5;
  T.stickFire = aiming; tAuto();
  if ((T.btnHeld.attack && T.auto) || aiming) { T.fireT -= dt; if (T.fireT <= 0) { T.fireT = .12; dispatchFor('kb', null, ['attack']); } }
}

/* ---------- editar posiciones, tamaño y opacidad ---------- */
function tStep(k, d) {
  const c = tcfg();
  if (k === 'scale') c.scale = Math.max(.6, Math.min(1.6, Math.round((c.scale + d * .1) * 100) / 100));
  else if (k === 'op') c.op = Math.max(.3, Math.min(1, Math.round((c.op + d * .1) * 100) / 100));
  else if (T.sel) { c.sz = c.sz || {}; c.sz[T.sel] = Math.max(.5, Math.min(2, Math.round(((c.sz[T.sel] || 1) + d * .1) * 100) / 100)); }
  tSave(); tApply(); tBar();
}
function tBar() {
  const c = tcfg(), g = id => $(id); if (!g('tb-scale')) return;
  g('tb-scale').textContent = Math.round(c.scale * 100) + '%'; g('tb-op').textContent = Math.round(c.op * 100) + '%';
  const a = T.sel && (tAct(T.sel) || { name: T.sel === 'ls' ? 'Palanca de mover' : 'Palanca de apuntar' });
  g('tb-selname').textContent = a ? (a.name || '').toUpperCase().slice(0, 22) : 'TOCÁ UN CONTROL PARA CAMBIARLE EL TAMAÑO';
  g('tb-sel').textContent = a ? Math.round(((c.sz || {})[T.sel] || 1) * 100) + '%' : '—';
}
function tEditStart() {
  T.edit = true; T.sel = null; T.sig = ''; document.querySelectorAll('.screen').forEach(s => s.classList.remove('show')); $('hud').classList.add('hidden');
  if (!L_) tBuild(); tRelease(); tBuild(); T.vis = true; L_.classList.add('show', 'edit'); tApply();
}
function tEditEnd() {
  T.edit = false; T.sel = null; T.vis = false; T.sig = ''; L_.classList.remove('show', 'edit'); tSave(); tApply(); showScreen('controls');
}

/* ---------- ajustes (pantalla CONTROLES) ---------- */
function renderTouch() {
  const box = $('touch-ctl'); if (!box) return; const c = tcfg(); box.textContent = '';
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const row = (label, ...kids) => { const r = mk('div', 'tc-row'); r.appendChild(mk('span', 'tc-lab', label)); const g = mk('div', 'tc-grp'); kids.forEach(k => g.appendChild(k)); r.appendChild(g); box.appendChild(r); return g; };
  const btn = (txt, on, fn) => { const b = mk('button', 'tc-b' + (on ? ' on' : ''), txt); b.onclick = () => { fn(); tSave(); tApply(); renderTouch(); }; return b; };
  box.appendChild(mk('div', 'tc-ttl', 'CONTROLES TÁCTILES · CELULAR Y TABLET'));
  row('MOSTRAR', ...[['auto', 'AUTOMÁTICO'], ['always', 'SIEMPRE'], ['never', 'NUNCA']].map(([v, t]) => btn(t, c.mode === v, () => { c.mode = v; })));
  const step = (key, lo, hi, st, fmt) => [btn('−', false, () => { c[key] = Math.max(lo, Math.round((c[key] - st) * 100) / 100); }), mk('b', 'tc-val', fmt(c[key])), btn('+', false, () => { c[key] = Math.min(hi, Math.round((c[key] + st) * 100) / 100); })];
  row('TAMAÑO (TODOS)', ...step('scale', .6, 1.6, .1, v => Math.round(v * 100) + '%'));
  row('OPACIDAD', ...step('op', .3, 1, .1, v => Math.round(v * 100) + '%'));
  row('LADOS', btn(c.swap ? 'INVERTIDOS (ZURDO)' : 'NORMALES', c.swap, () => { c.swap = !c.swap; }));
  row('DISPARAR', btn(c.fireAim ? 'AL APUNTAR CON LA PALANCA' : 'SOLO CON EL BOTÓN', c.fireAim, () => { c.fireAim = !c.fireAim; }));
  row('CORRER', btn(c.runToggle ? 'TOCAR PARA ACTIVAR / DESACTIVAR' : 'MANTENER APRETADO', c.runToggle, () => { c.runToggle = !c.runToggle; T.runOn = false; }));
  row('AL EMPEZAR', btn(c.autoFull ? 'PANTALLA COMPLETA AUTOMÁTICA' : 'SIN PANTALLA COMPLETA', c.autoFull, () => { c.autoFull = !c.autoFull; }));
  row('PANTALLA VERTICAL', btn(c.rot ? 'GIRAR PARA JUGAR EN HORIZONTAL' : 'NO GIRAR', c.rot, () => { c.rot = !c.rot; }));
  row('BOTONES', ...tBtnList().map(b => btn(b.lbl, !c.hide[b.id], () => { c.hide[b.id] = !c.hide[b.id]; })));
  const acts = [btn('EDITAR POSICIONES', false, () => { tEditStart(); }), btn('RESTABLECER POSICIONES Y TAMAÑOS', false, () => { c.pos = {}; c.sz = {}; }), btn('PANTALLA COMPLETA', false, () => { tFull(); })];
  row('', ...acts);
  box.appendChild(mk('div', 'tiny', 'Palanca izquierda: mover. Palanca derecha: apuntar y disparar. Los controles aparecen al jugar en una pantalla táctil.'));
}

/* ---------- arranque ---------- */
/* la página es el juego: sin zoom ni scroll (solo se desplazan los menús largos) */
const tInMenu = t => !!(t && t.closest && t.closest('.screen'));
addEventListener('touchmove', e => { if (!tInMenu(e.target) || e.touches.length > 1) e.preventDefault(); }, { passive: false });
for (const n of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(n, e => e.preventDefault());
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
addEventListener('pointerup', e => { if (e.pointerType === 'touch' && !T.triedFull && T.on && tcfg().autoFull && !document.fullscreenElement) { T.triedFull = true; tFull(); } });
addEventListener('pointermove', tMove);
addEventListener('pointerup', tUp); addEventListener('pointercancel', tUp);
addEventListener('resize', () => { tApply(); }); addEventListener('orientationchange', () => setTimeout(() => { tApply(); if (typeof resize === 'function') resize(); }, 150));
addEventListener('keydown', e => { if (T.edit && e.code === 'Escape') { e.preventDefault(); tEditEnd(); } });
tBuild(); tApply(); if (typeof resize === 'function') resize();
