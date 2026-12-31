'use strict';
/* FRANCIS Y LOS CHUCHOS — COOPERATIVO ONLINE (hasta 5 jugadores por sala)
   Modelo: quien crea la sala (anfitrión) corre toda la simulación; el invitado manda su posición/apuntado/acciones y recibe
   "fotos" del mundo (~12 por segundo) que dibuja con interpolación. Transporte: Supabase Realtime (broadcast) por la sesión de
   la cuenta del sitio (window.TGP.sb). Para pruebas locales: localStorage.fyc_mocknet = '1' usa BroadcastChannel entre pestañas.
   Se carga después de game.js/pads.js: instala sus ganchos envolviendo funciones globales de game.js. */
var NET = { on: false, role: null, code: '', ch: null, ready: false, id: '', peer: null, peers: {}, lobby: [], started: false, actor: -1, ping: 0, predAt: 0, me: 0, applying: false,
  evq: [], evSeq: 0, evAck: 0, rxEv: 0, acts: [], actSeq: 0, rxAct: 0, ia: 0, lastRx: 0, lastTx: 0, match: '', snapN: 0, mods: null, timers: [], t0: 0, ak: 0, skin: '' };
const NET_MAX = 5, NET_SNAP_MS = 55, NET_IN_MS = 66;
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
function netUI(msg) {
  const st = $('net-status'); if (st) st.textContent = msg || '';
  const room = $('net-room'), ch = $('net-choose'); if (!room) return;
  ch.hidden = NET.on; room.hidden = !NET.on;
  if (!NET.on) return;
  $('net-code-big').textContent = NET.code;
  const L = NET.lobby, n = L.length;
  let h = ''; for (let i = 0; i < NET_MAX; i++) { const q = L[i]; h += q ? `<div class="np" style="--c:${PAD_PLAYER_COLORS[i]}"><b>J${i + 1}</b><span>${netEsc(q.av)} ${netEsc(q.name)}</span><em>${i === 0 ? 'ANFITRIÓN' : ''}${i === NET.me ? (i ? 'VOS' : ' · VOS') : ''}</em></div>` : `<div class="np empty"><b>J${i + 1}</b><span>libre</span></div>`; }
  $('net-players').innerHTML = h;
  $('net-who').textContent = (NET.role === 'host' ? (n < 2 ? 'Pasale el código a tus compañeros y esperá a que entren…' : (n >= NET_MAX ? 'Sala completa: ' + n + ' jugadores.' : 'Podés empezar ya con ' + n + ' o esperar hasta ' + NET_MAX + ' jugadores.')) : 'En sala · ' + n + ' / ' + NET_MAX + ' jugadores') + (n >= 3 ? ' Con 3 o más hay un 50% más de enemigos.' : '');
  const bl = $('b-net-levels'); bl.hidden = !(NET.role === 'host' && n >= 2); bl.textContent = 'ELEGIR NIVEL Y EMPEZAR (' + n + ')';
  $('net-guest-wait').hidden = !(NET.role === 'guest' && NET.peer);
}
function netNeedAccount() {
  if (netAccount()) return false;
  showScreen('online'); netUI(window.TGP && TGP.enabled ? 'Para jugar online tenés que ingresar con tu cuenta en la página principal.' : 'El modo online funciona desde el sitio TGPONELE ONDA, con tu cuenta.'); return true;
}
// en online el menú de ESC no pausa la partida: se abre encima y tu perro queda quieto mientras está abierto
const netUiBlocked = () => NET.on && state === 'play' && !!document.querySelector('.screen.show');
function netToggleMenu() { if (document.querySelector('.screen.show')) hideScreens(); else { returnTo = 'pause'; showScreen('pause'); } }
function netNewCode() { let s = ''; for (let i = 0; i < 4; i++) s += CODE_CH[Math.random() * CODE_CH.length | 0]; return s; }
function netStart(role, code) {
  netLeave(true);
  const acc = netAccount(); if (!acc) return netUI('Ingresá con tu cuenta para jugar online.');
  NET.on = true; NET.role = role; NET.code = code; NET.me = role === 'host' ? 0 : 1; NET.ready = false; NET.id = Math.random().toString(36).slice(2, 10);
  NET.peer = null; NET.peers = {}; NET.lobby = []; NET.started = false; NET.inLevel = false; NET.me = role === 'host' ? 0 : -1; NET.evq = []; NET.evSeq = 0; NET.evAck = 0; NET.rxEv = 0; NET.acts = []; NET.actSeq = 0; NET.rxAct = 0; NET.ia = 0;
  NET.lastRx = Date.now(); NET.lastTx = 0; NET.t0 = Date.now(); NET.match = ''; NET.skin = curSkin();
  NET.ch = netOpen(code, netOnMsg, st => {
    if (!NET.on) return;
    if (st === 'SUBSCRIBED') { NET.ready = true; if (role === 'host') { const a = netAccount(); NET.lobby = [{ id: NET.id, name: a.username, av: a.avatar, skin: NET.skin }]; netUI('Sala creada.'); } else { netUI('Buscando la sala ' + code + '…'); netHello(); } }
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
const netOthers = () => NET.lobby.filter((q, i) => i !== NET.me);
function netLobbySend(to) { netSend({ t: 'lobby', L: NET.lobby, to: to || null, st: NET.started ? 1 : 0 }); }
function netPeers() { NET.peer = Object.keys(NET.peers)[0] || null; }
const netMyCtl = () => padPlayersSave().find(k => k && padAvailable(k)) || 'kb';
function netSlots() {
  const my = netMyCtl();
  return NET.lobby.map((q, i) => ({ slot: i, key: i === NET.me ? my : 'net', name: q.name, skin: q.skin || '' }));
}
// eventos confiables del anfitrión → invitados (se reenvían hasta que todos confirman)
function netEvent(e) { if (!NET.on || NET.role !== 'host' || !NET.peer) return; NET.evq.push([++NET.evSeq].concat(e)); if (NET.evq.length > 400) NET.evq.shift(); }
// acciones confiables del invitado → anfitrión
const NET_ACTS = ['attack', 'pickup', 'bark', 'throw', 'restart', 'spell', 'spellnext', 'fishcall', 'fishparty', 'cannon'];
function netAct(acts) { const a = acts.filter(x => NET_ACTS.includes(x)); if (acts.includes('mute')) dispatch(null, ['mute']); if (a.length) { if (a.includes('attack') && state === 'play') netPredictAttack(); NET.acts.push([++NET.actSeq, a]); } }
function netReq(r) { NET.acts.push([++NET.actSeq, ['@' + r[0]].concat(r.slice(1))]); }
// predicción local del ataque propio: suena y se ve al instante (el anfitrión confirma el golpe real)
const NET_ATK_SFX = ['swing', 'pistol', 'shotgun', 'smg', 'throw', 'rifle', 'uzi'];
function netPredictAttack() {
  const me = players[NET.me]; if (!me || me.dead || me.cd > 0) return;
  const wk = me.weapon ? me.weapon.k : 'fists', def = W[wk]; if (!def) return;
  if (def.grenade) { if (!me.weapon || me.weapon.ammo <= 0) return; sfx('throw'); me.cd = def.cd; }
  else if (def.gun) { if (!me.weapon || me.weapon.ammo <= 0) return; sfx(def.sfx || (wk === 'rifle' ? 'shotgun' : wk)); me.cd = def.cd; me.flash = .06; const mx = me.x + Math.cos(me.ang) * (def.len + 8), my = me.y + Math.sin(me.ang) * (def.len + 8); bullets.push({ x: mx, y: my, px: mx, py: my, vx: Math.cos(me.ang) * def.speed, vy: Math.sin(me.ang) * def.speed, owner: 'p', col: def.col, life: .1, pred: 1 }); }
  else { sfx('swing'); me.cd = def.cd; me.swing = def.sw || .16; me.swingDur = me.swing; me.swingAng = me.ang; }
  NET.predAt = performance.now();
}

/* ---------- mensajes ---------- */
function netOnMsg(m) {
  if (!NET.on || !m || m.id === NET.id) return;
  if (NET.role === 'host') {
    if (m.t === 'hello') {
      let pr = NET.peers[m.id];
      if (!pr) {
        const free = NET.started ? NET.lobby.findIndex(q => q.gone) : -1;
        if (NET.lobby.length >= NET_MAX && free < 0) { netSend({ t: 'full', to: m.id, why: 'La sala ' + NET.code + ' ya está llena.' }); return; }
        pr = NET.peers[m.id] = { id: m.id, rxAct: 0, ea: 0, last: Date.now() };
        const ent = { id: m.id, name: String(m.name || '?').slice(0, 20), av: String(m.av || '').slice(0, 8), skin: String(m.skin || '').slice(0, 20) };
        let slot; if (free >= 0) { NET.lobby[free] = ent; slot = free; } else { NET.lobby.push(ent); slot = NET.lobby.length - 1; }
        netPeers(); netUI('¡Entró ' + ent.name + '!');
        if (NET.started && lvl) netHostAddPlayer(slot);
      }
      pr.last = Date.now(); netLobbySend();
      if (NET.started && lvl && !pr.joined) { pr.joined = true; netSend({ t: 'join', to: m.id, lvl: lvlIdx, mods: NET.mods || [], match: NET.match, ev: NET.evSeq }); }
      return;
    }
    const pr = NET.peers[m.id]; if (!pr) return; pr.last = Date.now();
    if (m.t === 'bye') return netPeerGone(m.id);
    if (m.t === 'in') netHostIn(m, pr);
    return;
  }
  // invitado
  if (m.t === 'full' && m.to === NET.id) return netLeave(false, m.why || 'No se pudo entrar a la sala.');
  if (NET.peer && m.id !== NET.peer) return;
  if (m.t === 'lobby' || m.t === 's') NET.lastRx = Date.now();
  if (m.t === 'lobby') {
    const i = (m.L || []).findIndex(q => q.id === NET.id); if (i < 0) return;
    NET.peer = m.id; NET.lobby = m.L; NET.me = i; NET.started = !!m.st; netUI('');
    if (NET.inLevel && lvl && m.L.length >= players.length) m.L.forEach((q, k) => {
      let p = players[k];
      if (!p) { p = players[k] = mkPlayer({ slot: k, key: k === NET.me ? netMyCtl() : 'net', name: q.name, skin: q.skin || '' }, 0, 0, null); }
      else { p.name = q.gone ? q.name + ' (salió)' : q.name; p.skin = q.skin || ''; } p.gone = !!q.gone;
    });
    return;
  }
  if (m.t === 'join' && m.to === NET.id) {
    NET.rxEv = m.ev | 0; NET.started = true; NET.mods = (m.mods || []).slice(); NET.match = m.match;
    NET.applying = true; try { startLevel(m.lvl); beginPlay(); } finally { NET.applying = false; } NET.inLevel = true; return;
  }
  if (m.t === 'bye') { const n = (NET.lobby[0] || {}).name || 'El anfitrión'; NET.peer = null; netLeave(false, n + ' cerró la sala.'); return; }
  if (m.t === 's' && NET.peer) netGuestSnap(m);
}
// entra alguien con la partida en curso: se suma (o reemplaza a quien se fue) cerca de un compañero vivo
function netHostAddPlayer(slot) {
  const e = NET.lobby[slot], live = aliveP()[0] || players[0];
  const np = mkPlayer({ slot, key: 'net', name: e.name, skin: e.skin || '' }, live.x + 8, live.y, null); resolve(np); players[slot] = np;
  pops.push({ x: np.x, y: np.y - 16, t: 1.6, txt: e.name + ' ENTRÓ', c: PAD_PLAYER_COLORS[slot] }); sfx('pickup');
}
function netPeerGone(id) {
  const pr = NET.peers[id]; if (!pr) return; const i = NET.lobby.findIndex(q => q.id === id), name = i >= 0 ? NET.lobby[i].name : '?';
  delete NET.peers[id]; netPeers();
  if (!NET.started) { if (i >= 0) NET.lobby.splice(i, 1); netLobbySend(); netUI(name + ' salió de la sala.'); return; }
  if (i >= 0) NET.lobby[i].gone = 1; netLobbySend();
  const p = players[i]; if (p) { p.dead = true; p.gone = true; p.name = name + ' (salió)'; }
  if (!NET.peer) netLeave(false, 'Todos los demás salieron de la partida.');
}
function netTick() {
  if (!NET.on || !NET.ready) return; const now = Date.now();
  if (NET.role === 'guest') {
    if (!NET.peer) { if (now - NET.t0 > 8000) netLeave(false, 'No encontramos la sala ' + NET.code + '.'); else if (now - NET.lastTx > 700) netHello(); return; }
    if (now - NET.lastRx > 12000) { netLeave(false, 'Se perdió la conexión con la sala.'); return; }
    netGuestSend(now); return;
  }
  for (const id of Object.keys(NET.peers)) if (now - NET.peers[id].last > 12000) netPeerGone(id);
  if (!NET.peer) return;
  if (!NET.started && now - (NET.lobbyTx || 0) > 1000) { NET.lobbyTx = now; netLobbySend(); }
  netHostSend(now);
}

/* =================== ANFITRIÓN =================== */
function netHostIn(m, pr) {
  const slot = NET.lobby.findIndex(q => q.id === m.id), g = players[slot]; pr.ea = m.ea | 0; pr.pg = m.pg;
  if (g && m.p) g.net = Object.assign(g.net || { h: {} }, m.p, { h: m.p.h || {} });
  for (const [seq, acts] of (m.a || [])) {
    if (seq <= pr.rxAct) continue; pr.rxAct = seq;
    if (acts[0] && acts[0][0] === '@') { netHostReq(acts); continue; }
    if (state === 'play' && g && !g.dead) { NET.actor = slot; try { withP(g, dispatch, null, acts); } finally { NET.actor = -1; } } else if (acts.includes('restart')) dispatch(null, ['restart']);
  }
  const mn = Math.min(...Object.values(NET.peers).map(q => q.ea)); NET.evq = NET.evq.filter(e => e[0] > mn);
}
function netHostReq(a) {
  const k = a[0].slice(1);
  if (k === 'start') { const id = a[1]; if (id != null && getLevel(id)) { NET.applying = false; initAudio(); startLevel(id); } }
  else if (k === 'respawn' && state === 'dead') respawn();
}
function netHostSend(now) {
  if (now - NET.lastTx < NET_SNAP_MS && !(NET.evq.length && now - NET.lastTx > 30)) return;
  const ia = {}, pe = {}; for (const id in NET.peers) { ia[id] = NET.peers[id].rxAct; if (NET.peers[id].pg) pe[id] = NET.peers[id].pg; }
  const msg = { t: 's', ev: NET.evq.slice(-60), ia, pe, n: ++NET.snapN };
  if (lvl && (state === 'play' || state === 'dead')) msg.s = netBuildSnap();
  else if (!NET.evq.length && now - NET.lastTx < 800) return;
  netSend(msg);
}
function netBuildSnap() {
  const r = netR, W0 = floors[curFloor];
  const s = { st: state, fl: curFloor, sc: score, k: kills, tt: total, cb: combo, mc: maxCombo, cl: cleared ? 1 : 0, ck: r(clock), sh: r(shake), ms: msgT > 0 ? 1 : 0 };
  s.P = players.map(p => [r(p.x), r(p.y), r(p.ang), r(p.walk), p.dead ? 1 : 0, p.weapon ? p.weapon.k : '', p.weapon ? p.weapon.ammo : 0, r(p.swing), r(p.swingDur), r(p.swingAng), r(p.flash), Math.round(p.mana || 0), p.tps, r(p.rev), r(p.cd), r(Math.min(p.idle, 30))]);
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
    f: MR.fish.map(f => [r(f.x), r(f.y), r(f.vx || 0), r(f.dashT || 0), r(f.chg || 0), r(f.sleepT || 0), f.say ? f.say.t : '', f.say ? f.say.l : 0, f.st || 0]),
    fx: MR.fx.map(x => Object.assign({}, x, { t: r(x.t) })) };
  if (NET.snapN % 24 === 1) s.FS = MR.fish.map(f => f.spec);
  return s;
}

/* =================== INVITADO =================== */
function netGuestSend(now) {
  if (now - NET.lastTx < NET_IN_MS) return;
  const me = players[NET.me]; if (!me) return;
  const p = withP(me, () => { const ap = aimPt(); return { x: netR(me.x), y: netR(me.y), ang: netR(me.ang), walk: netR(me.walk), ax: netR(ap.x), ay: netR(ap.y), ak: me.tps, h: { attack: isAct('attack') ? 1 : 0, run: isAct('run') ? 1 : 0 } }; });
  const key = p.x + ',' + p.y + ',' + p.ang + ',' + p.h.attack + ',' + p.ak;
  if (key === NET.lastKey && !NET.acts.length && now - NET.lastTx < 260) return; NET.lastKey = key;
  netSend({ t: 'in', p, a: NET.acts.slice(-40), ea: NET.rxEv, pg: now });
}
function netGuestSnap(m) {
  const ia = (m.ia || {})[NET.id]; if (ia != null) NET.acts = NET.acts.filter(a => a[0] > ia);
  const pg = (m.pe || {})[NET.id]; if (pg) { const rtt = Date.now() - pg; if (rtt >= 0 && rtt < 5000) NET.ping = NET.ping ? NET.ping * .8 + rtt * .2 : rtt; netPing(); }
  for (const e of (m.ev || [])) { if (e[0] <= NET.rxEv) continue; NET.rxEv = e[0]; netGuestEvent(e.slice(1)); }
  if (m.s) netApplySnap(m.s);
}
function netPing() { let el = $('net-ping'); if (!el) { el = document.createElement('div'); el.id = 'net-ping'; el.style.cssText = 'position:fixed;right:12px;bottom:8px;z-index:5;font:8px "Press Start 2P",monospace;color:#9dff3a;text-shadow:1px 1px #000;pointer-events:none'; document.body.appendChild(el); } const ms = Math.round(NET.ping); el.style.color = ms < 90 ? '#9dff3a' : ms < 180 ? '#ffe14d' : '#ff5a5a'; el.textContent = ms + ' ms'; el.hidden = false; }
function netGuestEvent(e) {
  NET.applying = true;
  try {
    const k = e[0];
    if (k === 'start') { NET.inLevel = true; NET.match = e[3]; NET.mods = e[2].slice(); NET.pendingLvl = e[1]; startLevel(e[1]); }
    else if (k === 'play') { beginPlay(); }
    else if (k === 'sfx') { if (e[2] === NET.me && performance.now() - NET.predAt < 450 && NET_ATK_SFX.includes(e[1])) return; sfx(e[1]); }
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
// objetivo de interpolación con velocidad estimada entre fotos: se extrapola un poco para tapar el retraso de la foto
function netTarget(o, x, y) {
  const now = performance.now();
  if (o.tx !== undefined) { const d = (now - o.tt) / 1000; if (d > .01 && d < .5 && Math.hypot(x - o.tx, y - o.ty) < 40) { o.nvx = (x - o.tx) / d; o.nvy = (y - o.ty) / d; } else o.nvx = o.nvy = 0; }
  o.tx = x; o.ty = y; o.tt = now;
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
    else { if (p.tx === undefined || Math.hypot(p.x - a[0], p.y - a[1]) > 60) { p.x = a[0]; p.y = a[1]; p.tx = undefined; } netTarget(p, a[0], a[1]); p.ang = a[2]; p.walk = a[3]; }
    p.dead = !!a[4]; p.weapon = a[5] ? { k: a[5], ammo: a[6] } : null; p.swing = a[7]; p.swingDur = a[8] || .15; p.swingAng = a[9]; p.flash = a[10]; p.mana = a[11]; p.rev = a[13]; p.cd = a[14]; p.idle = a[15] || 0;
  });
  while (enemies.length > s.E.length) enemies.pop();
  s.E.forEach((a, i) => {
    let e = enemies[i]; if (!e || e.c !== a[17]) { e = mkEnemy(a[0], a[1], a[17]); enemies[i] = e; e.tx = undefined; }
    if (e.tx === undefined || Math.hypot(e.x - a[0], e.y - a[1]) > 50) { e.x = a[0]; e.y = a[1]; e.tx = undefined; } netTarget(e, a[0], a[1]);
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
  M.f.forEach((a, i) => { const f = MR.fish[i]; if (!f) return; if (f.tx === undefined) { f.x = a[0]; f.y = a[1]; } netTarget(f, a[0], a[1]); f.vx = a[2]; f.dashT = a[3]; f.chg = a[4]; f.sleepT = a[5]; f.say = a[6] ? { t: a[6], l: a[7] } : null; f.st = a[8] || 0; });
  if (s.st === 'dead' && state === 'play') netGuestEvent(['dead']);
}
// con 3 o más jugadores: 50% más de enemigos (copias de los existentes, sin jefes)
function netScale() {
  floors.forEach((f, fi) => {
    const base = f.enemies.filter(e => !e.t.boss && !e.t.sr && !e.t.mb); if (!base.length) return;
    const extra = Math.round(f.enemies.length * .5), add = [];
    for (let i = 0; i < extra; i++) {
      const src = base[(i * 7 + 3) % base.length]; let x = src.x, y = src.y;
      for (let k = 0; k < 20; k++) { const a = rand(0, 6.28), d = rand(14, 40), nx = src.x + Math.cos(a) * d, ny = src.y + Math.sin(a) * d; if (freeSpot(nx, ny, 9)) { x = nx; y = ny; break; } }
      const e = mkEnemy(x, y, src.c); e.wx = x; e.wy = y; add.push(e);
    }
    f.enemies.push(...add); total += add.length;
  });
}
// por cuadro en el invitado: movimiento propio + interpolación de lo demás
function netGuestUpdate(dt) {
  const me = players[NET.me]; if (!me) return;
  if (!me.dead) {
    withP(me, playerMove, dt);
    me.x = clamp(me.x, cam.x + 10, cam.x + VW - 10); me.y = clamp(me.y, cam.y + 10, cam.y + VH - 10); resolve(me);
  }
  me.swing = Math.max(0, me.swing - dt);
  const k = Math.min(1, dt * 18), nowT = performance.now(), lerp = o => { if (o.tx !== undefined) { const a = Math.min(.12, (nowT - o.tt) / 1000), tx = o.tx + (o.nvx || 0) * a, ty = o.ty + (o.nvy || 0) * a; o.x += (tx - o.x) * k; o.y += (ty - o.y) * k; } };
  players.forEach((p, i) => { if (i !== NET.me) lerp(p); }); enemies.forEach(lerp); MR.fish.forEach(lerp);
  for (const b of bullets) { b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; }
  for (const gr of grenades) gr.t -= dt;
  for (const x of expl) x.t -= dt; for (let i = expl.length - 1; i >= 0; i--) if (expl[i].t <= 0) expl.splice(i, 1);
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
  const o = netOthers(); if (!o.length) return;
  TGP.submitScore('francis-y-los-chuchos', 'c:' + key, r.fin, { partner: o[0].name, pav: o[0].av, others: o.slice(1).map(q => ({ n: q.name, a: q.av })), team: NET.lobby.map(q => ({ n: q.name, a: q.av })), match: NET.match });
}

/* ---------- ganchos sobre game.js ---------- */
(function () {
  const _sfx = sfx; sfx = function (k) { if (NET.on && NET.role === 'host' && NET.peer && !NET.applying) netEvent(['sfx', k, NET.actor]); return _sfx.apply(this, arguments); };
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
      if (NET.lobby.some(q => q.gone)) NET.lobby = NET.lobby.filter(q => !q.gone);
      NET.started = true; NET.inLevel = true; netLobbySend();
      NET.match = NET.code + '-' + Date.now().toString(36); NET.evq = [];
      NET.mods = (save.mods || []).slice(); netEvent(['start', i, NET.mods, NET.match]);
    }
    const rv = _startLevel.apply(this, arguments);
    if (NET.on && NET.role === 'host' && players.length >= 3) netScale();
    return rv;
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
  const _show2 = showScreen; showScreen = function (id) {
    _show2.apply(this, arguments);
    if (id === 'pause') { const on = NET.on; $('b-restart').style.display = on ? 'none' : ''; $('b-quit').textContent = on ? 'ABANDONAR PARTIDA' : 'SALIR AL MENÚ'; }
  };
  $('b-resume').onclick = () => { if (NET.on) hideScreens(); else beginPlay(); };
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
