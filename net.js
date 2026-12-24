'use strict';
/* FRANCIS Y LOS CHUCHOS — COOPERATIVO ONLINE (2 jugadores por sala)
   Modelo: quien crea la sala (anfitrión) corre toda la simulación; el invitado manda su posición/apuntado/acciones y recibe
   "fotos" del mundo (~12 por segundo) que dibuja con interpolación. Transporte: Supabase Realtime (broadcast) por la sesión de
   la cuenta del sitio (window.TGP.sb). Para pruebas locales: localStorage.fyc_mocknet = '1' usa BroadcastChannel entre pestañas.
   Se carga después de game.js/pads.js: instala sus ganchos envolviendo funciones globales de game.js. */
var NET = { on: false, role: null, code: '', ch: null, ready: false, id: '', peer: null, peerName: '', peerAv: '', peerSkin: '', me: 0, applying: false,
  evq: [], evSeq: 0, evAck: 0, rxEv: 0, acts: [], actSeq: 0, rxAct: 0, ia: 0, lastRx: 0, lastTx: 0, match: '', snapN: 0, mods: null, timers: [], t0: 0, names: ['', ''], ak: 0, skin: '' };
const netEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const netR = v => Math.round(v * 10) / 10;
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const netMock = () => { try { return localStorage.getItem('fyc_mocknet') === '1'; } catch (e) { return false; } };
const netAccount = () => netMock() ? (window.TGP && TGP.profile ? TGP.profile : { username: 'jugador', avatar: '🐶' }) : (window.TGP && TGP.profile && TGP.sb ? TGP.profile : null);
const netLevelKey = () => String(lvlIdx);

/* ---------- transporte ---------- */
function netOpen(code, onmsg, onstatus) {
  if (netMock()) { const bc = new BroadcastChannel('fyc:' + code); bc.onmessage = e => onmsg(e.data); setTimeout(() => onstatus('SUBSCRIBED'), 20); return { send: m => bc.postMessage(JSON.parse(JSON.stringify(m))), close: () => bc.close() }; }
  const ch = TGP.sb.channel('fyc:' + code, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'm' }, ({ payload }) => onmsg(payload));
  ch.subscribe(st => onstatus(st));
  return { send: m => ch.send({ type: 'broadcast', event: 'm', payload: m }), close: () => { try { TGP.sb.removeChannel(ch); } catch (e) {} } };
}
function netSend(m) { if (!NET.ch || !NET.ready) return; NET.lastTx = Date.now(); m.id = NET.id; NET.ch.send(m); }

/* ---------- interfaz de la sala ---------- */
function netUI(msg, opts) {
  opts = opts || {};
  const st = $('net-status'); if (st) st.textContent = msg || '';
  const room = $('net-room'), ch = $('net-choose'); if (!room) return;
  ch.hidden = NET.on; room.hidden = !NET.on;
  if (NET.on) {
    $('net-code-big').textContent = NET.code;
    const who = $('net-who');
    who.innerHTML = NET.peer ? `En sala con <b>${netEsc(NET.peerAv)} ${netEsc(NET.peerName)}</b>` : (NET.role === 'host' ? 'Pasale el código a tu compañero y esperá a que entre…' : 'Entrando a la sala…');
    $('b-net-levels').hidden = !(NET.role === 'host' && NET.peer);
    $('net-guest-wait').hidden = !(NET.role === 'guest' && NET.peer);
  }
}
function netNeedAccount() {
  if (netAccount()) return false;
  showScreen('online'); netUI(window.TGP && TGP.enabled ? 'Para jugar online tenés que ingresar con tu cuenta en la página principal.' : 'El modo online funciona desde el sitio TGPONELE ONDA, con tu cuenta.'); return true;
}
function netNewCode() { let s = ''; for (let i = 0; i < 4; i++) s += CODE_CH[Math.random() * CODE_CH.length | 0]; return s; }
function netStart(role, code) {
  netLeave(true);
  const acc = netAccount(); if (!acc) return netUI('Ingresá con tu cuenta para jugar online.');
  NET.on = true; NET.role = role; NET.code = code; NET.me = role === 'host' ? 0 : 1; NET.ready = false; NET.id = Math.random().toString(36).slice(2, 10);
  NET.peer = null; NET.peerName = ''; NET.peerAv = ''; NET.peerSkin = ''; NET.evq = []; NET.evSeq = 0; NET.evAck = 0; NET.rxEv = 0; NET.acts = []; NET.actSeq = 0; NET.rxAct = 0; NET.ia = 0;
  NET.lastRx = Date.now(); NET.lastTx = 0; NET.t0 = Date.now(); NET.match = ''; NET.skin = curSkin();
  NET.ch = netOpen(code, netOnMsg, st => {
    if (!NET.on) return;
    if (st === 'SUBSCRIBED') { NET.ready = true; netUI(role === 'host' ? 'Sala creada.' : 'Buscando la sala ' + code + '…'); if (role === 'guest') netHello(); }
    else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') netLeave(false, 'No se pudo conectar a la sala. Probá de nuevo.');
  });
  NET.timers = [setInterval(netTick, 50)];
  netUI(role === 'host' ? 'Creando sala…' : 'Conectando…');
}
function netLeave(silent, msg) {
  if (!NET.on && !NET.ch) return;
  if (NET.ch) { if (NET.peer) netSend({ t: 'bye' }); NET.ch.close(); }
  NET.timers.forEach(clearInterval); NET.timers = []; NET.ch = null; NET.on = false; NET.role = null; NET.peer = null; NET.ready = false;
  NET.mods = null;
  const el = $('hud-coop'); if (el) { el._h = ''; el.innerHTML = ''; }
  if (!silent) { if ($('menu') && state !== 'menu') state = 'menu'; showScreen('online'); netUI(msg || ''); }
}
function netHello() { const a = netAccount(); netSend({ t: 'hello', name: a.username, av: a.avatar, skin: NET.skin }); }
function netCard() { const a = netAccount(); return { name: a.username, av: a.avatar, skin: NET.skin }; }
function netSetPeer(m) {
  NET.peer = m.id; NET.peerName = String(m.name || '?').slice(0, 20); NET.peerAv = String(m.av || '').slice(0, 8); NET.peerSkin = String(m.skin || '').slice(0, 20); NET.lastRx = Date.now();
  const mine = netAccount(); NET.names = NET.role === 'host' ? [mine.username, NET.peerName] : [NET.peerName, mine.username];
  netUI('¡Compañero conectado!');
}
function netSlots() {
  const my = (() => { const p = padPlayersSave().find(k => k && padAvailable(k)); return p || 'kb'; })(), mine = netAccount() || { username: '' };
  const skins = NET.role === 'host' ? [NET.skin, NET.peerSkin] : [NET.peerSkin, NET.skin];
  return [0, 1].map(i => ({ slot: i, key: i === NET.me ? my : 'net', name: NET.names[i] || (i === NET.me ? mine.username : ''), skin: skins[i] || '' }));
}
// eventos confiables del anfitrión → invitado (se reenvían hasta que el invitado confirma)
function netEvent(e) { if (!NET.on || NET.role !== 'host' || !NET.peer) return; NET.evq.push([++NET.evSeq].concat(e)); if (NET.evq.length > 400) NET.evq.shift(); }
// acciones confiables del invitado → anfitrión
const NET_ACTS = ['attack', 'pickup', 'bark', 'throw', 'restart', 'spell', 'spellnext', 'fishcall', 'fishparty', 'cannon'];
function netAct(acts) { const a = acts.filter(x => NET_ACTS.includes(x)); if (acts.includes('mute')) dispatch(null, ['mute']); if (a.length) NET.acts.push([++NET.actSeq, a]); }
function netReq(r) { NET.acts.push([++NET.actSeq, ['@' + r[0]].concat(r.slice(1))]); }

/* ---------- mensajes ---------- */
function netOnMsg(m) {
  if (!NET.on || !m || m.id === NET.id) return;
  if (NET.role === 'host' && m.t === 'hello') {
    if (NET.peer && NET.peer !== m.id) { netSend({ t: 'full', to: m.id }); return; }
    if (!NET.peer) netSetPeer(m); NET.lastRx = Date.now(); netSend(Object.assign({ t: 'welcome', to: m.id }, netCard())); return;
  }
  if (NET.role === 'guest' && !NET.peer) {
    if (m.to !== NET.id) return;
    if (m.t === 'full') return netLeave(false, 'La sala ' + NET.code + ' ya está llena.');
    if (m.t === 'welcome') netSetPeer(m);
    return;
  }
  if (m.id !== NET.peer) return;
  NET.lastRx = Date.now();
  if (m.t === 'bye') { const n = NET.peerName; NET.peer = null; netLeave(false, n + ' salió de la partida.'); return; }
  if (m.t === 'in' && NET.role === 'host') netHostIn(m);
  else if (m.t === 's' && NET.role === 'guest') netGuestSnap(m);
}
function netTick() {
  if (!NET.on || !NET.ready) return; const now = Date.now();
  if (!NET.peer) { if (NET.role === 'guest') { if (now - NET.t0 > 8000) netLeave(false, 'No encontramos la sala ' + NET.code + '.'); else if (now - NET.lastTx > 700) netHello(); } return; }
  if (now - NET.lastRx > 12000) { const n = NET.peerName; NET.peer = null; netLeave(false, 'Se perdió la conexión con ' + n + '.'); return; }
  if (NET.role === 'guest') netGuestSend(now); else netHostSend(now);
}

/* =================== ANFITRIÓN =================== */
function netHostIn(m) {
  const g = players[1]; NET.ia = Math.max(NET.ia, m.ea | 0);
  if (g && m.p) g.net = Object.assign(g.net || { h: {} }, m.p, { h: m.p.h || {} });
  for (const [seq, acts] of (m.a || [])) {
    if (seq <= NET.rxAct) continue; NET.rxAct = seq;
    if (acts[0] && acts[0][0] === '@') { netHostReq(acts); continue; }
    if (state === 'play' && g && !g.dead) withP(g, dispatch, null, acts); else if (acts.includes('restart')) dispatch(null, ['restart']);
  }
  NET.evAck = m.ea | 0; NET.evq = NET.evq.filter(e => e[0] > NET.evAck);
}
function netHostReq(a) {
  const k = a[0].slice(1);
  if (k === 'start') { const id = a[1]; if (id != null && getLevel(id)) { NET.applying = false; initAudio(); startLevel(id); } }
  else if (k === 'respawn' && state === 'dead') respawn();
}
function netHostSend(now) {
  if (now - NET.lastTx < 78 && !(NET.evq.length && now - NET.lastTx > 30)) return;
  const msg = { t: 's', ev: NET.evq.slice(-60), ia: NET.rxAct, n: ++NET.snapN };
  if (lvl && (state === 'play' || state === 'dead')) msg.s = netBuildSnap();
  else if (!NET.evq.length && now - NET.lastTx < 800) return;
  netSend(msg);
}
function netBuildSnap() {
  const r = netR, W0 = floors[curFloor];
  const s = { st: state, fl: curFloor, sc: score, k: kills, tt: total, cb: combo, mc: maxCombo, cl: cleared ? 1 : 0, ck: r(clock), sh: r(shake), ms: msgT > 0 ? 1 : 0 };
  s.P = players.map(p => [r(p.x), r(p.y), r(p.ang), r(p.walk), p.dead ? 1 : 0, p.weapon ? p.weapon.k : '', p.weapon ? p.weapon.ammo : 0, r(p.swing), r(p.swingDur), r(p.swingAng), r(p.flash), Math.round(p.mana || 0), p.tps, r(p.rev), r(p.cd)]);
  s.E = enemies.map(e => [r(e.x), r(e.y), r(e.ang), r(e.walk), e.dead ? 1 : 0, r(e.down), r(e.hurt || 0), e.hp, e.weapon, r(e.flash || 0), r(e.swingT || 0), r(e.atk || 0), r(e.reviveT || 0), r(e.dang || 0), e.beaten ? 1 : 0, e.state === 'hunt' ? 1 : 0, r(e.invuln || 0), e.c, e.revived ? 1 : 0, e.crushed ? 1 : 0]);
  s.I = items.map(i => [r(i.x), r(i.y), i.k, i.ammo, r(i.ang)]);
  s.B = bullets.map(b => [r(b.x), r(b.y), r(b.px), r(b.py), b.owner, b.col || '', b.fire ? 1 : 0, b.ball ? 1 : 0, r(b.vx), r(b.vy)]);
  s.G = grenades.map(q => [r(q.x), r(q.y), r(q.t), q.k || '', q.R || 52]);
  s.T = thrown.map(q => [r(q.x), r(q.y), q.k, r(q.rot)]);
  s.X = expl.map(x => [r(x.x), r(x.y), r(x.t), x.R]);
  s.D = []; doors.forEach((d, i) => { if (d.open) s.D.push(i); });
  s.BA = barrels.map(b => [b.tx, b.ty]);
  s.C = civs.map(c => [r(c.x), r(c.y), r(c.ang), r(c.t)]);
  s.PO = pops.map(p => [r(p.x), r(p.y), r(p.t), p.txt, p.c]);
  s.CO = car ? r(car.open) : 0; s.L = allEnemies().filter(e => (!e.dead && !e.beaten) || e.reviveT > 0).length;
  s.M = { sp: MR.spellSel, sc: r(MR.spellCd), cc: r(MR.cannonCd), pc: r(MR.partyCd), sh: r(MR.shield), pt: r(MR.partyT || 0),
    f: MR.fish.map(f => [r(f.x), r(f.y), r(f.vx || 0), r(f.dashT || 0), r(f.chg || 0), r(f.sleepT || 0), f.say ? f.say.t : '', f.say ? f.say.l : 0]),
    fx: MR.fx.map(x => Object.assign({}, x, { t: r(x.t) })) };
  if (NET.snapN % 24 === 1) s.FS = MR.fish.map(f => f.spec);
  return s;
}

/* =================== INVITADO =================== */
function netGuestSend(now) {
  if (now - NET.lastTx < 48) return;
  const me = players[NET.me]; if (!me) return;
  const p = withP(me, () => { const ap = aimPt(); return { x: netR(me.x), y: netR(me.y), ang: netR(me.ang), walk: netR(me.walk), ax: netR(ap.x), ay: netR(ap.y), ak: me.tps, h: { attack: isAct('attack') ? 1 : 0, run: isAct('run') ? 1 : 0 } }; });
  netSend({ t: 'in', p, a: NET.acts.slice(-40), ea: NET.rxEv });
}
function netGuestSnap(m) {
  NET.acts = NET.acts.filter(a => a[0] > (m.ia | 0));
  for (const e of (m.ev || [])) { if (e[0] <= NET.rxEv) continue; NET.rxEv = e[0]; netGuestEvent(e.slice(1)); }
  if (m.s) netApplySnap(m.s);
}
function netGuestEvent(e) {
  NET.applying = true;
  try {
    const k = e[0];
    if (k === 'start') { NET.match = e[3]; NET.mods = e[2].slice(); NET.pendingLvl = e[1]; startLevel(e[1]); }
    else if (k === 'play') { beginPlay(); }
    else if (k === 'sfx') { sfx(e[1]); }
    else if (k === 'splat') { splat(e[1], e[2], e[3], e[4], e[5]); }
    else if (k === 'msg') { setMsg(e[1], e[2]); }
    else if (k === 'banner') { comboBanner(e[1], e[2]); }
    else if (k === 'expl') { netExplFx(e[1], e[2], e[3]); }
    else if (k === 'dlg') { startDialogue(e[1], () => {}); }
    else if (k === 'dead') { state = 'dead'; showScreen('dead'); const tn = $('dead').querySelector('.tiny'); if (tn) tn.textContent = 'clic o R para reintentar (lo decide la sala)'; }
    else if (k === 'rs') { startLevel(lvlIdx); beginPlay(); }
    else if (k === 'win') { finishLevel(e[1]); }
  } finally { NET.applying = false; }
}
function netExplFx(x, y, R) {
  const g2 = blood.getContext('2d'); g2.fillStyle = 'rgba(15,8,8,.7)'; g2.beginPath(); g2.ellipse(x, y, R * .7, R * .6, 0, 0, 7); g2.fill();
  for (let i = 0; i < 24; i++) { const a = rand(0, 6.28), sp = rand(40, 200); parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: rand(.2, .5), c: Math.random() < .5 ? '#ff9a3c' : '#ffe14d' }); }
}
function netApplySnap(s) {
  if (!lvl || !players.length) return;
  if (s.fl !== curFloor && floors[s.fl]) { loadFloor(s.fl); players.forEach(p => { p.tx = undefined; }); }
  score = s.sc; kills = s.k; total = s.tt; combo = s.cb; maxCombo = s.mc; cleared = !!s.cl; clock = s.ck; shake = Math.max(shake, s.sh);
  s.P.forEach((a, i) => {
    const p = players[i]; if (!p) return; const mine = i === NET.me;
    if (mine) { if (a[12] !== p.tps) { p.x = a[0]; p.y = a[1]; p.tps = a[12]; } }
    else { if (p.tx === undefined || Math.hypot(p.x - a[0], p.y - a[1]) > 60) { p.x = a[0]; p.y = a[1]; } p.tx = a[0]; p.ty = a[1]; p.ang = a[2]; p.walk = a[3]; }
    p.dead = !!a[4]; p.weapon = a[5] ? { k: a[5], ammo: a[6] } : null; p.swing = a[7]; p.swingDur = a[8] || .15; p.swingAng = a[9]; p.flash = a[10]; p.mana = a[11]; p.rev = a[13]; p.cd = a[14];
  });
  while (enemies.length > s.E.length) enemies.pop();
  s.E.forEach((a, i) => {
    let e = enemies[i]; if (!e || e.c !== a[17]) { e = mkEnemy(a[0], a[1], a[17]); enemies[i] = e; e.tx = undefined; }
    if (e.tx === undefined || Math.hypot(e.x - a[0], e.y - a[1]) > 50) { e.x = a[0]; e.y = a[1]; } e.tx = a[0]; e.ty = a[1];
    e.ang = a[2]; e.walk = a[3]; e.dead = !!a[4]; e.down = a[5]; e.hurt = a[6]; e.hp = a[7]; e.weapon = a[8]; e.flash = a[9]; e.swingT = a[10]; e.atk = a[11]; e.reviveT = a[12]; e.dang = a[13]; e.beaten = !!a[14]; e.state = a[4] ? 'dead' : a[15] ? 'hunt' : 'idle'; e.invuln = a[16]; e.revived = !!a[18]; e.crushed = !!a[19];
    if (e.dead && !e.dvx) { e.dvx = 0; e.dvy = 0; }
  });
  items.length = 0; s.I.forEach(a => items.push({ x: a[0], y: a[1], k: a[2], ammo: a[3], ang: a[4] }));
  bullets.length = 0; s.B.forEach(a => bullets.push({ x: a[0], y: a[1], px: a[2], py: a[3], owner: a[4], col: a[5] || undefined, fire: !!a[6], ball: !!a[7], vx: a[8], vy: a[9], life: 1 }));
  grenades.length = 0; s.G.forEach(a => grenades.push({ x: a[0], y: a[1], t: a[2], k: a[3] || undefined, R: a[4], vx: 0, vy: 0 }));
  thrown.length = 0; s.T.forEach(a => thrown.push({ x: a[0], y: a[1], k: a[2], rot: a[3], vx: 0, vy: 0, life: 1 }));
  expl.length = 0; s.X.forEach(a => expl.push({ x: a[0], y: a[1], t: a[2], R: a[3] }));
  NET.left = s.L;
  s.D.forEach(i => { const d = doors[i]; if (d && !d.open) { d.open = true; grid[d.ty * MW + d.tx] = 0; } });
  for (const b of barrels.slice()) if (!s.BA.some(q => q[0] === b.tx && q[1] === b.ty)) { barrels.splice(barrels.indexOf(b), 1); grid[b.ty * MW + b.tx] = 0; }
  s.C.forEach((a, i) => { const c = civs[i]; if (c) { c.x = a[0]; c.y = a[1]; c.ang = a[2]; c.t = a[3]; } });
  pops.length = 0; s.PO.forEach(a => pops.push({ x: a[0], y: a[1], t: a[2], txt: a[3], c: a[4] }));
  if (car) car.open = s.CO;
  const M = s.M; MR.spellSel = M.sp; MR.spellCd = M.sc; MR.cannonCd = M.cc; MR.partyCd = M.pc; MR.shield = M.sh; MR.partyT = M.pt; MR.fx = M.fx;
  if (s.FS && s.FS.length && (MR.fish.length !== s.FS.length || MR.fish.some((f, i) => JSON.stringify(f.spec) !== JSON.stringify(s.FS[i])))) MR.fish = s.FS.map((sp, i) => modFishFromSpec(sp, i));
  M.f.forEach((a, i) => { const f = MR.fish[i]; if (!f) return; if (f.tx === undefined) { f.x = a[0]; f.y = a[1]; } f.tx = a[0]; f.ty = a[1]; f.vx = a[2]; f.dashT = a[3]; f.chg = a[4]; f.sleepT = a[5]; f.say = a[6] ? { t: a[6], l: a[7] } : null; });
  if (s.st === 'dead' && state === 'play') { /* el evento 'dead' ya cambia la pantalla */ }
}
// por cuadro en el invitado: movimiento propio + interpolación de lo demás
function netGuestUpdate(dt) {
  const me = players[NET.me]; if (!me) return;
  if (!me.dead) {
    withP(me, playerMove, dt);
    me.x = clamp(me.x, cam.x + 10, cam.x + VW - 10); me.y = clamp(me.y, cam.y + 10, cam.y + VH - 10); resolve(me);
  }
  me.swing = Math.max(0, me.swing - dt);
  const k = Math.min(1, dt * 14), lerp = o => { if (o.tx !== undefined) { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; } };
  players.forEach((p, i) => { if (i !== NET.me) lerp(p); }); enemies.forEach(lerp); MR.fish.forEach(lerp);
  for (const b of bullets) { b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; }
  for (const gr of grenades) gr.t -= dt;
  for (const x of expl) x.t -= dt;
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; } parts = parts.filter(p => p.t > 0);
  for (const p of pops) { p.t -= dt; p.y -= 14 * dt; }
  for (const fx of MR.fx) fx.t -= dt; MR.fx = MR.fx.filter(fx => fx.t > 0);
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('on'); }
  clock += dt; shake *= .88; if (shake < .1) shake = 0;
  player = me; ctl = me.ctl;
}

/* ---------- puntajes online ---------- */
function netSubmit(r) {
  if (!window.TGP || !TGP.profile || !TGP.submitScore) return;
  const key = netLevelKey(); if (NET.submitted === NET.match + key + r.fin) return; NET.submitted = NET.match + key + r.fin;
  TGP.submitScore('francis-y-los-chuchos', 'c:' + key, r.fin, { partner: NET.peerName, pav: NET.peerAv, match: NET.match });
}

/* ---------- ganchos sobre game.js ---------- */
(function () {
  const _sfx = sfx; sfx = function (k) { if (NET.on && NET.role === 'host' && NET.peer && !NET.applying) netEvent(['sfx', k]); return _sfx.apply(this, arguments); };
  const _splat = splat; splat = function (x, y, ang, n, big) { if (NET.on && NET.role === 'host' && NET.peer) netEvent(['splat', netR(x), netR(y), netR(ang), n, big ? 1 : 0]); return _splat.apply(this, arguments); };
  const _setMsg = setMsg; setMsg = function (t, dur) { if (NET.on && NET.role === 'host' && NET.peer && !NET.applying) netEvent(['msg', t, dur || 2]); return _setMsg.apply(this, arguments); };
  const _banner = comboBanner; comboBanner = function (t, c) { if (NET.on && NET.role === 'host' && NET.peer && !NET.applying) netEvent(['banner', t, c]); return _banner.apply(this, arguments); };
  const _explode = explode; explode = function (x, y, R) { if (NET.on && NET.role === 'host' && NET.peer) netEvent(['expl', netR(x), netR(y), R]); return _explode.apply(this, arguments); };
  const _startDialogue = startDialogue; startDialogue = function (lines, onEnd) { if (NET.on && NET.role === 'host' && NET.peer) netEvent(['dlg', lines]); return _startDialogue.apply(this, arguments); };
  const _beginPlay = beginPlay; beginPlay = function () {
    if (NET.on && NET.role === 'guest' && !NET.applying) return;
    if (NET.on && NET.role === 'host' && NET.peer) netEvent([state === 'dead' ? 'rs' : 'play']);
    return _beginPlay.apply(this, arguments);
  };
  const _startLevel = startLevel; startLevel = function (i) {
    if (NET.on && NET.role === 'guest' && !NET.applying) { netReq(['start', i]); return; }
    if (NET.on && NET.role === 'host') {
      if (!NET.peer) { netUI('Todavía no hay nadie en la sala.'); return; }
      NET.match = NET.code + '-' + Date.now().toString(36); NET.evq = [];
      NET.mods = (save.mods || []).slice(); netEvent(['start', i, NET.mods, NET.match]);
    }
    return _startLevel.apply(this, arguments);
  };
  const _respawn = respawn; respawn = function () {
    if (NET.on && NET.role === 'guest') { if (state === 'dead') netReq(['respawn']); return; }
    return _respawn.apply(this, arguments);
  };
  const _update = update; update = function (dt) { if (NET.on && NET.role === 'guest') return netGuestUpdate(dt); return _update.apply(this, arguments); };
  const _showScreen = showScreen; showScreen = function (id) { if (id === 'menu' && NET.on) netLeave(true); return _showScreen.apply(this, arguments); };
  const _killPlayer = killPlayer; killPlayer = function (ang) {
    const was = state; _killPlayer.apply(this, arguments);
    if (NET.on && NET.role === 'host' && NET.peer && was === 'play' && state === 'dead') netEvent(['dead']);
  };
  const _hud = updateHUD; updateHUD = function () { _hud.apply(this, arguments); if (NET.on && NET.role === 'guest' && NET.left != null) $('hud-enemies').textContent = cleared ? '¡LIMPIO!' : (lvl.mod ? 'ENEMIGOS: ' : lvl.breed === 'doberman' ? 'DÓBERMAN: ' : 'PITBULLS: ') + NET.left; };
  addEventListener('pagehide', () => { if (NET.on && NET.peer) netSend({ t: 'bye' }); });
  // pantallas
  const go = id => { initAudio(); state = 'menu'; showScreen(id); };
  $('b-local').onclick = () => go('levels');
  $('b-online').onclick = () => { go('online'); if (!NET.on) netUI(netAccount() ? '' : (window.TGP && TGP.enabled ? 'Para jugar online ingresá con tu cuenta en la página principal.' : 'El modo online funciona desde el sitio TGPONELE ONDA, con tu cuenta.')); };
  $('b-create').onclick = () => { if (netNeedAccount()) return; initAudio(); netStart('host', netNewCode()); };
  $('b-join').onclick = () => { if (netNeedAccount()) return; const c = $('net-code').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 4) return netUI('El código tiene 4 letras o números.'); initAudio(); netStart('guest', c); };
  $('net-code').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('b-join').click(); });
  $('b-net-levels').onclick = () => { state = 'menu'; showScreen('levels'); };
  $('b-net-back').onclick = () => { netLeave(true); state = 'menu'; showScreen('mode'); };
})();
