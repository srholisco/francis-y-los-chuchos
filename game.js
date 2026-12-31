'use strict';
/* FRANCIS Y LOS CHUCHOS — motor del juego (top-down, estilo Hotline Miami) */
const TS = 24;
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
let VW = 700, VH = 400, SCALE = 2;
function resize() {
  const vw = typeof touchView === 'function' ? touchView() : { w: innerWidth, h: innerHeight }; // en el celular vertical se gira todo (touch.js)
  SCALE = vw.h / 400; VH = 400; VW = Math.ceil(vw.w / SCALE);
  canvas.width = VW; canvas.height = VH; ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const turnToward = (a, b, m) => { const d = angDiff(b, a); return a + clamp(d, -m, m); };

/* ---------- guardado ---------- */
const SKINS = [
  { id: 'clasica', name: 'Francis', price: 0, desc: 'La perrita de siempre.' },
  { id: 'collar', name: 'Collar Rojo', price: 40, desc: 'Para salir a pasear (y a matar).' },
  { id: 'buzo', name: 'Buzo Verde', price: 100, desc: 'El buzo de los días fríos.' },
];
const ACTIONS = [
  { id: 'up', name: 'Mover arriba', short: 'ARRIBA', color: '#19e3ff', def: 'KeyW' },
  { id: 'down', name: 'Mover abajo', short: 'ABAJO', color: '#19e3ff', def: 'KeyS' },
  { id: 'left', name: 'Mover izquierda', short: 'IZQ.', color: '#19e3ff', def: 'KeyA' },
  { id: 'right', name: 'Mover derecha', short: 'DER.', color: '#19e3ff', def: 'KeyD' },
  { id: 'run', name: 'Correr (mantener)', short: 'CORRER', color: '#9dff3a', def: 'ShiftLeft' },
  { id: 'attack', name: 'Atacar / disparar', short: 'ATACAR', color: '#ff2d95', def: 'Mouse0' },
  { id: 'throw', name: 'Arrojar arma', short: 'ARROJ.', color: '#ffe14d', def: 'Mouse2' },
  { id: 'pickup', name: 'Recoger / cambiar arma', short: 'RECOG.', color: '#ff9a3c', def: 'KeyE' },
  { id: 'bark', name: 'Ladrar', short: 'LADRAR', color: '#ff6ad5', def: 'KeyF' },
  { id: 'restart', name: 'Reiniciar nivel', short: 'REINIC.', color: '#c08bff', def: 'KeyR' },
  { id: 'pause', name: 'Pausa', short: 'PAUSA', color: '#f4f0e6', def: 'Escape' },
  { id: 'mute', name: 'Silenciar audio', short: 'MUTE', color: '#8a8a99', def: 'KeyM' },
];
ACTIONS.push(...MOD_ACTIONS);
const defaultKeys = () => { const k = {}; ACTIONS.forEach(a => k[a.id] = [a.def, null]); return k; };
let save = { bones: 0, owned: ['clasica'], skin: 'clasica', mods: [], unlocked: 1, best: {}, keys: defaultKeys(), settings: { music: 100, sfx: 100 } };
try { const s = JSON.parse(localStorage.getItem('fyc_save')); if (s) save = Object.assign(save, s); } catch (e) {}
{ const k = defaultKeys(); ACTIONS.forEach(a => { const v = save.keys && save.keys[a.id]; if (Array.isArray(v)) k[a.id] = [v[0] || null, v[1] || null]; }); save.keys = k; save.settings = Object.assign({ music: 100, sfx: 100, genre: 'francis', bpm: 124, key: 0, mode: 'minor', dens: 1, seed: 1, userPresets: [], prog: -1, eq: [0, 0, 0, 0, 0] }, save.settings); if (!Array.isArray(save.settings.userPresets)) save.settings.userPresets = [];
if (!save.settings.densV2) { save.settings.dens = save.settings.dens * 2 + 1; save.settings.densV2 = true; save.settings.userPresets.forEach(p => { if (p && p.v !== 2) { p.dens = (+p.dens || 0) * 2 + 1; p.v = 2; } }); }
save.settings.dens = Math.max(0, Math.min(6, Math.round(+save.settings.dens) || 0));
if (!Array.isArray(save.settings.eq) || save.settings.eq.length !== 5) save.settings.eq = [0, 0, 0, 0, 0]; save.settings.eq = save.settings.eq.map(v => Number.isFinite(+v) ? Math.max(-12, Math.min(12, Math.round(+v))) : 0); }
if (!Array.isArray(save.mods)) save.mods = []; save.mods = save.mods.filter(m => MOD_ORDER.includes(m));
const persist = () => { try { localStorage.setItem('fyc_save', JSON.stringify(save)); } catch (e) {} };

/* ---------- armas ---------- */
const W = {
  fists:   { name: 'PATAS', melee: true, range: 19, arc: 1.8, cd: .38, stun: true, len: 0 },
  bat:     { name: 'BATE', melee: true, range: 27, arc: 2.3, cd: .5, dmg: 3, len: 20 },
  knife:   { name: 'CUCHILLO', melee: true, range: 19, arc: 1.6, cd: .27, dmg: 3, len: 14 },
  pipe:    { name: 'CAÑO', melee: true, range: 25, arc: 2.1, cd: .42, dmg: 3, len: 20 },
  pistol:  { name: 'PISTOLA', gun: true, ammo: 12, cd: .3, spread: .04, pellets: 1, speed: 330, life: 1.3, noise: 300, len: 11 },
  shotgun: { name: 'ESCOPETA', gun: true, ammo: 6, cd: .8, spread: .3, pellets: 6, speed: 300, life: .5, noise: 340, kick: 3, len: 24 },
  smg:     { name: 'SUBFUSIL', gun: true, ammo: 30, cd: .085, spread: .13, pellets: 1, speed: 350, life: 1.1, auto: true, noise: 320, len: 15 },
  rifle:   { name: 'RIFLE', gun: true, ammo: 5, cd: .9, spread: .01, pellets: 1, speed: 560, life: 1.6, noise: 360, kick: 2, pierce: true, len: 27 },
  machete: { name: 'MACHETE', melee: true, range: 30, arc: 2.7, cd: .45, dmg: 4, len: 22 },
  grenade: { name: 'GRANADAS', grenade: true, ammo: 3, cd: .7, noise: 120, len: 7 },
  fangs:   { name: 'COLMILLOS', melee: true, range: 14, arc: 1.6, cd: .5, nodrop: true, len: 0 },
};
SKINS.push(...MODSKINS.map(s => ({ id: s.id, name: s.name, price: s.price, desc: s.desc, mod: s.mod })));
const PICK = { b: 'bat', k: 'knife', i: 'pipe', p: 'pistol', s: 'shotgun', m: 'smg', r: 'rifle', h: 'machete', g: 'grenade' };
const ETYPE = {
  E: { w: 'bat', hp: 1, spd: 78, fur: '#a2703d', fur2: '#6e4a2a' },
  K: { w: 'knife', hp: 1, spd: 90, fur: '#8a8f99', fur2: '#5a5f69' },
  G: { w: 'pistol', hp: 1, spd: 66, fur: '#b58354', fur2: '#7d5632' },
  S: { w: 'shotgun', hp: 1, spd: 62, fur: '#6f7d96', fur2: '#46506a' },
  M: { w: 'smg', hp: 1, spd: 64, fur: '#9a5a4a', fur2: '#6a3a30' },
  B: { w: 'smg', hp: 14, spd: 60, fur: '#3d3a46', fur2: '#25232c', boss: true },
  R: { w: 'rifle', hp: 1, spd: 58, fur: '#5f6b57', fur2: '#3b4536' },
  H: { w: 'machete', hp: 1, spd: 88, fur: '#8a5a44', fur2: '#5c3a2c' },
  C: { w: 'fangs', hp: 1, spd: 128, small: true, wind: .16, reach: 16, fur: '#7e7a82', fur2: '#55525a' },
  Z: { w: 'smg', hp: 36, spd: 62, boss: true, sr: true, fur: '#2d2a35', fur2: '#1c1a22' },
};
Object.assign(W, MODW); Object.assign(PICK, MODPICK); Object.assign(ETYPE, MODETYPE);
const STAGES = ['ESTADIO 1 — LOS PITBULLS', 'ESTADIO 2 — LOS DÓBERMAN'];

/* ---------- audio ---------- */
let AC = null, master = null, musicGain = null, sfxGain = null, muted = false, noiseBuf = null, musicStep = 0, musicNext = 0, musicTimer = null, musicRoot = 0, clearMode = false, clearAt = 0, clearWant = false;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = muted ? 0 : .5; master.connect(AC.destination);
    musicGain = AC.createGain(); musicGain.gain.value = save.settings.music / 100;
    eqF = EQ_BANDS.map((b, i) => { const f = AC.createBiquadFilter(); f.type = b.t; f.frequency.value = b.f; if (b.t === 'peaking') f.Q.value = 1; f.gain.value = save.settings.eq[i]; return f; });
    musicGain.connect(eqF[0]); eqF.forEach((f, i) => f.connect(eqF[i + 1] || master));
    sfxGain = AC.createGain(); sfxGain.gain.value = save.settings.sfx / 100; sfxGain.connect(master);
    pmus = AC.createGain(); pmus.gain.value = .6; pmus.connect(musicGain);
    distCurve = new Float32Array(256); for (let i = 0; i < 256; i++) distCurve[i] = Math.tanh((i / 128 - 1) * 4);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 1, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    genMusic(); musicNext = AC.currentTime + .1; musicStep = 0; musicTimer = setInterval(musicTick, 25);
  } catch (e) { AC = null; }
}
function tone(f, t, dur, type, vol, slide, dest) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + .02);
}
function noise(t, dur, vol, freq, dest) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 2000;
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || sfxGain); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
/* al subirse al auto: portazo, burro de arranque, el motor agarra, ralentí, aceleración y se va */
function chug(t, dur, f0, f1, rate, vol) {
  const o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
  l.type = 'square'; l.frequency.value = rate; g.gain.value = vol * .5; lg.gain.value = vol * .5; l.connect(lg); lg.connect(g.gain); f.type = 'lowpass'; f.frequency.value = 520; o.connect(f); f.connect(g); g.connect(sfxGain);
  o.start(t); l.start(t); o.stop(t + dur); l.stop(t + dur);
}
function carStart(t) {
  noise(t, .1, .35, 240); tone(120, t, .12, 'sine', .45, 45); tone(75, t + .06, .06, 'square', .1, 45); // portazo
  chug(t + .28, .5, 150, 185, 11, .16); chug(t + .28, .5, 52, 62, 11, .22); // burro de arranque
  const e = t + .8, o1 = AC.createOscillator(), o2 = AC.createOscillator(), lf = AC.createOscillator(), lg = AC.createGain(), g = AC.createGain(), f = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(), ws = AC.createWaveShaper(), ns = AC.createBufferSource(), nf = AC.createBiquadFilter(), ng = AC.createGain();
  o1.type = 'sawtooth'; o2.type = 'sawtooth'; o2.detune.value = 1200 + 9;
  for (const o of [o1, o2]) { o.frequency.setValueAtTime(26, e); o.frequency.exponentialRampToValueAtTime(62, e + .13); o.frequency.exponentialRampToValueAtTime(31, e + .5); o.frequency.setValueAtTime(31, e + .75); o.frequency.exponentialRampToValueAtTime(96, e + 1.3); o.frequency.exponentialRampToValueAtTime(132, e + 1.75); o.frequency.exponentialRampToValueAtTime(150, e + 2.2); o.frequency.exponentialRampToValueAtTime(96, e + 3); }
  f.type = 'lowpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(320, e); f.frequency.linearRampToValueAtTime(520, e + .13); f.frequency.linearRampToValueAtTime(380, e + .5); f.frequency.exponentialRampToValueAtTime(1500, e + 1.3); f.frequency.exponentialRampToValueAtTime(800, e + 1.9); f.frequency.exponentialRampToValueAtTime(240, e + 3);
  f2.type = 'peaking'; f2.frequency.value = 180; f2.Q.value = 1.2; f2.gain.value = 7; ws.curve = distCurve;
  g.gain.setValueAtTime(.0001, e); g.gain.linearRampToValueAtTime(.3, e + .05); g.gain.linearRampToValueAtTime(.2, e + .5); g.gain.setValueAtTime(.2, e + .75); g.gain.linearRampToValueAtTime(.34, e + 1.3); g.gain.linearRampToValueAtTime(.3, e + 1.7); g.gain.linearRampToValueAtTime(.2, e + 2.2); g.gain.linearRampToValueAtTime(.05, e + 2.9); g.gain.exponentialRampToValueAtTime(.0001, e + 3);
  lf.frequency.setValueAtTime(7, e); lf.frequency.linearRampToValueAtTime(9, e + .75); lg.gain.setValueAtTime(.1, e); lg.gain.linearRampToValueAtTime(.04, e + .75); lg.gain.linearRampToValueAtTime(0, e + 1.3); lf.connect(lg); lg.connect(g.gain);
  ns.buffer = noiseBuf; ns.loop = true; nf.type = 'lowpass'; nf.frequency.value = 400; ng.gain.setValueAtTime(.0001, e); ng.gain.linearRampToValueAtTime(.07, e + .1); ng.gain.setValueAtTime(.05, e + .75); ng.gain.linearRampToValueAtTime(.14, e + 1.3); ng.gain.linearRampToValueAtTime(.1, e + 2.2); ng.gain.linearRampToValueAtTime(.03, e + 2.9); ng.gain.exponentialRampToValueAtTime(.0001, e + 3); ns.connect(nf); nf.connect(ng); ng.connect(sfxGain);
  o1.connect(f); o2.connect(f); f.connect(f2); f2.connect(ws); ws.connect(g); g.connect(sfxGain);
  noise(e - .02, .2, .3, 420);
  for (const x of [o1, o2, lf, ns]) { x.start(e); x.stop(e + 3.1); }
}
function sfx(k) {
  if (!AC || muted) return; const t = AC.currentTime;
  try {
    if (k === 'car') { carStart(t); return; }
    if (k === 'pistol') { noise(t, .12, .5, 1800); tone(220, t, .12, 'square', .25, 50); }
    else if (k === 'shotgun') { noise(t, .3, .8, 900); tone(120, t, .25, 'sawtooth', .35, 40); }
    else if (k === 'smg') { noise(t, .07, .35, 2600); tone(260, t, .06, 'square', .15, 90); }
    else if (k === 'swing') noise(t, .1, .25, 3500);
    else if (k === 'hit') { noise(t, .08, .5, 500); tone(140, t, .12, 'triangle', .45, 50); }
    else if (k === 'kill') { noise(t, .18, .6, 700); tone(90, t, .22, 'sawtooth', .35, 35); }
    else if (k.startsWith('bark')) barkSfx(+k.slice(4));
    else if (k === 'pickup') { tone(660, t, .06, 'square', .15); tone(990, t + .06, .08, 'square', .15); }
    else if (k === 'throw') { noise(t, .15, .25, 2500); tone(500, t, .15, 'triangle', .1, 200); }
    else if (k === 'empty') tone(180, t, .04, 'square', .15);
    else if (k === 'die') { tone(300, t, .6, 'sawtooth', .4, 30); noise(t, .4, .6, 600); }
    else if (k === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .1, .25, 'square', .2)); }
    else modSfx(k, t);
  } catch (e) {}
}
function barkSfx(i) { // 4 ladridos de schnauzer: agudos, secos y cortitos
  const t = AC.currentTime;
  const yap = (t0, f0, f1, dur, vol) => {
    const o = AC.createOscillator(), bp = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(f0 * 2.2, t0); bp.frequency.exponentialRampToValueAtTime(f1 * 2.2, t0 + dur); bp.Q.value = 2.5;
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(bp); bp.connect(g); g.connect(sfxGain); o.start(t0); o.stop(t0 + dur + .02); noise(t0, dur * .5, vol * .5, f0 * 3);
  };
  if (i === 0) yap(t, 620, 380, .16, .55);                                   // ¡guau!
  else if (i === 1) { yap(t, 760, 520, .09, .5); yap(t + .14, 820, 540, .1, .5); } // wof-wof
  else if (i === 2) yap(t, 1100, 780, .1, .45);                              // yip
  else { yap(t, 480, 300, .24, .6); yap(t + .3, 540, 330, .2, .5); }         // ruuf... ruf
}
function comboSfx(n) { const t = AC.currentTime, f = 440 * Math.pow(2, Math.min(n, 12) / 12 * 1.2); tone(f, t, .09, 'square', .14); tone(f * 1.5, t + .07, .14, 'square', .13); if (n >= 5) tone(f * 2, t + .15, .18, 'triangle', .14); }
const NOTE = n => 55 * Math.pow(2, n / 12);
let musicOn = false;
const EQ_BANDS = [{ f: 80, t: 'lowshelf', n: '80 Hz' }, { f: 320, t: 'peaking', n: '320 Hz' }, { f: 1200, t: 'peaking', n: '1,2 kHz' }, { f: 4000, t: 'peaking', n: '4 kHz' }, { f: 10000, t: 'highshelf', n: '10 kHz' }];
let eqF = null;
/* música procedural: mismo sistema de "Pan en la catacumba" + el tema original de Francis como preset */
const MAJ = [0, 2, 4, 5, 7, 9, 11], NAT = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
const GEN = {
  francis: { n: 'Francis', bpm: 124 },
  tango: { n: 'Tango', bpm: 96, min: HAR, pr: { minor: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 6, 5, 4], [0, 3, 6, 4], [0, 4, 5, 3]], major: [[0, 3, 4, 0], [0, 5, 1, 4], [0, 5, 3, 4], [0, 4, 5, 3], [0, 1, 4, 0]] }, grid: [0, 3, 6, 8, 11, 14] },
  rock: { n: 'Rock', bpm: 128, min: NAT, pr: { minor: [[0, 5, 2, 6], [0, 6, 5, 6], [0, 3, 6, 5], [0, 2, 5, 6], [0, 5, 6, 0]], major: [[0, 4, 5, 3], [0, 3, 4, 3], [0, 5, 3, 4], [0, 3, 5, 4], [0, 4, 3, 4]] }, grid: [0, 2, 4, 6, 8, 10, 12, 14] },
  jazz: { n: 'Jazz', bpm: 128, min: HAR, pr: { minor: [[1, 4, 0, 0], [1, 4, 0, 5], [0, 3, 6, 2], [1, 4, 0, 3], [0, 5, 1, 4]], major: [[1, 4, 0, 5], [1, 4, 0, 0], [0, 5, 1, 4], [2, 5, 1, 0], [0, 3, 1, 4]] }, grid: [0, 2, 4, 6, 8, 10, 12, 14] },
  vaporwave: { n: 'Vaporwave', bpm: 100, min: NAT, pr: { minor: [[0, 5, 2, 6], [0, 5, 3, 6], [0, 3, 5, 6], [0, 6, 5, 4], [0, 2, 5, 4]], major: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 5, 4], [3, 4, 2, 5], [0, 2, 3, 4]] }, grid: [0, 3, 6, 8, 10, 14] },
  hiphop: { n: 'Hip hop', bpm: 90, min: NAT, pr: { minor: [[0, 5, 2, 6], [0, 3, 5, 4], [0, 0, 5, 6], [0, 6, 5, 4], [0, 2, 3, 5]], major: [[0, 5, 3, 4], [0, 3, 5, 4], [0, 4, 5, 0], [0, 5, 1, 4], [0, 3, 0, 4]] }, grid: [0, 3, 6, 8, 10, 13] },
};
const FR_PROGS = [{ n: 'Original', p: [0, 0, 5, 3] }, { n: 'Ascendente', p: [0, 3, 5, 7] }, { n: 'Clásica', p: [0, 5, 7, 5] }, { n: 'Oscura', p: [0, 8, 3, 10] }, { n: 'Épica', p: [0, 0, 7, 5] }, { n: 'Vaivén', p: [0, 3, 0, 10] }];
const mus = { beats: [], prog: [0, 3, 4, 0], scale: NAT, root: 48, mel: new Map(), comp: [], mseed: 0 };
let pmus = null, distCurve = null;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function rng32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const dm = deg => mus.root + mus.scale[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7);
const chordN = (deg, n) => { const a = []; for (let i = 0; i < n; i++) a.push(dm(deg + 2 * i)); return a; };
function genMusic() {
  const S = save.settings, g = GEN[S.genre] || GEN.francis; if (!g.pr) return;
  const r = rng32(S.seed * 7919 + S.key * 31 + S.genre.length * 101);
  mus.scale = S.mode === 'major' ? MAJ : g.min; mus.root = 48 + S.key; const pr = g.pr[S.mode] || g.pr.minor; const pi = r(); mus.prog = pr[S.prog >= 0 && S.prog < pr.length ? S.prog : Math.floor(pi * 2)];
  mus.comp = []; for (let b = 0; b < 8; b++) { const c = []; for (const o of [2, 5, 6, 9, 10, 13]) if (r() < .42) c.push(o); mus.comp.push(c.slice(0, 3)); }
  mus.mseed = 0; genMel();
}
function genMel() {
  const S = save.settings, g = GEN[S.genre] || GEN.tango; if (!g.grid) return;
  const r = rng32(S.seed * 104729 + mus.mseed * 977 + S.key); mus.mel = new Map(); let deg = 7; const pb = clamp(.35 + (S.dens - 1) * .125, .2, .98);
  for (let bar = 0; bar < 8; bar++) {
    const ch = mus.prog[bar % 4], cts = [0, 2, 4].map(x => (ch + x) % 7);
    g.grid.forEach((st, gi) => {
      const strong = st % 8 === 0; if (r() >= pb * (strong ? 1.3 : 1)) return;
      deg = clamp(deg + [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)], 4, 13);
      if (strong || r() < .3) { let best = deg, bd = 9; for (let c = 3; c <= 14; c++) if (cts.includes(c % 7) && Math.abs(c - deg) < bd) { bd = Math.abs(c - deg); best = c; } deg = best; }
      const nxt = gi + 1 < g.grid.length ? g.grid[gi + 1] : 16; mus.mel.set(bar * 16 + st, { deg, dur: Math.max(1, (nxt - st) * (r() < .3 ? .5 : .85)) });
    });
  }
}
function pnote(t, f, d, type, v, o = {}) {
  const osc = AC.createOscillator(), g = AC.createGain(); osc.type = type; osc.frequency.setValueAtTime(f, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + d); if (o.det) osc.detune.value = o.det;
  if (o.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5.5; lg.gain.value = 14; l.connect(lg); lg.connect(osc.detune); l.start(t); l.stop(t + d + .05); }
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.atk || .008)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  if (o.lp) { const f2 = AC.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; osc.connect(f2); f2.connect(g); } else osc.connect(g);
  if (o.dist) { const ws = AC.createWaveShaper(); ws.curve = distCurve; g.connect(ws); ws.connect(pmus); } else g.connect(pmus);
  osc.start(t); osc.stop(t + d + .05);
}
function pkick(t, v, len = .18) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(pmus); o.start(t); o.stop(t + len + .02); }
function pnoise(t, d, v, type, f) { const s = AC.createBufferSource(); s.buffer = noiseBuf; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const g = AC.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl); fl.connect(g); g.connect(pmus); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
const psnare = (t, v) => { pnoise(t, .14, v, 'highpass', 1400); pnote(t, 200, .09, 'triangle', v * .5); };
const phat = (t, v, d = .04) => pnoise(t, d, v, 'highpass', 7500);
function playFrancis(n, t) { // el tema original (124 BPM), ahora con tonalidad, modo, complejidad y variación
  const S = save.settings, bar = Math.floor(n / 16) % 4, st = n % 16, mj = S.mode === 'major', mp = v => mj ? (v === 3 ? 4 : v === 10 ? 11 : v) : v;
  const roots = FR_PROGS[S.prog >= 0 && S.prog < FR_PROGS.length ? S.prog : 0].p[bar] + musicRoot + S.key;
  if (st % 4 === 0) tone(60, t, .18, 'sine', .55, 38, musicGain);
  if (st === 4 || st === 12) noise(t, .12, .22, 1800, musicGain);
  if (st % 2 === 1 ? (S.dens >= 2 || st % 4 === 3) : (S.dens >= 4)) noise(t, .04, st % 2 ? .08 : .05, 7000, musicGain);
  const bassPat = [0, 0, 12, 0, 0, 7, 0, 10, 0, 0, 12, 0, 7, 0, 5, 0], off = (S.seed - 1) % 8;
  if (st % 2 === 0 || st === 7) tone(NOTE(roots + mp(bassPat[st])), t, .16, 'sawtooth', .13, undefined, musicGain);
  const arp = [0, 3, 7, 12, 7, 3, 10, 7].map(mp);
  if (S.dens >= 2 && st % 2 === 0) tone(NOTE(roots + 24 + arp[((st / 2) + off) % 8]), t, .1, 'square', .05, undefined, musicGain);
  else if (S.dens >= 4 && st % 2 === 1) tone(NOTE(roots + 36 + arp[(((st - 1) / 2) + off + 3) % 8]), t, .07, 'square', .025, undefined, musicGain);
}
/* zona limpia: otra canción, turbia y tétrica (Si♭ menor, pads que se abren y cierran, latido grave, estática de VHS y campanitas desafinadas). Reemplaza a la música de juego hasta cambiar de nivel */
const CLR_BPM = 68;
const CLR_CH = [[46, 53, 56, 61, 65], [42, 46, 53, 58, 61], [39, 46, 51, 58, 66], [41, 48, 53, 56, 60]];
function cpad(t, m, dur, vol) {
  const g = AC.createGain(), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3.5;
  f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1300, t + dur * .55); f.frequency.exponentialRampToValueAtTime(420, t + dur + 1);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.linearRampToValueAtTime(vol * .7, t + dur); g.gain.exponentialRampToValueAtTime(.0001, t + dur + 1.3);
  for (const d of [-11, 9]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + 1.4); }
  f.connect(g); g.connect(pmus);
}
function playClear(n, t) {
  if (muted) return;
  const sd = 60 / CLR_BPM / 4, pos = n % 16, bar = Math.floor(n / 16), ch = CLR_CH[bar % 4].slice();
  if (bar % 8 === 7) ch[4] = 59; // cada tanto un Si natural contra el Si♭: roce feo
  if (pos === 0) { ch.forEach(m => cpad(t, m, sd * 16, .028)); pnoise(t, 2.4, .022, 'bandpass', 2500); }
  if (n % 32 === 0) { pnote(t, mtof(34), sd * 32, 'sine', .2, { atk: 1.5 }); pnote(t, mtof(46), sd * 32, 'triangle', .05, { atk: 2, lp: 300, det: 7 }); }
  if (pos === 0) pkick(t, .5, .24); if (pos === 3) pkick(t, .3, .18);
  if (pos % 2 === 0 && Math.random() < .65) pnote(t, mtof(ch[(pos / 2 + bar) % 5] + 24), sd * 1.6, 'triangle', .012, { lp: 2400, atk: .02, det: (Math.random() - .5) * 30 });
  if (Math.random() < .12) pnoise(t, .025, .05, 'highpass', 6500);
  if (pos === 8 && Math.random() < .55) pnote(t, mtof(ch[Math.floor(Math.random() * 5)] + 36 + (Math.random() < .25 ? 1 : 0)), 2.6, 'sine', .03, { atk: .005, det: -22, vib: 1 });
  if (pos === 12 && bar % 4 === 3) pnoise(t, 1.2, .1, 'lowpass', 180);
}
function playStep(n, t) {
  if (muted) return;
  const S = save.settings;
  if (S.genre === 'francis' || !GEN[S.genre]) return playFrancis(n, t);
  const g = GEN[S.genre], beat = 60 / S.bpm, sd = beat / 4, pos = n % 16, bar = Math.floor(n / 16), b8 = bar % 8, deg = mus.prog[bar % 4];
  if (pos === 0 && b8 === 0 && bar > 0) { mus.mseed++; genMel(); }
  const bassM = dm(deg) - 12, ch3 = chordN(deg, 3), ch4 = chordN(deg, 4), mel = mus.mel.get(b8 * 16 + pos), mf = mel ? mtof(dm(mel.deg) + 12) : 0;
  switch (S.genre) {
    case 'tango':
      if (pos % 4 === 0) pkick(t, pos % 8 === 0 ? .55 : .4, .12);
      if (pos === 4 || pos === 12) pnoise(t, .05, .18, 'bandpass', 2200);
      if (pos === 0 || pos === 8) { pnoise(t, .07, .14, 'highpass', 5000); pnote(t, mtof(bassM), sd * 3, 'triangle', .28, { lp: 700 }); }
      if (pos === 4 || pos === 12) pnote(t, mtof(bassM + 7), sd * 2.5, 'triangle', .22, { lp: 700 });
      if (g.grid.includes(pos)) { const acc = pos === 0 || pos === 8; ch3.forEach((m, i) => pnote(t, mtof(m), sd * (acc ? 2.2 : 1.6), 'sawtooth', acc ? .05 : .035, { lp: 1700, det: i * 5 - 5, atk: .015 })); }
      if (mel) pnote(t, mf, mel.dur * sd, 'sawtooth', .06, { lp: 3200, atk: .05, det: 4, vib: 1 }); break;
    case 'rock':
      if (pos === 0 || pos === 8 || pos === 10) pkick(t, .9); if (pos === 4 || pos === 12) psnare(t, .55);
      if (pos % 2 === 0) { phat(t, pos % 4 === 0 ? .2 : .12, pos === 14 ? .12 : .04); pnote(t, mtof(bassM), sd * 1.8, 'sawtooth', .2, { lp: 520, dist: 1 }); }
      if (pos % 4 === 0 || (S.dens >= 2 && pos === 10)) [dm(deg), dm(deg) + 7, dm(deg) + 12].forEach(m => pnote(t, mtof(m), sd * (pos % 4 === 0 ? 3.4 : 1.6), 'sawtooth', .045, { lp: 2200, dist: 1 }));
      if (mel) pnote(t, mf, mel.dur * sd, 'square', .05, { lp: 2600, dist: 1, atk: .01 }); break;
    case 'jazz':
      if ([0, 4, 6, 8, 12, 14].includes(pos)) pnoise(t, .12, pos % 4 === 2 ? .07 : .1, 'highpass', 8500);
      if (pos === 4 || pos === 12) phat(t, .12, .03); if (pos === 0) pkick(t, .25, .1); if (pos === 8 && S.dens >= 2) pkick(t, .15, .1);
      if (pos % 4 === 0) { const k = pos / 4, nr = dm(mus.prog[(bar + 1) % 4]) - 12; const m = [bassM, ch3[1] - 12, ch3[2] - 12, nr + (nr > bassM ? -1 : 1)][k]; pnote(t, mtof(m), beat * .9, 'triangle', .3, { lp: 600 }); }
      if (mus.comp[b8].includes(pos)) ch4.forEach(m => { pnote(t, mtof(m + 12), sd * 2.5, 'triangle', .04, { lp: 2200, atk: .01 }); pnote(t, mtof(m + 12), sd * 2.5, 'sine', .03, { atk: .01 }); });
      if (mel) pnote(t, mf, mel.dur * sd, 'triangle', .07, { lp: 3000, atk: .02 }); break;
    case 'vaporwave': { // synthwave dreamy: bombo a negras, caja con eco, bajo en corcheas, pad ancho y lead con coro
      if (pos % 4 === 0) pkick(t, pos % 8 === 0 ? .8 : .6, .2);
      if (pos === 4 || pos === 12) { psnare(t, .42); psnare(t + beat * .75, .12); }
      if (pos % 2 === 0) phat(t, pos % 4 === 0 ? .1 : .07, .03); if (S.dens >= 3 && pos % 4 === 2) phat(t, .1, .09);
      if (pos % 2 === 0) pnote(t, mtof(bassM + [0, 12, 0, 12, 0, 12, 7, 12][pos / 2]), sd * 1.8, 'sawtooth', .2, { lp: 650 });
      if (pos === 0 || (pos === 8 && S.dens >= 4)) ch4.forEach((m, i) => { pnote(t, mtof(m), beat * (pos === 0 ? 4 : 2), 'sawtooth', .03, { lp: 1500, det: i * 7 - 10, atk: .25 }); pnote(t, mtof(m + 12), beat * (pos === 0 ? 4 : 2), 'triangle', .02, { det: 9 - i * 5, atk: .3 }); });
      if (S.dens >= 2 && pos % 2 === 1) pnote(t, mtof(ch4[(pos >> 1) % 4] + 12), sd * 1.5, 'square', .022, { lp: 2400, atk: .005 });
      if (mel) { pnote(t, mf, mel.dur * sd, 'sawtooth', .055, { lp: 2800, atk: .04, det: 6, vib: 1 }); pnote(t, mf, mel.dur * sd, 'square', .028, { lp: 2000, atk: .04, det: -8 }); }
      break; }
    case 'hiphop':
      if (pos === 0 || pos === 10 || (pos === 7 && S.dens >= 2) || (pos === 3 && S.dens >= 4)) pkick(t, .95, .22);
      if (pos === 4 || pos === 12) { psnare(t, .5); pnoise(t, .08, .2, 'bandpass', 1800); }
      if (pos % 2 === 0) phat(t, pos % 4 === 0 ? .16 : .1, .035); else if (S.dens >= 2 && Math.random() < .1 * S.dens) phat(t, .07, .025);
      if (pos === 0) pnote(t, mtof(bassM - 12), beat * 1.6, 'sine', .55, { slide: mtof(bassM - 12) * .97 });
      if (pos === 10) pnote(t, mtof(bassM - 5), beat * 1.2, 'sine', .45);
      if (pos === 0 || pos === 8) ch4.forEach(m => pnote(t, mtof(m + 12), beat * (pos === 0 ? 2.2 : 1.6), 'triangle', .04, { lp: 1400, atk: .03 }));
      if (mel) pnote(t, mf, Math.min(mel.dur * sd, .35), 'sine', .1, { atk: .005 });
      if (Math.random() < .25) pnoise(t, .01, .02, 'highpass', 5000); break;
  }
}
function swingShift(n, beat) { const g = save.settings.genre, pos = n % 16; if (g === 'jazz' && pos % 4 === 2) return beat * .1667; if (g === 'hiphop' && pos % 2 === 1) return beat * .04; return 0; }
function musicTick() {
  if (!AC || !musicOn || AC.state !== 'running') return;
  const now = AC.currentTime, want = cleared && !(pendingScene > 0) && (state === 'play' || state === 'pause' || state === 'dead' || state === 'win'); // con jefe y charla final, la canción entra recién cuando termina la conversación
  if (want !== clearWant) { clearWant = want; clearAt = now + .75; musicGain.gain.cancelScheduledValues(now); musicGain.gain.setTargetAtTime(0, now, .18); }
  if (clearAt && now >= clearAt) { clearAt = 0; clearMode = clearWant; musicStep = 0; musicNext = now + .05; musicGain.gain.cancelScheduledValues(now); musicGain.gain.setTargetAtTime(save.settings.music / 100, now, clearMode ? .9 : .3); }
  const beat = 60 / (clearMode ? CLR_BPM : save.settings.bpm); if (musicNext < AC.currentTime - .3) musicNext = AC.currentTime + .05;
  while (musicNext < AC.currentTime + .25) {
    const n = musicStep; if (n % 4 === 0) { mus.beats.push({ t: musicNext, d: beat }); if (mus.beats.length > 8) mus.beats.shift(); }
    if (clearMode) playClear(n, musicNext); else playStep(n, musicNext + swingShift(n, beat)); musicNext += beat / 4; musicStep++;
  }
}
function musPhase() { if (!AC || !mus.beats.length) return 1; const now = AC.currentTime; let b = null; for (const x of mus.beats) if (x.t <= now) b = x; return b ? clamp((now - b.t) / b.d, 0, 1) : 1; }

/* ---------- logo manuscrito (tipografía a mano alzada) ---------- */
const GLYPH = {
  F: [[[.85, .05], [.15, .06], [.1, 1]], [[.15, .5], [.68, .5]]],
  R: [[[.1, 1], [.12, .05], [.7, .09], [.84, .3], [.66, .5], [.12, .53]], [[.45, .53], [.86, 1]]],
  A: [[[.1, 1], [.5, .04], [.9, 1]], [[.27, .68], [.73, .68]]],
  N: [[[.1, 1], [.12, .05], [.88, .95], [.9, .05]]],
  C: [[[.88, .16], [.6, .03], [.25, .1], [.1, .5], [.25, .92], [.6, .98], [.88, .85]]],
  I: [[[.5, .04], [.5, 1]]],
  S: [[[.86, .15], [.5, .03], [.18, .18], [.3, .45], [.7, .58], [.85, .8], [.5, .98], [.12, .85]]],
  Y: [[[.1, .05], [.5, .55], [.9, .05]], [[.5, .55], [.5, 1]]],
  L: [[[.15, .04], [.13, .95], [.82, .98]]],
  O: [Array.from({ length: 17 }, (_, i) => [.5 + .4 * Math.cos(i / 16 * 6.4 - 1), .5 + .48 * Math.sin(i / 16 * 6.4 - 1)])],
  H: [[[.12, .04], [.1, 1]], [[.88, .05], [.9, .98]], [[.1, .52], [.9, .5]]],
  U: [[[.12, .04], [.1, .7], [.3, .97], [.7, .97], [.9, .7], [.88, .04]]],
};
function drawHandText(cv, text, h, seed) {
  const g = cv.getContext('2d'); let s = seed || 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const adv = c => c === 'I' ? .45 : c === ' ' ? .5 : .82;
  let w = 0; for (const c of text) w += adv(c) * h; w += h * .4;
  cv.width = Math.ceil(w); cv.height = Math.ceil(h * 1.45); g.lineCap = 'round'; g.lineJoin = 'round';
  let x = h * .2;
  for (const c of text) {
    const gl = GLYPH[c];
    if (gl) {
      const rot = (rnd() - .5) * .12, oy = h * .15 + (rnd() - .5) * h * .08; const bw = c === 'I' ? .3 * h : h * .75;
      for (let pass = 0; pass < 2; pass++) {
        g.save(); g.translate(x + bw / 2, oy + h / 2); g.rotate(rot); g.translate(-bw / 2, -h / 2);
        g.strokeStyle = pass ? '#f4f0e6' : 'rgba(0,0,0,.55)'; g.lineWidth = h * (pass ? .085 : .12);
        for (const st of gl) { g.beginPath(); st.forEach(([px, py], i) => { const jx = (rnd() - .5) * h * .05, jy = (rnd() - .5) * h * .05; const X = px * bw + jx + (pass ? 0 : 2), Y = py * h + jy + (pass ? 0 : 2); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); }
        if (c === 'A') { g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.5; const X = bw * .5 + Math.cos(a) * bw * .72 + (rnd() - .5) * 2, Y = h * .56 + Math.sin(a) * h * .6; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
        g.restore();
      }
    }
    x += adv(c) * h;
  }
}
function buildLogo() {
  drawHandText($('logo-francis'), 'FRANCIS', 78, 11);
  drawHandText($('logo-chuchos'), 'Y LOS CHUCHOS', 46, 5);
}

/* ---------- dibujo de perros y armas ---------- */
function drawWeapon(g, k, t) { // mirando a +x, origen en la mano
  k = (W[k] && W[k].look) || k; g.save(); const mok = modDrawWeapon(g, k); g.restore(); if (mok) return;
  g.save();
  if (k === 'bat') { g.strokeStyle = '#c98a44'; g.lineCap = 'round'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-2, 0); g.lineTo(11, 0); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(11, 0); g.lineTo(19, 0); g.stroke(); }
  else if (k === 'knife') { g.fillStyle = '#2a2a2a'; g.fillRect(-1, -1.2, 5, 2.4); g.fillStyle = '#e6eef5'; g.beginPath(); g.moveTo(4, -2); g.lineTo(13, 0); g.lineTo(4, 1.5); g.fill(); }
  else if (k === 'pipe') { g.strokeStyle = '#8f9aa3'; g.lineCap = 'round'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-2, 0); g.lineTo(19, 0); g.stroke(); g.strokeStyle = '#c9d2d9'; g.lineWidth = .8; g.beginPath(); g.moveTo(-2, -.6); g.lineTo(19, -.6); g.stroke(); }
  else if (k === 'pistol') { g.fillStyle = '#2b2b33'; g.fillRect(-1, -1.5, 5, 6); g.fillStyle = '#4b4b57'; g.fillRect(0, -2.5, 11, 3.6); g.fillStyle = '#9aa'; g.fillRect(2, -2.5, 8, .9); }
  else if (k === 'shotgun') { g.fillStyle = '#6b4423'; g.fillRect(-7, -1.8, 9, 3.6); g.fillStyle = '#2b2b33'; g.fillRect(2, -1.4, 22, 2.8); g.fillStyle = '#555'; g.fillRect(2, 1.4, 14, 1.4); g.fillStyle = '#9aa'; g.fillRect(4, -1.4, 18, .7); }
  else if (k === 'smg') { g.fillStyle = '#2b2b33'; g.fillRect(-3, -2, 13, 4); g.fillStyle = '#44444f'; g.fillRect(10, -1.2, 6, 2.4); g.fillStyle = '#1b1b21'; g.fillRect(2, 2, 3, 6); g.fillStyle = '#9aa'; g.fillRect(-1, -2, 10, .8); }
  else if (k === 'rifle') { g.fillStyle = '#6b4423'; g.fillRect(-8, -1.8, 10, 3.6); g.fillStyle = '#2b2b33'; g.fillRect(2, -1.2, 25, 2.4); g.fillStyle = '#111'; g.fillRect(8, -3.6, 9, 2); g.fillStyle = '#7ef'; g.fillRect(16, -3.4, 1, 1.6); g.fillStyle = '#9aa'; g.fillRect(3, -1.2, 22, .7); }
  else if (k === 'machete') { g.fillStyle = '#3a2a1a'; g.fillRect(-2, -1.3, 6, 2.6); g.fillStyle = '#d9e2e8'; g.beginPath(); g.moveTo(4, -2.4); g.lineTo(21, -2.8); g.lineTo(24, 0); g.lineTo(4, 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(5, -1.8, 14, .7); }
  else if (k === 'grenade') { g.fillStyle = '#3f6b2a'; g.beginPath(); g.arc(3, 0, 3.6, 0, 7); g.fill(); g.fillStyle = '#5d8f3f'; g.fillRect(1, -2.6, 2, 1.4); g.fillStyle = '#bbb'; g.fillRect(2.4, -5, 1.6, 2); g.fillRect(3, -5.4, 3, .8); }
  g.restore();
}
const deadTone = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c; const n = parseInt(m[1], 16), f = (v, t) => Math.round(v * .5 + t * .5); return '#' + [f(n >> 16, 40), f(n >> 8 & 255, 38), f(n & 255, 46)].map(v => v.toString(16).padStart(2, '0')).join(''); }; // cadáver: los colores propios del diseño, apagados
function drawDog(g, o) {
  const D = c => o.dead ? deadTone(c) : c;
  // o: x,y,ang,fur,fur2,beard,hood,collar,walk,dead,boss,scale,bandana,hurt
  g.save(); g.translate(Math.round(o.x), Math.round(o.y)); g.rotate(o.ang); const sc = o.scale || 1; g.scale(sc, sc);
  const w = Math.sin(o.walk || 0);
  // sombra
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(1, 2, 11, 8, 0, 0, 7); g.fill();
  // patas
  g.fillStyle = D(o.hood ? '#5c7d12' : o.fur2);
  if (!o.dead) { g.fillRect(3 + w * 2.5, -7.5, 4, 3); g.fillRect(3 - w * 2.5, 4.5, 4, 3); g.fillRect(-7 - w * 2.5, -7.5, 4, 3); g.fillRect(-7 + w * 2.5, 4.5, 4, 3); }
  else { g.fillRect(4, -8, 4, 3); g.fillRect(3, 5, 4, 3); g.fillRect(-8, -7, 4, 3); g.fillRect(-7, 5, 4, 3); }
  // cola
  g.strokeStyle = D(o.fur); g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, 0); g.lineTo(-12, Math.sin((o.walk || 0) * 1.5) * 2.5); g.stroke();
  // cuerpo
  const body = D(o.hood ? '#8fd11a' : (o.body || o.fur));
  g.fillStyle = body; g.beginPath(); g.ellipse(-1, 0, 9.5, 7, 0, 0, 7); g.fill();
  if (o.hood) { // buzo verde: capucha y bolsillo
    g.fillStyle = D('#6fa512'); g.beginPath(); g.ellipse(3.5, 0, 3.2, 7, 0, 0, 7); g.fill();
    g.fillStyle = D('#a6e84a'); g.fillRect(-7, -1, 8, 2); g.fillStyle = D('#5c8710'); g.fillRect(-9, -.6, 3, 1.2);
  } else { g.fillStyle = D(o.fur2); g.fillRect(-6, -3, 3, 1.4); g.fillRect(-2, 1.6, 4, 1.4); g.fillRect(-7, 2, 2, 1.2); g.fillStyle = o.dead ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.18)'; g.fillRect(-3, -4.5, 5, 1.2); }
  if (o.bandana) { g.fillStyle = D(o.bandana); g.fillRect(3, -6.5, 3, 13); }
  if (o.collar) { g.fillStyle = D('#e0243f'); g.fillRect(4.5, -5.2, 2.2, 10.4); g.fillStyle = D('#ffe14d'); g.fillRect(5, 4.6, 1.8, 1.8); }
  if (o.boss) { g.fillStyle = D('#ffd34a'); g.fillRect(3.5, -5.5, 1.8, 11); g.fillRect(2.5, -1, 2, 2); }
  // cabeza
  g.fillStyle = D(o.hood ? '#6fa512' : o.fur); g.beginPath(); g.arc(8, 0, 5.4, 0, 7); g.fill();
  // orejas
  g.fillStyle = D(o.hood ? '#6fa512' : o.fur2);
  if (o.hood) { g.beginPath(); g.arc(7, 0, 6.4, 0, 7); g.fill(); g.fillStyle = D(o.fur); g.beginPath(); g.arc(8.5, 0, 5, 0, 7); g.fill(); g.fillStyle = D(o.fur2); }
  g.beginPath(); g.moveTo(5, -4); g.lineTo(10, -8.8); g.lineTo(9.5, -3.6); g.fill(); g.beginPath(); g.moveTo(5, 4); g.lineTo(10, 8.8); g.lineTo(9.5, 3.6); g.fill();
  // hocico / barba
  g.fillStyle = D(o.beard || '#d8d4c8'); g.beginPath(); g.ellipse(12, 0, 4.4, 3.6, 0, 0, 7); g.fill();
  g.fillStyle = '#0a0a0c'; g.fillRect(14.6, -1.4, 2.4, 2.8);
  // cejas y ojos
  if (o.dead) { g.strokeStyle = '#000'; g.lineWidth = .9; g.beginPath(); g.moveTo(8.5, -3.8); g.lineTo(10.4, -2); g.moveTo(10.4, -3.8); g.lineTo(8.5, -2); g.moveTo(8.5, 2); g.lineTo(10.4, 3.8); g.moveTo(10.4, 2); g.lineTo(8.5, 3.8); g.stroke(); g.fillStyle = '#9c4a5e'; g.fillRect(14.2, 1.6, 3.4, 1.7); }
  else {
    g.fillStyle = o.browC || '#cfcfd6'; g.fillRect(9, -4.6, 3.4, 1.2); g.fillRect(9, 3.4, 3.4, 1.2);
    if (o.boss) { g.fillStyle = '#000'; g.fillRect(8.5, -4, 3, 8); g.fillStyle = '#7ef'; g.fillRect(9.2, -3.4, 1, 2); }
    else { g.fillStyle = '#fff'; g.fillRect(9.6, -3.2, 1.4, 1.4); g.fillRect(9.6, 1.8, 1.4, 1.4); }
  }
  if (o.deco) { const ga = g.globalAlpha; if (o.dead) g.globalAlpha = ga * .5; modDecoDraw(g, o); g.globalAlpha = ga; }
  if (o.hurt && !o.dead) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-1, 0, 9.5, 7, 0, 0, 7); g.fill(); g.beginPath(); g.arc(8, 0, 5.4, 0, 7); g.fill(); }
  g.restore();
}
function curSkin() { const s = SKINS.find(q => q.id === save.skin); return (!s || (s.mod && !modOn(s.mod))) ? 'clasica' : save.skin; }
function skinOpts(id) {
  const base = { fur: '#1c1c26', fur2: '#3d3d4d', beard: '#dcd8cc', browC: '#e4e4ea' };
  if (id === 'collar') base.collar = true;
  if (id === 'buzo') base.hood = true;
  const ms = MODSKINS.find(q => q.id === id); if (ms) Object.assign(base, ms.opts);
  return base;
}

/* ---------- estado global ---------- */
const keys = {}; const mouse = { x: 0, y: 0, click: false };
let state = 'menu', lvlIdx = 0, lvl = null, MW = 0, MH = 0, grid = null, layer = null, blood = null, bg = null;
let floors = [], curFloor = 0, exitFloor = 0, doors = [], barrels = [], stairs = [], grenades = [], expl = [], bossBeaten = false, pendingScene = 0;
let players = [], ctl = 'kb', tpC = 0;
const slotsNow = () => (typeof NET !== 'undefined' && NET.on ? netSlots() : padSlots());
let civs = [], comboPts = 0, car = null, player, enemies, items, bullets, thrown, parts, pops, exitPos, flow, flowTile, cam, shake, clock, kills, total, score, combo, comboT, maxCombo, cleared, msgT, tAcc;
const dummyPlayer = () => ({ x: 0, y: 0, r: 7 });

function isSolid(tx, ty) { if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true; return grid[ty * MW + tx] > 0; }
function solidAt(x, y) { return isSolid(Math.floor(x / TS), Math.floor(y / TS)); }
function isSolidFlow(tx, ty) { if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true; const v = grid[ty * MW + tx]; return v === 1 || v === 2 || v === 4 || v === 5; }
function tileVal(x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return 1; return grid[ty * MW + tx]; }
const allEnemies = () => floors.flatMap(f => f.enemies);
const targetable = e => !e.dead && !e.beaten;
function resolve(e) {
  const r = e.r, x0 = Math.floor((e.x - r) / TS), x1 = Math.floor((e.x + r) / TS), y0 = Math.floor((e.y - r) / TS), y1 = Math.floor((e.y + r) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!isSolid(tx, ty)) continue;
    const cx = clamp(e.x, tx * TS, tx * TS + TS), cy = clamp(e.y, ty * TS, ty * TS + TS); const dx = e.x - cx, dy = e.y - cy, d2 = dx * dx + dy * dy;
    if (d2 < r * r) { if (d2 < .0001) { const l = e.x - tx * TS, rt = tx * TS + TS - e.x, u = e.y - ty * TS, dn = ty * TS + TS - e.y, m = Math.min(l, rt, u, dn); if (m === l) e.x = tx * TS - r; else if (m === rt) e.x = tx * TS + TS + r; else if (m === u) e.y = ty * TS - r; else e.y = ty * TS + TS + r; } else { const d = Math.sqrt(d2); e.x += dx / d * (r - d); e.y += dy / d * (r - d); } }
  }
}
function moveEnt(e, dx, dy) { // en pasos cortos: a toda velocidad un cuadro largo no puede meter el centro dentro de una pared y sacarlo del otro lado
  const n = Math.min(8, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3));
  if (n <= 1) { e.x += dx; e.y += dy; resolve(e); return; }
  const sx = dx / n, sy = dy / n; for (let i = 0; i < n; i++) { e.x += sx; e.y += sy; resolve(e); }
}
function los(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 5);
  for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
  return true;
}

/* ---------- construcción de nivel ---------- */
/* la calle, el auto y la puerta de entrada cambian de lugar según el nivel: lado (abajo, derecha, arriba, izquierda), posición de la puerta y del auto */
const STREET_SIDES = ['b', 'r', 't', 'l', 'b', 't', 'l', 'r', 't', 'b', 'l', 'r', 't', 'l', 'b'];
const STREET_XF = { b: { swap: 0, fx: 0, fy: 0 }, t: { swap: 0, fx: 0, fy: 1 }, r: { swap: 1, fx: 0, fy: 0 }, l: { swap: 1, fx: 1, fy: 0 } }; // del marco de la calle (u a lo largo, k hacia afuera) al mapa
function streetPlan(i) {
  const n = typeof i === 'number' ? i : [...String(i)].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) % 9973, 7);
  return { side: STREET_SIDES[n % STREET_SIDES.length], carRight: n % 3 === 1, off: [6, 4, 7, 5][n % 4] };
}
function withStreet(rows0, plan) {
  plan = plan || { side: 'b', carRight: false, off: 6 };
  const Wd = Math.max(...rows0.map(r => r.length)), H = rows0.length, R = rows0.map(r => [...r.padEnd(Wd, '#')]);
  let px = (Wd / 2) | 0, py = H - 2, hasP = false; R.forEach((r, y) => r.forEach((c, x) => { if (c === 'P') { px = x; py = y; hasP = true; } }));
  R.forEach(r => r.forEach((c, x) => { if (c === 'P' || c === 'X') r[x] = '.'; }));
  const free = (x, y) => y >= 0 && y < H && x >= 0 && x < Wd && R[y][x] === '.';
  const cell = (s, u, dp) => s === 'b' ? [u, H - 1 - dp] : s === 't' ? [u, dp] : s === 'l' ? [dp, u] : [Wd - 1 - dp, u];
  const ok = (s, u, dp) => { const [x, y] = cell(s, u, dp); return free(x, y); };
  // zona alcanzable desde el inicio original (para que la puerta nueva nunca quede encerrada)
  const reach = new Set(); { const sx = hasP ? px : (Wd / 2) | 0, sy = hasP ? py : H - 2, q = [[sx, sy]]; reach.add(sy * Wd + sx);
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= Wd || ny >= H || reach.has(ny * Wd + nx)) continue; const ch = R[ny][nx]; if (ch === '#' || ch === 'c' || ch === 'o') continue; reach.add(ny * Wd + nx); q.push([nx, ny]); } } }
  const foes = []; R.forEach((r, y) => r.forEach((ch, x) => { if (ETYPE[ch]) foes.push([x, y]); }));
  const findDoor = s => {
    const L = (s === 'b' || s === 't') ? Wd : H, pu = (s === 'b' || s === 't') ? px : py; let eu = -1, bd = 1e9;
    for (let pass = 0; pass < 2 && eu < 0; pass++) for (let u = 2; u <= L - 3; u++) {
      const [wx, wy] = cell(s, u, 0), [ax, ay] = cell(s, u - 1, 0), [bx, by] = cell(s, u + 1, 0);
      if (R[wy][wx] !== '#' || R[ay][ax] !== '#' || R[by][bx] !== '#') continue;
      if (!(pass === 0 ? ok(s, u - 1, 1) && ok(s, u, 1) && ok(s, u + 1, 1) && ok(s, u, 2) : ok(s, u, 1))) continue;
      const [ix, iy] = cell(s, u, 1); if (!reach.has(iy * Wd + ix)) continue;
      let d = Math.abs(u - pu); if (foes.some(([fx, fy]) => Math.abs(fx - ix) + Math.abs(fy - iy) < 6)) d += 60;
      if (d < bd) { bd = d; eu = u; }
    }
    return eu;
  };
  let side = plan.side, eu = findDoor(side);
  if (eu < 0) for (const s of ['b', 'r', 't', 'l']) { if (s === plan.side) continue; eu = findDoor(s); if (eu >= 0) { side = s; break; } }
  if (eu < 0) { side = 'b'; eu = clamp(px, 2, Wd - 3); R[H - 2][eu] = '.'; }
  { const [dx, dy] = cell(side, eu, 0); R[dy][dx] = 'd'; }
  const horiz = side === 'b' || side === 't', L = horiz ? Wd : H;
  const S = []; for (let k = 0; k < 6; k++) { const row = Array(L).fill(k === 5 ? '#' : ','); row[0] = row[L - 1] = '#'; S.push(row); }
  const cu = clamp(plan.carRight ? eu + plan.off - 3 : eu - plan.off, 1, L - 5);
  for (let k = 1; k <= 2; k++) for (let d = 0; d < 4; d++) S[k][cu + d] = '%';
  S[1][cu + 2] = ','; S[2][cu + 2] = 'P';
  let out, dxs = 0, dys = 0;
  if (side === 'b') out = R.concat(S);
  else if (side === 't') { out = S.slice().reverse().concat(R); dys = 6; }
  else if (side === 'r') out = R.map((r, y) => r.concat(S.map(s => s[y])));
  else { out = R.map((r, y) => S.slice().reverse().map(s => s[y]).concat(r)); dxs = 6; }
  const MWn = out[0].length, MHn = out.length;
  const toMap = (u, k) => side === 'b' ? [u, H + k] : side === 't' ? [u, 5 - k] : side === 'r' ? [Wd + k, u] : [5 - k, u];
  const c1 = toMap(cu, 1), c2 = toMap(cu + 3, 2), g = toMap(cu + 2, 1), xf = STREET_XF[side];
  const car = { tx: Math.min(c1[0], c2[0]), ty: Math.min(c1[1], c2[1]), w: xf.swap ? 2 : 4, h: xf.swap ? 4 : 2, gx: g[0], gy: g[1], xf, cu };
  return { rows: out.map(r => r.join('')), meta: { car, side, xf, cu, H, Wd, shift: { x: dxs, y: dys } } };
}
function buildFloor(rows0, meta) {
  const Wd = Math.max(...rows0.map(r => r.length)); const rows = rows0.map(r => r.padEnd(Wd, '#'));
  const f = { MW: Wd, MH: rows.length, grid: new Uint8Array(Wd * rows.length), enemies: [], items: [], bullets: [], thrown: [], grenades: [], exitPos: null, stairs: [], doors: [], barrels: [], civs: [], zones: [], spawns: [], start: null, out: new Uint8Array(Wd * rows.length), car: meta ? { ...meta.car, open: 0, want: 0 } : null, street: meta || null };
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    const cx = x * TS + TS / 2, cy = y * TS + TS / 2, i = y * Wd + x;
    if (c === '#') f.grid[i] = 1; else if (c === 'c') f.grid[i] = 2;
    else if (c === ',') f.out[i] = 1;
    else if (c === '%') { f.grid[i] = 5; f.out[i] = 1; }
    else if (c === 'd') { f.grid[i] = 3; f.doors.push({ tx: x, ty: y, x: cx, y: cy, open: false, horiz: row[x - 1] === '#' && row[x + 1] === '#' }); }
    else if (c === 'o') { f.grid[i] = 4; f.barrels.push({ tx: x, ty: y, x: cx, y: cy }); }
    else if (c === '^' || c === 'v') f.stairs.push({ x: cx, y: cy, dir: c === '^' ? 1 : -1, to: null });
    else if (c === 'D' || c === 'Q' || c === 'J') f.civs.push(mkCiv(cx, cy, c, x, y));
    else if (c === 'y') f.spawns.push({ x: cx, y: cy });
    else if (c === 'P') { f.start = { x: cx, y: cy }; if (meta) { f.out[i] = 1; f.exitPos = { x: cx, y: cy }; } }
    else if (c === 'X') f.exitPos = { x: cx, y: cy };
    else if (ETYPE[c]) f.enemies.push(mkEnemy(cx, cy, c));
    else if (PICK[c]) f.items.push({ x: cx, y: cy, k: PICK[c], ammo: W[PICK[c]].ammo || 0, ang: rand(0, 6.28) });
  }));
  return f;
}
function loadFloor(i) {
  if (floors[curFloor] && grid) { const o = floors[curFloor]; o.bullets = bullets; o.thrown = thrown; o.grenades = grenades; }
  curFloor = i; const f = floors[i];
  grid = f.grid; MW = f.MW; MH = f.MH; layer = f.layer; blood = f.blood; enemies = f.enemies; items = f.items; bullets = f.bullets; thrown = f.thrown; grenades = f.grenades;
  civs = f.civs; car = f.car; exitPos = f.exitPos; doors = f.doors; barrels = f.barrels; stairs = f.stairs;
  flow = new Int16Array(MW * MH); flowTile = -1; parts = []; pops = []; expl = [];
  $('hud-level').textContent = (lvl.mod ? '' : lvl.sub + ' · ') + lvl.name + (floors.length > 1 ? ' · PISO ' + (i + 1) + '/' + floors.length : '');
}
const getLevel = i => typeof i === 'string' ? MODLV[i] : LEVELS[i];
function mkPlayer(s, x, y, weapon) {
  return { x, y, r: 7, ang: 0, weapon, cd: 0, swing: 0, swingDur: .15, swingAng: 0, swingHit: null, sweeping: false, stairLock: false, walk: 0, dead: false, flash: 0, vx: 0, vy: 0, mana: 100, slot: s.slot, ctl: s.key, click: false, aimD: 110, aimT: 9, rev: 0, idle: 0, tps: ++tpC, name: s.name || '', skin: s.skin || '' };
}
function withP(p, fn, ...a) { const op = player, oc = ctl; player = p; ctl = p.ctl; try { return fn(...a); } finally { player = op; ctl = oc; } }
const aliveP = () => players.filter(p => !p.dead);
const activeP = () => { const a = players.filter(p => !p.dead && p.idle < 6); return a.length ? a : aliveP(); }; // un compañero quieto más de 6 s no frena la cámara ni la salida
function nearestAlive(x, y) { let b = null, bd = 1e9; for (const p of players) if (!p.dead) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } } return b || players[0]; }
function aimPt() { if (ctl === 'net') return player.net ? { x: player.net.ax, y: player.net.ay } : { x: player.x + 50, y: player.y }; return ctl === 'kb' ? (typeof touchLive === 'function' && touchLive() ? { x: player.x + Math.cos(player.ang) * (player.aimD || 100), y: player.y + Math.sin(player.ang) * (player.aimD || 100) } : { x: cam.x + mouse.x / SCALE, y: cam.y + mouse.y / SCALE }) : { x: player.x + Math.cos(player.ang) * player.aimD, y: player.y + Math.sin(player.ang) * player.aimD }; }
function startLevel(i) {
  lvlIdx = i; lvl = getLevel(i); ckpt = null;
  players = slotsNow().map(s => mkPlayer(s, 0, 0, null)); player = players[0]; ctl = player.ctl;
  const maps = lvl.floors || [lvl.map];
  floors = []; curFloor = 0; grid = null;
  maps.forEach((rows, fi) => { if (fi === 0) { const st = withStreet(rows, streetPlan(i)); floors.push(buildFloor(st.rows, st.meta)); } else floors.push(buildFloor(rows)); });
  let startFloor = 0; exitFloor = 0;
  floors.forEach((f, fi) => { if (f.start) { startFloor = fi; players.forEach((p, i) => { p.x = f.start.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 13; p.y = f.start.y + (i > 1 ? 8 : 0); }); } if (f.exitPos) exitFloor = fi; });
  for (let fi = 0; fi < floors.length - 1; fi++) {
    const ups = floors[fi].stairs.filter(s => s.dir > 0), downs = floors[fi + 1].stairs.filter(s => s.dir < 0);
    ups.forEach((u, k) => { const d = downs[k]; if (d) { u.to = { floor: fi + 1, x: d.x, y: d.y }; d.to = { floor: fi, x: u.x, y: u.y }; } });
  }
  musicRoot = lvl.pal.root || 0; musicOn = true;
  floors.forEach((f, fi) => { const sh = f.street && f.street.shift || { x: 0, y: 0 }; f.zones = (lvl.zones || []).filter(z => z.floor === fi).map(z => (sh.x || sh.y) ? { ...z, x0: z.x0 + sh.x, x1: z.x1 + sh.x, y0: z.y0 + sh.y, y1: z.y1 + sh.y, sign: z.sign && [z.sign[0] + sh.x, z.sign[1] + sh.y] } : z); });
  floors.forEach((f, fi) => { const L = buildLayers(f); f.layer = L.layer; f.blood = L.blood; });
  total = floors.reduce((n, f) => n + f.enemies.length, 0); kills = 0; score = 0; combo = 0; comboT = 0; maxCombo = 0; cleared = false; comboPts = 0; clock = 0; shake = 0; tAcc = 0;
  bossBeaten = false; pendingScene = 0;
  cam = { x: player.x - VW / 2, y: player.y - VH / 2 };
  loadFloor(startFloor); players.forEach(p => resolve(p)); modStart(startFloor);
  lastWeaponKey = '#'; setMsg('');
  showScreen('intro'); $('intro-sub').textContent = lvl.sub; $('intro-name').textContent = lvl.name; typeIntro(lvl.brief);
  state = 'intro';
}
/* civiles: perros de decoración (bailan, hacen fila, esperan); no se pueden matar ni cuentan para el nivel */
const CIV_FUR = [['#d9c7a8', '#a8946f'], ['#8d5a3b', '#5e3a24'], ['#e6e6ea', '#b8b8c4'], ['#2a2a33', '#4a4a58'], ['#c98a3c', '#8f5f22'], ['#b86b8a', '#7d4560']];
const CIV_PARTY = ['#ff2d95', '#19e3ff', '#ffe14d', '#9d4dff', '#9dff3a'];
function mkCiv(x, y, c, tx, ty) {
  const h = (tx * 7 + ty * 13) % 97, f = CIV_FUR[h % CIV_FUR.length];
  return { x, y, hx: x, hy: y, kind: c, ph: h * .7, fur: f[0], fur2: f[1], band: c === 'D' ? CIV_PARTY[h % CIV_PARTY.length] : null, ang: c === 'Q' ? 0 : (h % 8) * .8, t: rand(0, 6), walk: 0 };
}
function updCiv(c, dt) {
  c.t += dt;
  const pl = nearestAlive(c.x, c.y), dx = c.x - pl.x, dy = c.y - pl.y, d = Math.hypot(dx, dy);
  if (!pl.dead && d < 13 && d > 0) { const nx = c.x + dx / d * 60 * dt, ny = c.y + dy / d * 60 * dt; if (!solidAt(nx, c.y)) c.x = nx; if (!solidAt(c.x, ny)) c.y = ny; }
  else { const k = Math.min(1, 3 * dt); c.x += (c.hx - c.x) * k; c.y += (c.hy - c.y) * k; }
}
function drawCiv(g, c) {
  const t = c.t; let o;
  if (c.kind === 'D') o = { x: c.x + Math.sin(t * 6 + c.ph) * 1.3, y: c.y + Math.cos(t * 5 + c.ph) * 1.3, ang: c.ang + Math.sin(t * 3 + c.ph) * 1.3, walk: t * 10, scale: .95 + .06 * Math.abs(Math.sin(t * 6 + c.ph)) };
  else o = { x: c.x, y: c.y + Math.sin(t * 2 + c.ph) * .4, ang: c.ang + (c.kind === 'J' ? Math.sin(t * .8 + c.ph) * .5 : 0), walk: 0, scale: .95 };
  drawDog(g, Object.assign(o, { fur: c.fur, fur2: c.fur2, beard: '#efe6d4', bandana: c.band, browC: '#e4e4ea' }));
}
function mkEnemy(x, y, c) {
  const t = ETYPE[c];
  return { x, y, r: t.sr ? 12 : t.boss ? 10 : t.small ? 7 : 8, c, t, spd: t.spd * (lvl && lvl.breed === 'doberman' ? 1.1 : 1), hp: t.hp, weapon: t.w, ammo: W[t.w].ammo || 0, ang: rand(0, 6.28), state: 'idle', cd: rand(.3, 1), react: 0, vt: rand(0, .1), sees: false, walk: 0, down: 0, dead: false, atk: 0, burst: 0, burstCd: 0, sentry: t.boss ? true : Math.random() < .5, wt: rand(1, 3), wx: x, wy: y, lost: 0, hurt: 0, strafe: Math.random() < .5 ? 1 : -1, vx: 0, vy: 0, scan: rand(0, 6), aim: 0 };
}
function buildLayers(f) {
  const grid = f.grid, MW = f.MW, MH = f.MH;
  const P = lvl.pal; const layer = document.createElement('canvas'); layer.width = MW * TS; layer.height = MH * TS; const g = layer.getContext('2d');
  g.fillStyle = P.void; g.fillRect(0, 0, layer.width, layer.height);
  let s = 99; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const v = grid[y * MW + x], px = x * TS, py = y * TS;
    if (f.out[y * MW + x]) { // calle
      const S = f.street, k = S ? (S.side === 'b' ? y - S.H : S.side === 't' ? 5 - y : S.side === 'r' ? x - S.Wd : 5 - x) : 0, u = S ? (S.side === 'b' || S.side === 't' ? x : y) : x, sw = k === 0;
      g.fillStyle = sw ? ((x + y) % 2 ? '#7a7a88' : '#70707e') : ((x + y) % 2 ? '#25252d' : '#2a2a33'); g.fillRect(px, py, TS, TS);
      if (!sw) { g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 5; i++) g.fillRect(px + (rnd() * TS | 0), py + (rnd() * TS | 0), 2, 2); }
      if (S) { g.save(); g.translate(px, py); xfTile(g, S.xf, TS, TS);
        if (sw) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, TS - 1, TS, 1); g.fillRect(TS - 1, 0, 1, TS); }
        if (f.car && k >= 1 && k <= 2 && (u === S.cu - 1 || u === S.cu + 4)) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(u === S.cu - 1 ? TS - 2 : 0, 0, 2, TS); }
        if (k === 4 && u % 2 === 0) { g.fillStyle = 'rgba(255,220,80,.5)'; g.fillRect(4, TS - 5, TS - 4, 2); }
        g.restore(); }
    } else if (v !== 1) { // piso
      g.fillStyle = (x + y) % 2 ? P.f1 : P.f2; g.fillRect(px, py, TS, TS);
      g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 5; i++) g.fillRect(px + (rnd() * TS | 0), py + (rnd() * TS | 0), 2, 2);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px, py, TS, 1); g.fillRect(px, py, 1, TS);
      for (const z of f.zones || []) if (x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1 && z.type === 'wc') { g.fillStyle = 'rgba(205,220,240,.2)'; g.fillRect(px, py, TS, TS); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(px, py, TS, 1); g.fillRect(px, py, 1, TS); }
    }
  }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const v = grid[y * MW + x], px = x * TS, py = y * TS;
    if (v === 1) {
      const nb = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < MW && ny < MH && grid[ny * MW + nx] !== 1; });
      if (!nb.some(Boolean)) continue;
      g.fillStyle = P.wall; g.fillRect(px, py, TS, TS);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(px + 2, py + 2, TS - 4, 1); g.fillRect(px + 2, py + TS / 2, TS - 4, 1);
      g.fillStyle = P.accent;
      if (nb[0]) g.fillRect(px, py, TS, 3); if (nb[2]) g.fillRect(px, py + TS - 3, TS, 3); if (nb[3]) g.fillRect(px, py, 3, TS); if (nb[1]) g.fillRect(px + TS - 3, py, 3, TS);
    } else if (v === 2) {
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(px + 2, py + 3, TS, TS);
      g.fillStyle = '#5a3a22'; g.fillRect(px, py, TS, TS); g.fillStyle = '#7a5232'; g.fillRect(px + 2, py + 2, TS - 4, TS - 4);
      g.strokeStyle = '#3c2414'; g.lineWidth = 2; g.beginPath(); g.moveTo(px + 3, py + 3); g.lineTo(px + TS - 3, py + TS - 3); g.moveTo(px + TS - 3, py + 3); g.lineTo(px + 3, py + TS - 3); g.stroke();
      g.strokeStyle = P.accent; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, TS - 1, TS - 1);
    }
  }
  const blood = document.createElement('canvas'); blood.width = layer.width; blood.height = layer.height;
  return { layer, blood };
}
function splat(x, y, ang, n, big) {
  const g = blood.getContext('2d');
  g.fillStyle = 'rgba(160,8,40,.85)';
  for (let i = 0; i < n; i++) { const a = ang + rand(-.9, .9), d = rand(2, big ? 30 : 20), r = rand(1, big ? 4.5 : 3); g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rand(1, 1.8), r, a, 0, 7); g.fill(); }
  if (big) { g.fillStyle = 'rgba(110,0,28,.9)'; g.beginPath(); g.ellipse(x, y, 9, 7, rand(0, 3), 0, 7); g.fill(); }
  for (let i = 0; i < 6; i++) parts.push({ x, y, vx: Math.cos(ang + rand(-1, 1)) * rand(30, 120), vy: Math.sin(ang + rand(-1, 1)) * rand(30, 120), t: rand(.2, .45), c: '#d01040' });
}
function spark(x, y) { for (let i = 0; i < 4; i++) parts.push({ x, y, vx: rand(-70, 70), vy: rand(-70, 70), t: rand(.1, .25), c: '#ffe14d' }); }

/* ---------- flowfield ---------- */
function updFlow() {
  const src = aliveP(); if (!src.length) src.push(player);
  const q = src.map(p => Math.floor(p.y / TS) * MW + Math.floor(p.x / TS)), key = q.join(','); if (key === flowTile) return; flowTile = key;
  flow.fill(-1); q.forEach(i => { flow[i] = 0; }); let h = 0;
  while (h < q.length) { const c = q[h++], cx = c % MW, cy = (c / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (isSolidFlow(nx, ny)) continue; const ni = ny * MW + nx; if (flow[ni] < 0) { flow[ni] = flow[c] + 1; q.push(ni); } } }
}
function flowTarget(e) {
  const tx = Math.floor(e.x / TS), ty = Math.floor(e.y / TS), cur = flow[ty * MW + tx]; if (cur < 0) return null;
  let best = cur, bx = -1, by = -1;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue; const nx = tx + dx, ny = ty + dy; if (isSolidFlow(nx, ny)) continue; if (dx && dy && (isSolidFlow(tx + dx, ty) || isSolidFlow(tx, ty + dy))) continue;
    const v = flow[ny * MW + nx]; if (v >= 0 && v < best) { best = v; bx = nx; by = ny; }
  }
  return bx < 0 ? null : { x: bx * TS + TS / 2, y: by * TS + TS / 2 };
}

/* ---------- combate ---------- */
function addScore(base, x, y, label) {
  combo++; comboT = 3; maxCombo = Math.max(maxCombo, combo);
  const pts = Math.round(base * (1 + (combo - 1) * .5)); score += pts; comboPts += pts;
  if (combo >= 2) announceCombo(combo);
  pops.push({ x, y: y - 8, t: 1, txt: '+' + pts + (label ? ' ' + label : ''), c: combo > 2 ? '#ff2d95' : '#ffe14d' });
}
const COMBO_TIERS = { 2: 'COMBO x2', 3: '¡TRIPLE! x3', 4: '¡x4 EN RACHA!', 5: '¡x5 IMPARABLE!', 6: '¡x6 SALVAJE!', 8: '¡x8 BRUTAL!', 10: '¡x10 LEYENDA!' };
let comboTimer = null;
function comboBanner(txt, cls) {
  let el = $('combo-pop'); if (!el) { el = document.createElement('div'); el.id = 'combo-pop'; document.body.appendChild(el); }
  el.textContent = txt; el.className = ''; void el.offsetWidth; el.className = 'on ' + cls; clearTimeout(comboTimer); comboTimer = setTimeout(() => el.classList.remove('on'), cls === 'bank' ? 1900 : 1100);
}
function announceCombo(n) { const t = COMBO_TIERS[n] || (n > 10 ? '¡x' + n + '! ¡INCREÍBLE!' : 'COMBO x' + n); comboBanner(t, 'up'); if (AC && !muted) comboSfx(n); }
function creditCombo(n, pts) { comboBanner('COMBO x' + n + ' ACREDITADO +' + pts, 'bank'); if (AC && !muted) { const t = AC.currentTime; tone(880, t, .1, 'triangle', .15); tone(1320, t + .09, .2, 'triangle', .15); } }
function killEnemy(e, ang, how) {
  if (e.dead || e.beaten) return; e.dead = true; e.hp = 0; e.state = 'dead'; kills++;
  e.dvx = Math.cos(ang) * 90; e.dvy = Math.sin(ang) * 90; e.dang = ang;
  if (e.t.revive && how !== 'exec' && how !== 'blast' && !e.revived) e.reviveT = 5;
  modOnKill(e);
  splat(e.x, e.y, ang, how === 'exec' ? 22 : 14, true); shake = Math.max(shake, how === 'exec' ? 5 : 3); sfx(how === 'exec' ? 'kill' : 'hit');
  if (W[e.weapon] && !W[e.weapon].nodrop) items.push({ x: e.x + Math.cos(ang) * 6, y: e.y + Math.sin(ang) * 6, k: e.weapon, ammo: e.ammo, ang: rand(0, 6.28) });
  addScore(e.t.boss ? 1000 : 100, e.x, e.y, how === 'exec' ? 'REMATE' : '');
  if (e.t.boss) setMsg('¡EL REY CAYÓ!', 2);
  checkCleared();
}
function checkCleared() { if (!cleared && !lvl.boss && allEnemies().every(q => q.dead && !(q.reviveT > 0))) { cleared = true; setMsg('¡ZONA LIMPIA! VOLVÉ AL AUTO', 5.5); sfx('win'); } }
function damageEnemy(e, n, ang, how) {
  if (!targetable(e)) return;
  if (e.invuln > 0) { e.hurt = .05; spark(e.x, e.y); return; }
  e.hp -= n; e.hurt = .1; e.state = e.state === 'idle' ? 'hunt' : e.state; e.lost = 0;
  splat(e.x, e.y, ang, 5, false);
  if (e.hp <= 0 && (e.t.sr || e.t.mb)) beatBoss(e); else if (e.hp <= 0) killEnemy(e, ang, how); else { sfx('hit'); moveEnt(e, Math.cos(ang) * 3, Math.sin(ang) * 3); }
}
function killPlayer(ang) {
  if (player.dead || state !== 'play') return; if (modShield()) return; player.dead = true; splat(player.x, player.y, ang, 24, true); shake = 8; sfx('die');
  player.rev = 0; if (players.some(q => !q.dead)) { pops.push({ x: player.x, y: player.y - 16, t: 1.6, txt: 'J' + (player.slot + 1) + ' CAYÓ', c: PAD_PLAYER_COLORS[player.slot] }); return; }
  state = 'dead'; combo = 0; comboPts = 0; modOnDeath(); setTimeout(() => { if (state === 'dead') { showScreen('dead'); const tn = $('dead').querySelector('.tiny'); if (tn) tn.textContent = ckpt && ckpt.lvl === lvlIdx ? 'clic o R para reaparecer en el piso ' + (ckpt.floor + 1) : 'clic o R para reintentar'; } }, 450);
}
function noiseAt(x, y, radius) {
  for (const e of enemies) { if (e.dead || e.down > 0 || e.state === 'hunt') continue; const d = Math.hypot(e.x - x, e.y - y); const r = los(e.x, e.y, x, y) ? radius : radius * .55; if (d < r) { e.state = 'hunt'; e.react = rand(.3, .7); e.lost = 0; } }
}
function fireBullet(x, y, ang, def, owner) {
  const a = ang + rand(-def.spread, def.spread), sp = def.speed * (owner === 'e' ? .85 : 1);
  const pierce = owner === 'p' && !!def.pierce;
  bullets.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: def.life, owner, pierce, hits: pierce ? new Set() : null, col: def.col, fire: !!def.fire, splash: def.splash || 0, stun: !!def.stun, ball: !!def.ball });
}
function playerAttack() {
  if (player.cd > 0 || player.dead) return;
  const wk = player.weapon ? player.weapon.k : 'fists', def = W[wk];
  if (def.grenade) {
    if (player.weapon.ammo <= 0) { sfx('empty'); player.cd = .25; setMsg('SIN GRANADAS — ARROJALA', 1); return; }
    player.weapon.ammo--; player.cd = def.cd; sfx('throw');
    const ap = aimPt(), wx = ap.x, wy = ap.y, v0 = clamp(Math.hypot(wx - player.x, wy - player.y) * 1.05, 90, 260);
    grenades.push({ x: player.x + Math.cos(player.ang) * 9, y: player.y + Math.sin(player.ang) * 9, vx: Math.cos(player.ang) * v0, vy: Math.sin(player.ang) * v0, t: 1.5, R: def.R || 52, k: wk });
    return;
  }
  if (def.gun) {
    if (player.weapon.ammo <= 0) { sfx('empty'); player.cd = .25; setMsg('SIN BALAS — ARROJALA', 1); return; }
    player.weapon.ammo--; player.cd = def.cd; player.flash = .06;
    const mx = player.x + Math.cos(player.ang) * (def.len + 8), my = player.y + Math.sin(player.ang) * (def.len + 8);
    for (let i = 0; i < def.pellets; i++) fireBullet(mx, my, player.ang, def, 'p');
    sfx(def.sfx || (wk === 'rifle' ? 'shotgun' : wk)); shake = Math.max(shake, def.kick || 1.6); noiseAt(player.x, player.y, def.noise);
    moveEnt(player, -Math.cos(player.ang) * (def.kick ? 3 : 1), -Math.sin(player.ang) * (def.kick ? 3 : 1));
  } else {
    player.cd = def.cd; player.swing = def.sw || .16; player.swingDur = player.swing; player.swingAng = player.ang; player.swingHit = new Set(); player.sweeping = true;
    sfx('swing'); noiseAt(player.x, player.y, 60); meleeSweep();
  }
}
// Hitbox melee: el arma barre un sector durante el golpe y golpea cuando la hoja alcanza el círculo del enemigo
function meleeLos(e) {
  const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, r = e.r * .8;
  return [0, 1, -1].some(k => los(player.x, player.y, e.x + nx * k * r, e.y + ny * k * r));
}
function meleeSweep() {
  const wk = player.weapon ? player.weapon.k : 'fists', def = W[wk];
  if (!player.swingHit) return;
  const prog = clamp(1 - player.swing / player.swingDur, 0, 1);
  if (wk === 'fists' && prog < .3) return;
  const lead = -def.arc / 2 + prog * def.arc; let hit = false;
  for (const e of enemies) {
    if (!targetable(e) || player.swingHit.has(e)) continue;
    const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy); if (d > def.range + e.r) continue;
    const a = Math.atan2(dy, dx); let inArc;
    if (wk === 'fists') { const px = player.x + Math.cos(player.swingAng) * (def.range - 4), py = player.y + Math.sin(player.swingAng) * (def.range - 4); inArc = Math.hypot(e.x - px, e.y - py) < e.r + 8; }
    else { const th = angDiff(a, player.swingAng), dl = d > e.r ? Math.asin(Math.min(1, e.r / d)) : Math.PI; inArc = th - dl <= lead && th + dl >= -def.arc / 2; }
    if (!inArc || !meleeLos(e)) continue;
    player.swingHit.add(e); hit = true;
    if (e.down > 0) killEnemy(e, a, 'exec');
    else if (def.stun) { if (e.t.boss) damageEnemy(e, 1, a); else { e.down = 3; e.state = 'hunt'; e.hurt = .15; moveEnt(e, Math.cos(a) * 8, Math.sin(a) * 8); splat(e.x, e.y, a, 4); sfx('hit'); shake = 3; pops.push({ x: e.x, y: e.y - 10, t: .8, txt: '¡NOQUEADO!', c: '#19e3ff' }); } }
    else damageEnemy(e, def.dmg, a, 'melee');
  }
  for (const b of barrels.slice()) {
    const dx = b.x - player.x, dy = b.y - player.y, d = Math.hypot(dx, dy); if (d > def.range + 10) continue;
    if (Math.abs(angDiff(Math.atan2(dy, dx), player.swingAng)) < Math.max(def.arc / 2, .6) + .3) { explodeBarrel(b); hit = true; }
  }
  modMeleeCrush(wk, def);
  if (hit) shake = Math.max(shake, 3);
}
// ---------- explosiones, barriles, granadas, escaleras y puertas ----------
function explode(x, y, R) {
  expl.push({ x, y, t: .4, R }); sfx('shotgun'); sfx('kill'); shake = Math.max(shake, 12); noiseAt(x, y, 420);
  const g2 = blood.getContext('2d'); g2.fillStyle = 'rgba(15,8,8,.7)'; g2.beginPath(); g2.ellipse(x, y, R * .7, R * .6, 0, 0, 7); g2.fill();
  for (let i = 0; i < 24; i++) { const a = rand(0, 6.28), sp = rand(40, 200); parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: rand(.2, .5), c: Math.random() < .5 ? '#ff9a3c' : '#ffe14d' }); }
  for (const e of enemies) { if (!targetable(e)) continue; if (Math.hypot(e.x - x, e.y - y) < R + e.r && los(x, y, e.x, e.y)) damageEnemy(e, e.t.boss ? 5 : 12, Math.atan2(e.y - y, e.x - x), 'blast'); }
  for (const p of players) if (!p.dead && Math.hypot(p.x - x, p.y - y) < R + p.r && los(x, y, p.x, p.y)) withP(p, killPlayer, Math.atan2(p.y - y, p.x - x));
  for (const b of barrels.slice()) if (Math.hypot(b.x - x, b.y - y) < R + 10) explodeBarrel(b);
  flowTile = -1;
}
function explodeBarrel(b) { const i = barrels.indexOf(b); if (i < 0) return; barrels.splice(i, 1); grid[b.ty * MW + b.tx] = 0; explode(b.x, b.y, 46); }
function hitTile(x, y, px, py) {
  if (tileVal(x, y) === 4) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS), b = barrels.find(q => q.tx === tx && q.ty === ty); if (b) { explodeBarrel(b); return; } }
  spark(px, py);
}
function throwGrenadeAt(e, tgt) {
  const a = Math.atan2(tgt.y - e.y, tgt.x - e.x), v0 = clamp(dist(e, tgt) * 1.05, 80, 260); sfx('throw');
  grenades.push({ x: e.x + Math.cos(a) * 12, y: e.y + Math.sin(a) * 12, vx: Math.cos(a) * v0, vy: Math.sin(a) * v0, t: 1.4 });
}
function openDoor(d) { d.open = true; grid[d.ty * MW + d.tx] = 0; flowTile = -1; sfx('swing'); }
/* ---------- checkpoint al cambiar de piso ---------- */
let ckpt = null;
function cloneCanvas(c) { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; }
function takeCheckpoint() {
  ckpt = { lvl: lvlIdx, floor: curFloor, px: player.x, py: player.y, weapon: player.weapon ? { ...player.weapon } : null, pw: players.map(p => p.weapon ? { ...p.weapon } : null), score, kills, total, maxCombo, cleared, bossBeaten,
    floors: floors.map(f => ({ grid: f.grid.slice(), enemies: structuredClone(f.enemies), items: structuredClone(f.items), doors: f.doors.map(d => ({ ...d })), barrels: f.barrels.map(b => ({ ...b })), blood: cloneCanvas(f.blood) })) };
}
function respawn() { // vuelve a la última llegada a un piso, con el estado del nivel tal como estaba en ese momento
  const c = ckpt; if (!c || c.lvl !== lvlIdx) { restart(); return; }
  floors.forEach((f, i) => { const q = c.floors[i]; f.grid = q.grid.slice(); f.enemies = structuredClone(q.enemies); f.items = structuredClone(q.items); f.doors = q.doors.map(d => ({ ...d })); f.barrels = q.barrels.map(b => ({ ...b })); f.bullets = []; f.thrown = []; f.grenades = []; f.blood = cloneCanvas(q.blood); });
  players = slotsNow().map((s, i) => { const p = mkPlayer(s, c.px + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9 : 0), c.py, c.pw && c.pw[i] ? { ...c.pw[i] } : null); p.stairLock = true; return p; }); player = players[0]; ctl = player.ctl; players.forEach(p => resolve(p));
  score = c.score; kills = c.kills; total = c.total; maxCombo = c.maxCombo; cleared = c.cleared; bossBeaten = c.bossBeaten; combo = 0; comboT = 0; comboPts = 0; shake = 0; pendingScene = 0;
  grid = null; loadFloor(c.floor); cam = { x: player.x - VW / 2, y: player.y - VH / 2 };
  MR.shield = 0; MR.fx = []; MR.cannonCd = 0; MR.spellCd = 0; MR.fish.forEach((f, i) => { f.x = player.x + (i - 1) * 14; f.y = player.y + 10; f.dashT = 0; f.chg = 0; f.force = null; });
  beginPlay(); setMsg('CHECKPOINT · PISO ' + (curFloor + 1), 1.8);
}
function useStairs(s) {
  if (!s.to) return; loadFloor(s.to.floor); players.forEach((p, i) => { p.x = s.to.x + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9 : 0); p.y = s.to.y; p.stairLock = true; p.tps = ++tpC; p.click = false; if (p.dead) { p.dead = false; p.rev = 0; } resolve(p); }); mouse.click = false;
  cam.x = player.x - VW / 2; cam.y = player.y - VH / 2; sfx('pickup'); setMsg('PISO ' + (curFloor + 1) + ' · CHECKPOINT', 1.5); takeCheckpoint();
}
function spawnGuards(types) {
  const f = floors[curFloor]; const pts = f.spawns.length ? f.spawns.slice() : [];
  types.forEach((c, i) => {
    let pt = pts.length ? pts[i % pts.length] : null;
    if (!pt) for (let k = 0; k < 80 && !pt; k++) { const x = rand(2, MW - 2) * TS, y = rand(2, MH - 2) * TS; if (!solidAt(x, y) && dist({ x, y }, player) > 140) pt = { x, y }; }
    if (!pt) return; const e = mkEnemy(pt.x, pt.y, c); e.state = 'hunt'; e.react = .7; enemies.push(e); total++;
  });
}
function srTick(e, dt) {
  e.invuln = Math.max(0, (e.invuln || 0) - dt); if (!e.phase) e.phase = 1;
  const ph = e.hp > 24 ? 1 : e.hp > 12 ? 2 : 3;
  if (ph > e.phase) {
    e.phase = ph; e.invuln = 1.6; e.hurt = .12; shake = 10; sfx('die');
    if (ph === 2) { e.weapon = 'shotgun'; setMsg('¡FASE 2! LLEGAN REFUERZOS', 2.5); spawnGuards(['G', 'G', 'E']); }
    else { e.weapon = 'smg'; e.rage = 1.45; e.gren = 2; setMsg('¡FASE 3! EL SR. PITBULL SE ENFURECE', 2.5); }
  }
  if (e.phase === 3 && e.sees && !player.dead) { e.gren -= dt; if (e.gren <= 0) { e.gren = 4.2; throwGrenadeAt(e, player); } }
  return e.invuln > 0;
}
function beatBoss(e) {
  e.hp = 1; e.beaten = true; e.down = 1e9; e.state = 'beaten'; bossBeaten = true; cleared = true;
  for (const f of floors) for (const o of f.enemies) if (o !== e && !o.dead) o.down = 1e9;
  bullets.length = 0; grenades.length = 0; splat(e.x, e.y, rand(0, 6.28), 18, true); shake = 12; sfx('kill'); setMsg('¡' + (e.t.name || 'SR. PITBULL') + ' CAYÓ!', 3); pendingScene = 1.6;
}
function throwWeapon() {
  if (!player.weapon || player.dead) return; const w = player.weapon; player.weapon = null; sfx('throw');
  thrown.push({ x: player.x + Math.cos(player.ang) * 10, y: player.y + Math.sin(player.ang) * 10, vx: Math.cos(player.ang) * 330, vy: Math.sin(player.ang) * 330, k: w.k, ammo: w.ammo, rot: 0, life: .55 });
  player.cd = Math.max(player.cd, .15);
}
function nearestItem() {
  let best = null, bd = 22; for (const it of items) { const d = Math.hypot(it.x - player.x, it.y - player.y); if (d < bd) { bd = d; best = it; } } return best;
}
function pickup() {
  const it = nearestItem(); if (!it || player.dead) return;
  items.splice(items.indexOf(it), 1);
  if (player.weapon) items.push({ x: player.x + Math.cos(player.ang) * 12, y: player.y + Math.sin(player.ang) * 12, k: player.weapon.k, ammo: player.weapon.ammo, ang: rand(0, 6.28) });
  player.weapon = { k: it.k, ammo: it.ammo }; sfx('pickup');
}

/* ---------- IA ---------- */
function canSee(e) {
  if (player.dead) return false; const d = dist(e, player), maxD = e.t.boss ? 300 : e.weapon === 'rifle' ? 360 : 250; if (d > maxD) return false;
  if (d > 56 && Math.abs(angDiff(Math.atan2(player.y - e.y, player.x - e.x), e.ang)) > 1.0) return false;
  return los(e.x, e.y, player.x, player.y);
}
function steer(e, tx, ty, spd, dt, face) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 1) return;
  moveEnt(e, dx / d * spd * dt, dy / d * spd * dt); e.walk += spd * dt * .22; if (face) e.ang = turnToward(e.ang, Math.atan2(dy, dx), dt * 7);
}
function rifleAI(e, dt, toP, d) {
  const def = W.rifle;
  if (e.sees) {
    e.ang = turnToward(e.ang, toP, dt * (e.aim > .3 ? 1.5 : 6));
    if (d > 250) { const t = flowTarget(e) || player; steer(e, t.x, t.y, e.spd * .8, dt, false); }
    else if (d < 130) steer(e, e.x - Math.cos(toP) * 20, e.y - Math.sin(toP) * 20, e.spd, dt, false);
    if (e.react <= 0) e.aim += dt;
    if (e.aim > 1.15 && e.cd <= 0 && Math.abs(angDiff(toP, e.ang)) < .15) {
      fireBullet(e.x + Math.cos(e.ang) * 16, e.y + Math.sin(e.ang) * 16, e.ang, { ...def, spread: .005 }, 'e'); e.flash = .08; sfx('shotgun'); noiseAt(e.x, e.y, 260); e.aim = 0; e.cd = 1.4; e.react = .4;
    }
  } else { e.aim = 0; const t = flowTarget(e); if (t) steer(e, t.x, t.y, e.spd, dt, true); }
  e.flash = Math.max(0, (e.flash || 0) - dt);
}
function updEnemy(e, dt) {
  if (e.dead) { if (e.dvx) { e.x += e.dvx * dt; e.y += e.dvy * dt; resolve(e); e.dvx *= .86; e.dvy *= .86; if (Math.abs(e.dvx) + Math.abs(e.dvy) < 2) e.dvx = e.dvy = 0; } return; }
  e.hurt = Math.max(0, e.hurt - dt);
  if (e.down > 0) { e.down -= dt; return; }
  if (e.t.sr && srTick(e, dt)) return;
  if (e.t.mb && modBossTick(e, dt)) return;
  e.cd -= dt; e.react -= dt; e.vt -= dt;
  if (e.vt <= 0) { e.vt = .1; e.sees = canSee(e); }
  const spd = e.spd * (e.rage || 1), def = W[e.weapon], d = dist(e, player);
  if (e.sees && e.state !== 'hunt') { e.state = 'hunt'; e.react = rand(.35, .6); for (const o of enemies) if (o !== e && !o.dead && o.state === 'idle' && dist(o, e) < 130) { o.state = 'hunt'; o.react = rand(.4, .8); } }
  if (e.state === 'idle') {
    e.scan += dt; if (e.sentry) { e.ang += Math.sin(e.scan * .8) * dt * .7; }
    else { e.wt -= dt; if (e.wt <= 0) { e.wt = rand(1.5, 3.5); const a = rand(0, 6.28), r = rand(30, 90); const nx = e.x + Math.cos(a) * r, ny = e.y + Math.sin(a) * r; if (!solidAt(nx, ny) && los(e.x, e.y, nx, ny)) { e.wx = nx; e.wy = ny; } }
      if (Math.hypot(e.wx - e.x, e.wy - e.y) > 4) steer(e, e.wx, e.wy, spd * .45, dt, true); else e.ang += Math.sin(e.scan) * dt * .6; }
    return;
  }
  // hunt
  if (e.sees) e.lost = 0; else { e.lost += dt; if (e.lost > 12) { e.state = 'idle'; e.wx = e.x; e.wy = e.y; return; } }
  const toP = Math.atan2(player.y - e.y, player.x - e.x);
  if (def.melee) {
    if (e.atk > 0) { e.atk -= dt; e.ang = turnToward(e.ang, toP, dt * 4); if (e.atk <= 0) { e.cd = e.t.small ? .5 : .8; e.swingT = .18; sfx('swing'); if (dist(e, player) < (e.t.reach || 24) + 6 + player.r && !player.dead) killPlayer(toP); } return; }
    if (e.sees && d < (e.t.reach || 24) + player.r && e.react <= 0 && e.cd <= 0) { e.atk = e.t.wind || .28; return; }
    if (e.sees && d < 90) steer(e, player.x, player.y, spd * (e.react > 0 ? .3 : 1.15), dt, true);
    else { const t = flowTarget(e); if (t) steer(e, t.x, t.y, spd, dt, true); }
    if (e.sees) e.ang = turnToward(e.ang, toP, dt * 8);
  } else if (e.weapon === 'rifle') { rifleAI(e, dt, toP, d);
  } else {
    const want = e.weapon === 'shotgun' ? 85 : e.weapon === 'smg' ? 120 : 150;
    if (e.sees) {
      e.ang = turnToward(e.ang, toP, dt * (e.react > 0 ? 3 : 7));
      if (d > want + 25) { const t = d < 140 ? player : (flowTarget(e) || player); steer(e, t.x, t.y, spd, dt, false); }
      else if (d < want - 35) steer(e, e.x - Math.cos(toP) * 20, e.y - Math.sin(toP) * 20, spd * .7, dt, false);
      else steer(e, e.x - Math.sin(toP) * e.strafe * 20, e.y + Math.cos(toP) * e.strafe * 20, spd * .5, dt, false);
      if (e.react <= 0 && Math.abs(angDiff(toP, e.ang)) < .25) {
        if (e.burstCd > 0) e.burstCd -= dt;
        else if (e.cd <= 0) {
          const mx = e.x + Math.cos(e.ang) * 14, my = e.y + Math.sin(e.ang) * 14; const pel = def.pellets;
          for (let i = 0; i < pel; i++) fireBullet(mx, my, e.ang, { ...def, spread: def.spread + .03 }, 'e');
          sfx(def.sfx || e.weapon); e.flash = .06; e.cd = def.ecd || (e.weapon === 'smg' ? .11 : e.weapon === 'shotgun' ? 1.5 : .7); noiseAt(e.x, e.y, 200);
          if (e.weapon === 'smg') { e.burst++; if (e.burst >= 4) { e.burst = 0; e.burstCd = e.t.boss ? .6 : 1.0; e.strafe *= Math.random() < .5 ? -1 : 1; } }
        }
      }
    } else { const t = flowTarget(e); if (t) steer(e, t.x, t.y, spd, dt, true); }
  }
  e.flash = Math.max(0, (e.flash || 0) - dt); e.swingT = Math.max(0, (e.swingT || 0) - dt);
}

/* ---------- actualización ---------- */
function playerMove(dt) { // movimiento y puntería del jugador actual (teclado/mouse o mando)
  if (typeof NET !== 'undefined' && netUiBlocked()) return;
  let mx, my, mag = 1, idx = ctl === 'kb' ? -1 : +ctl.slice(3);
  const ts = ctl === 'kb' && typeof touchState === 'function' ? touchState() : null; // palancas de la pantalla táctil
  if (idx < 0) { mx = (isAct('right') ? 1 : 0) - (isAct('left') ? 1 : 0); my = (isAct('down') ? 1 : 0) - (isAct('up') ? 1 : 0); if (ts && ts.m > 0) { mx = ts.x; my = ts.y; mag = ts.m; } }
  else { const v = padMove(idx); mx = v.x; my = v.y; mag = Math.min(1, Math.hypot(mx, my)); }
  const m = Math.hypot(mx, my) || 1; const spd = isAct('run') ? 210 : 112;
  const k = (mx || my ? 1 : 0) * mag;
  moveEnt(player, mx / m * spd * dt * k, my / m * spd * dt * k); if (mx || my) player.walk += spd * dt * .22 * mag;
  if (idx < 0) {
    if (ts && ts.aimOn) { player.ang = ts.ang; player.aimD = 50 + ts.am * 150; player.aimT = 0; }
    else if (ts && ts.auto) { player.ang = ts.auto.ang; player.aimD = clamp(ts.auto.d, 40, 220); player.aimT = 0; }
    else if (ts && ts.live) { player.aimT += dt; if ((mx || my) && player.aimT > .3) player.ang = turnToward(player.ang, Math.atan2(my, mx), dt * 10); }
    else { const ap = aimPt(); player.ang = Math.atan2(ap.y - player.y, ap.x - player.x); }
  }
  else {
    const a = padAim(idx); player.aimT += dt;
    if (a.m > 0) { player.ang = Math.atan2(a.y, a.x); player.aimD = 50 + a.m * 150; player.aimT = 0; }
    else if ((mx || my) && player.aimT > 1) player.ang = turnToward(player.ang, Math.atan2(my, mx), dt * 10);
  }
}
function playerStep(dt) {
  if (!player.dead) {
    const ox = player.x, oy = player.y;
    if (ctl === 'net') { const n = player.net; if (n && n.ak === player.tps) { player.x = n.x; player.y = n.y; } if (n) { player.ang = n.ang; player.walk = n.walk; } }
    else playerMove(dt);
    player.cd -= dt; player.swing = Math.max(0, player.swing - dt); player.flash = Math.max(0, player.flash - dt);
    if (player.sweeping) { meleeSweep(); if (player.swing <= 0) player.sweeping = false; }
    const def = W[player.weapon ? player.weapon.k : 'fists'], kb = ctl === 'kb', blk = ctl !== 'net' && typeof NET !== 'undefined' && netUiBlocked();
    const fire = !blk && ((kb ? mouse.click : player.click) || (isAct('attack') && def.auto)); if (fire) playerAttack();
    if (kb) mouse.click = false; else player.click = false;
    if (Math.hypot(player.x - ox, player.y - oy) > .05 || fire || isAct('attack')) player.idle = 0; else player.idle += dt;
  }
}
// cooperativo: revivir, mantener a todos en pantalla
function coopStep(dt) {
  const live = aliveP();
  for (const p of players) if (p.dead && !p.gone && live.length) { p.rev += dt; if (p.rev >= 10) { const q = live[0]; p.dead = false; p.rev = 0; p.x = q.x + 10; p.y = q.y; p.tps = ++tpC; resolve(p); p.weapon = null; p.stairLock = true; sfx('pickup'); pops.push({ x: p.x, y: p.y - 16, t: 1.4, txt: 'J' + (p.slot + 1) + ' VUELVE', c: PAD_PLAYER_COLORS[p.slot] }); } }
  for (const p of live) { if (p.idle >= 6) continue; p.x = clamp(p.x, cam.x + 10, cam.x + VW - 10); p.y = clamp(p.y, cam.y + 10, cam.y + VH - 10); resolve(p); }
}
function update(dt) {
  clock += dt; tAcc += dt;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) { if (combo >= 2) creditCombo(combo, comboPts); combo = 0; comboPts = 0; } }
  // jugadores
  for (const p of players) withP(p, playerStep, dt);
  if (players.length > 1) coopStep(dt);
  for (const e of enemies) if (!e.dead && e.x === e.x && solidAt(e.x, e.y)) resolve(e); // un enemigo (o su cuerpo) incrustado en una pared se vuelve a sacar: si no, la zona nunca se limpia
  // puertas y escaleras
  for (const d of doors) { if (d.open) continue; let near = players.some(p => !p.dead && Math.hypot(p.x - d.x, p.y - d.y) < 22); if (!near) for (const e of enemies) if (!e.dead && e.state === 'hunt' && e.down <= 0 && Math.hypot(e.x - d.x, e.y - d.y) < 22) { near = true; break; } if (near) openDoor(d); }
  if (car) { const o = car.open; car.want = players.some(p => !p.dead && Math.hypot(p.x - (car.gx * TS + TS / 2), p.y - (car.gy * TS + TS / 2)) < 34) ? 1 : 0; car.open = clamp(o + (car.want ? 1 : -1) * dt * 4, 0, 1); if ((o === 0) !== (car.open === 0) || (o === 1) !== (car.open === 1)) sfx('swing'); }
  { let hit = null; for (const p of players) { let nearS = false; for (const s of stairs) { const d = Math.hypot(p.x - s.x, p.y - s.y); if (d < 20) nearS = true; if (!hit && !p.stairLock && !p.dead && d < 11) hit = s; } if (!nearS) p.stairLock = false; } if (hit) useStairs(hit); }
  updFlow(); modUpdate(dt);
  for (const c of civs) updCiv(c, dt);
  for (const e of enemies) { if (players.length > 1 && !e.dead) withP(nearestAlive(e.x, e.y), updEnemy, e, dt); else updEnemy(e, dt); }
  // separación entre enemigos
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) { const a = enemies[i], b = enemies[j]; if (a.dead || b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 0 && d < 16) { const p = (16 - d) / 2; moveEnt(a, -dx / d * p, -dy / d * p); moveEnt(b, dx / d * p, dy / d * p); } }
  // balas
  for (const b of bullets) {
    b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (solidAt(b.x, b.y)) { b.life = 0; hitTile(b.x, b.y, b.px, b.py); if (b.fire && b.splash && b.owner === 'p') fireBlast(b.px, b.py, b.splash, b.ball ? 12 : 5); continue; }
    if (b.owner === 'p') { for (const e of enemies) { if (!targetable(e) || (b.hits && b.hits.has(e))) continue; if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + 1) { const a = Math.atan2(b.vy, b.vx); if (b.pierce) b.hits.add(e); else b.life = 0; if (b.stun) { if (e.t.boss) damageEnemy(e, 1, a, 'shot'); else { e.down = Math.max(e.down, 2.2); e.state = 'hunt'; e.hurt = .1; pops.push({ x: e.x, y: e.y - 10, t: .8, txt: '¡NOQUEADO!', c: '#19e3ff' }); } } else if (e.down > 0 && !e.t.boss) killEnemy(e, a, 'shot'); else damageEnemy(e, b.pierce ? 3 : 1, a, 'shot'); if (b.fire && b.splash) fireBlast(b.x, b.y, b.splash, b.ball ? 12 : 5); if (!b.pierce) break; } } }
    else { for (const p of players) if (!p.dead && Math.hypot(p.x - b.x, p.y - b.y) < p.r) { b.life = 0; withP(p, killPlayer, Math.atan2(b.vy, b.vx)); break; } }
  }
  bullets = bullets.filter(b => b.life > 0);
  // armas arrojadas
  for (const t of thrown) {
    t.x += t.vx * dt; t.y += t.vy * dt; t.life -= dt; t.rot += dt * 24;
    if (solidAt(t.x, t.y)) { const hx = t.x, hy = t.y; t.x -= t.vx * dt; t.y -= t.vy * dt; t.vx = t.vy = 0; t.life = 0; hitTile(hx, hy, t.x, t.y); }
    else for (const e of enemies) {
      if (!targetable(e) || t.vx === 0 || Math.hypot(e.x - t.x, e.y - t.y) > e.r + 4) continue; const a = Math.atan2(t.vy, t.vx);
      if (W[t.k].melee) damageEnemy(e, 3, a, 'thrown'); else if (e.t.boss) damageEnemy(e, 1, a, 'thrown'); else if (e.down > 0) killEnemy(e, a, 'exec'); else { e.down = 2.5; e.hurt = .15; sfx('hit'); pops.push({ x: e.x, y: e.y - 10, t: .8, txt: '¡NOQUEADO!', c: '#19e3ff' }); }
      t.vx = t.vy = 0; t.life = 0; shake = 3; break;
    }
    if (t.life <= 0) { items.push({ x: t.x, y: t.y, k: t.k, ammo: t.ammo, ang: t.rot }); t.done = true; }
  }
  thrown = thrown.filter(t => !t.done);
  for (const gr of grenades) {
    gr.t -= dt; const k = Math.pow(.35, dt); gr.vx *= k; gr.vy *= k; const nx = gr.x + gr.vx * dt, ny = gr.y + gr.vy * dt;
    if (solidAt(nx, gr.y)) gr.vx *= -.5; else gr.x = nx; if (solidAt(gr.x, ny)) gr.vy *= -.5; else gr.y = ny;
    if (gr.t <= 0) { gr.done = true; explode(gr.x, gr.y, gr.R || 52); }
  }
  grenades = grenades.filter(q => !q.done);
  for (const x of expl) x.t -= dt; expl = expl.filter(x => x.t > 0);
  if (pendingScene > 0) { pendingScene -= dt; if (pendingScene <= 0) startDialogue(lvl.scene ? lvl.scene.lines : SR_SCENE, afterBoss); }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
  parts = parts.filter(p => p.t > 0);
  for (const p of pops) { p.t -= dt; p.y -= 14 * dt; } pops = pops.filter(p => p.t > 0);
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('on'); }
  // salida
  { const lv = activeP(), R = car ? 12 : 18;
    if (cleared && exitPos && aliveP().some(p => dist(p, exitPos) < R)) { if (lv.every(p => dist(p, exitPos) < 80)) winLevel(); else if (clock - (update.wt || -9) > 2) { update.wt = clock; setMsg('ESPERÁ A TU EQUIPO', 1.2); } } }
  shake *= .88; if (shake < .1) shake = 0;
}
function afterBoss() { beginPlay(); setMsg('¡VOLVÉ AL AUTO!', 3); }
function setMsg(t, dur) { const el = $('msg'); el.textContent = t; if (t) { el.classList.add('on'); msgT = dur || 2; } else { el.classList.remove('on'); msgT = 0; } }

/* ---------- render ---------- */
function render() {
  const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#07050c'; g.fillRect(0, 0, VW, VH);
  if (!lvl || state === 'menu') return;
  // cámara
  let tx, ty;
  if (players.length > 1) { const lv = activeP(), q = lv.length ? lv : players; tx = q.reduce((s, p) => s + p.x, 0) / q.length - VW / 2; ty = q.reduce((s, p) => s + p.y, 0) / q.length - VH / 2; }
  else { const wx = cam.x + mouse.x / SCALE, wy = cam.y + mouse.y / SCALE, kb = player.ctl === 'kb' && !(typeof touchLive === 'function' && touchLive()), ax = kb ? wx : player.x + Math.cos(player.ang) * player.aimD, ay = kb ? wy : player.y + Math.sin(player.ang) * player.aimD; tx = player.x + (ax - player.x) * .22 - VW / 2; ty = player.y + (ay - player.y) * .22 - VH / 2; }
  const mw = MW * TS, mh = MH * TS; tx = mw <= VW ? (mw - VW) / 2 : clamp(tx, 0, mw - VW); ty = mh <= VH ? (mh - VH) / 2 : clamp(ty, 0, mh - VH);
  cam.x += (tx - cam.x) * .15; cam.y += (ty - cam.y) * .15;
  const sx = shake ? rand(-shake, shake) : 0, sy = shake ? rand(-shake, shake) : 0;
  g.translate(-Math.round(cam.x + sx), -Math.round(cam.y + sy));
  g.drawImage(layer, 0, 0); g.drawImage(blood, 0, 0);
  // salida
  if (exitPos) {
    const on = cleared, p = (Math.sin(performance.now() / 150) + 1) / 2;
    if (!car) {
      g.fillStyle = on ? `rgba(157,255,58,${.25 + p * .3})` : 'rgba(255,255,255,.07)'; g.fillRect(exitPos.x - 12, exitPos.y - 12, 24, 24);
      g.fillStyle = '#e8e8ee'; g.fillRect(exitPos.x - 11, exitPos.y - 6, 22, 12); g.fillStyle = '#19e3ff'; g.fillRect(exitPos.x + 3, exitPos.y - 5, 6, 10);
    } else if (on) { g.fillStyle = `rgba(157,255,58,${.18 + p * .25})`; g.fillRect(exitPos.x - 12, exitPos.y - 12, 24, 24); }
    if (on) { const a = Math.atan2(exitPos.y - player.y, exitPos.x - player.x); g.save(); g.translate(player.x + Math.cos(a) * (30 + p * 4), player.y + Math.sin(a) * (30 + p * 4)); g.rotate(a); g.fillStyle = '#9dff3a'; g.beginPath(); g.moveTo(7, 0); g.lineTo(-4, -6); g.lineTo(-4, 6); g.fill(); g.restore(); }
  }
  if (car) drawCar(g, car, 0);
  drawFloorObjects(g);
  // objetos del piso
  const near = state === 'play' ? nearestItem() : null;
  for (const it of items) {
    g.save(); g.translate(Math.round(it.x), Math.round(it.y)); g.rotate(it.ang); g.translate(-W[it.k].len / 2, 0); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowOffsetX = 1; g.shadowOffsetY = 2; drawWeapon(g, it.k); g.restore();
    if (it === near) { g.strokeStyle = '#ffe14d'; g.lineWidth = 1; g.beginPath(); g.arc(it.x, it.y, 11 + Math.sin(performance.now() / 120) * 1.5, 0, 7); g.stroke(); }
  }
  // civiles
  for (const c of civs) drawCiv(g, c);
  // cadáveres y vivos
  for (const e of enemies) if (e.dead) drawEnemy(g, e);
  for (const e of enemies) if (!e.dead) drawEnemy(g, e);
  modDrawFishes(g);
  for (const t of thrown) { g.save(); g.translate(Math.round(t.x), Math.round(t.y)); g.rotate(t.rot); g.translate(-W[t.k].len / 2, 0); drawWeapon(g, t.k); g.restore(); }
  // jugador
  for (const p of players) if (p !== player) withP(p, drawPlayer, g, true);
  drawPlayer(g); modDrawFront(g);
  if (car) drawCar(g, car, 1);
  // balas
  for (const b of bullets) { if (b.col) { g.fillStyle = b.col; g.beginPath(); g.arc(b.x, b.y, b.ball ? 4 : 3.2, 0, 7); g.fill(); if (b.fire && !b.ball) { g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(b.x, b.y, 1.4, 0, 7); g.fill(); } continue; } g.strokeStyle = b.owner === 'p' ? '#ffe14d' : '#ff6a6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.px - b.vx * .012, b.py - b.vy * .012); g.lineTo(b.x, b.y); g.stroke(); }
  for (const q of grenades) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(q.x + 1, q.y + 2, 4, 3, 0, 0, 7); g.fill(); g.fillStyle = q.t < .6 && Math.floor(q.t * 14) % 2 ? '#ff3b3b' : (q.k === 'puffer' ? '#e8c23a' : '#3f6b2a'); g.beginPath(); g.arc(q.x, q.y, 3.6, 0, 7); g.fill(); g.fillStyle = '#bbb'; g.fillRect(q.x - 1, q.y - 6, 2, 3); }
  for (const x of expl) { if (x.t <= 0) continue; const k = 1 - x.t / .4; g.fillStyle = `rgba(255,${180 - k * 120 | 0},60,${.85 * (1 - k)})`; g.beginPath(); g.arc(x.x, x.y, x.R * (.4 + k * .8), 0, 7); g.fill(); g.fillStyle = `rgba(255,255,220,${.9 * (1 - k)})`; g.beginPath(); g.arc(x.x, x.y, x.R * .5 * (1 - k), 0, 7); g.fill(); }
  for (const p of parts) { g.fillStyle = p.c; g.fillRect(p.x, p.y, 2, 2); }
  // textos flotantes
  g.font = '8px "Press Start 2P", monospace'; g.textAlign = 'center';
  for (const p of pops) { g.globalAlpha = Math.min(1, p.t * 2); g.fillStyle = '#000'; g.fillText(p.txt, p.x + 1, p.y + 1); g.fillStyle = p.c; g.fillText(p.txt, p.x, p.y); } g.globalAlpha = 1;
  // mira
  if ((state === 'play' || state === 'dead') && players.some(p => p.ctl === 'kb') && !(typeof touchLive === 'function' && touchLive())) { const cx = cam.x + mouse.x / SCALE, cy = cam.y + mouse.y / SCALE, s = 5 + Math.sin(performance.now() / 120); g.strokeStyle = '#ff2d95'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, s, 0, 7); g.moveTo(cx - s - 3, cy); g.lineTo(cx - s + 2, cy); g.moveTo(cx + s - 2, cy); g.lineTo(cx + s + 3, cy); g.moveTo(cx, cy - s - 3); g.lineTo(cx, cy - s + 2); g.moveTo(cx, cy + s - 2); g.lineTo(cx, cy + s + 3); g.stroke(); }
}
function drawFloorObjects(g) {
  for (const z of floors[curFloor].zones || []) {
    if (z.type === 'dance') { const now = performance.now() / 1000; for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) { if (grid[y * MW + x] === 1) continue; const k = Math.floor(now * 2 + x + y * 2) % 4; g.fillStyle = CIV_PARTY[(x + y + k) % CIV_PARTY.length]; g.globalAlpha = .1 + .13 * (1 + Math.sin(now * 5 + x * .9 + y * 1.3)) / 2; g.fillRect(x * TS, y * TS, TS, TS); } g.globalAlpha = 1; }
    else if (z.type === 'wc' && z.sign) { g.fillStyle = '#cfe0ff'; g.fillRect(z.sign[0] * TS + 4, z.sign[1] * TS + 5, 16, 11); g.fillStyle = '#14081c'; g.font = '8px "Press Start 2P", monospace'; g.textAlign = 'center'; g.fillText('WC', z.sign[0] * TS + 12, z.sign[1] * TS + 14); }
  }
  for (const s of stairs) {
    const px = s.x - TS / 2, py = s.y - TS / 2; g.fillStyle = '#0d0a14'; g.fillRect(px, py, TS, TS);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#2b2440' : '#3b3157'; g.fillRect(px + 2, py + 2 + i * 5, TS - 4, 4); }
    g.fillStyle = lvl.pal.accent; g.beginPath();
    if (s.dir > 0) { g.moveTo(s.x, py + 4); g.lineTo(s.x - 6, py + 15); g.lineTo(s.x + 6, py + 15); } else { g.moveTo(s.x, py + TS - 4); g.lineTo(s.x - 6, py + TS - 15); g.lineTo(s.x + 6, py + TS - 15); }
    g.fill(); g.strokeStyle = lvl.pal.accent; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, TS - 1, TS - 1);
  }
  for (const d of doors) {
    const px = d.tx * TS, py = d.ty * TS;
    if (!d.open) { g.fillStyle = '#6a4a2a'; if (d.horiz) g.fillRect(px, py + 8, TS, 8); else g.fillRect(px + 8, py, 8, TS); g.fillStyle = '#9a6a3a'; if (d.horiz) g.fillRect(px, py + 9, TS, 2); else g.fillRect(px + 9, py, 2, TS); g.fillStyle = '#ffe14d'; g.fillRect(px + 10, py + 10, 3, 3); }
    else { g.fillStyle = '#6a4a2a'; if (d.horiz) g.fillRect(px, py + 9, 3, 6); else g.fillRect(px + 9, py, 6, 3); }
  }
  for (const b of barrels) {
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(b.x + 1, b.y + 2, 9, 8, 0, 0, 7); g.fill();
    g.fillStyle = '#b8321f'; g.beginPath(); g.arc(b.x, b.y, 8.5, 0, 7); g.fill(); g.fillStyle = '#e0553a'; g.beginPath(); g.arc(b.x - 1.5, b.y - 1.5, 5.5, 0, 7); g.fill();
    g.strokeStyle = '#ffe14d'; g.lineWidth = 1.6; g.beginPath(); g.arc(b.x, b.y, 8, 0, 7); g.stroke(); g.fillStyle = '#ffe14d'; g.fillRect(b.x - 1, b.y - 4, 2, 5); g.fillRect(b.x - 1, b.y + 2, 2, 2);
  }
  if (cleared && !exitPos && !player.dead) {
    const want = curFloor < exitFloor ? 1 : -1; let best = null, bd = 1e9; for (const s of stairs) if (s.dir === want) { const d = dist(player, s); if (d < bd) { bd = d; best = s; } }
    if (best) { const a = Math.atan2(best.y - player.y, best.x - player.x), p = (Math.sin(performance.now() / 150) + 1) / 2; g.save(); g.translate(player.x + Math.cos(a) * (30 + p * 4), player.y + Math.sin(a) * (30 + p * 4)); g.rotate(a); g.fillStyle = '#9dff3a'; g.beginPath(); g.moveTo(7, 0); g.lineTo(-4, -6); g.lineTo(-4, 6); g.fill(); g.restore(); }
  }
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// Volkswagen Up! blanco, vista cenital, mirando a la derecha. pass 0: carrocería; pass 1: techo (translúcido al abrir la puerta)
/* aplica al lienzo la misma simetría que se usó para poner la calle (primero se intercambian ejes, después se espeja x, después y) */
function xfTile(g, m, bw, bh) { if (m.fy) { g.translate(0, m.swap ? bw : bh); g.scale(1, -1); } if (m.fx) { g.translate(m.swap ? bh : bw, 0); g.scale(-1, 1); } if (m.swap) g.transform(0, 1, 1, 0, 0, 0); }
function drawCar(g, c, pass) {
  g.save(); g.translate(c.tx * TS, c.ty * TS); if (c.xf) xfTile(g, c.xf, 96, 48);
  if (pass === 0) {
    g.fillStyle = 'rgba(0,0,0,.4)'; rrect(g, 4, 6, 90, 42, 11); g.fill();
    g.fillStyle = '#101014'; for (const [wx, wy] of [[15, -1], [15, 44], [68, -1], [68, 44]]) g.fillRect(wx, wy, 14, 5);
    g.fillStyle = '#f2f2f4'; rrect(g, 2, 2, 92, 44, 11); g.fill(); g.strokeStyle = '#b9b9c4'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#e3e3e8'; rrect(g, 70, 4, 22, 40, 8); g.fill(); g.fillStyle = '#c9c9d2'; g.fillRect(70, 6, 1, 36);
    g.fillStyle = '#ffe9a0'; g.fillRect(90, 7, 3, 6); g.fillRect(90, 35, 3, 6); g.fillStyle = '#d3202a'; g.fillRect(2, 7, 2, 7); g.fillRect(2, 34, 2, 7);
    g.fillStyle = '#1c4fa3'; g.beginPath(); g.arc(82, 24, 4.2, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(79.6, 21.6); g.lineTo(82, 26.2); g.lineTo(84.4, 21.6); g.stroke();
    g.fillStyle = '#26323f'; g.beginPath(); g.moveTo(63, 8); g.lineTo(71, 12); g.lineTo(71, 36); g.lineTo(63, 40); g.fill(); g.beginPath(); g.moveTo(22, 9); g.lineTo(17, 12); g.lineTo(17, 36); g.lineTo(22, 39); g.fill();
    if (c.open > 0) { g.fillStyle = '#17171d'; g.fillRect(31, 7, 33, 34); g.fillStyle = '#3b3b48'; rrect(g, 49, 9, 11, 12, 3); g.fill(); rrect(g, 49, 27, 11, 13, 3); g.fill(); rrect(g, 32, 9, 8, 30, 3); g.fill(); g.fillStyle = '#2a2a34'; g.fillRect(56, 9, 3, 12); g.fillRect(56, 27, 3, 13); }
    g.fillStyle = '#dcdce4'; g.fillRect(63, -1, 4, 4); g.fillRect(63, 45, 4, 4);
    // puerta del conductor (lado norte): bisagra adelante, se abre hacia la vereda
    g.save(); g.translate(64, 3); g.rotate(c.open * 1.15); g.fillStyle = '#e9e9ef'; g.fillRect(-30, -1.5, 30, 4.5); g.strokeStyle = '#a8a8b4'; g.lineWidth = 1; g.strokeRect(-30, -1.5, 30, 4.5); g.fillStyle = '#26323f'; if (c.open > .05) g.fillRect(-26, -.5, 20, 2); g.restore();
  } else {
    g.globalAlpha = 1 - c.open * .5;
    g.fillStyle = '#fafafc'; rrect(g, 22, 6, 46, 36, 8); g.fill(); g.strokeStyle = '#cfcfd8'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#26323f'; g.fillRect(24, 9, 3, 30); g.fillRect(64, 9, 3, 30); g.fillStyle = '#ececf1'; g.fillRect(30, 22, 30, 1);
    g.globalAlpha = 1;
  }
  g.restore();
}
function drawEnemy(g, e) {
  if (e.dead && e.t.revive) { modDrawBones(g, e); return; }
  const dob = lvl.breed === 'doberman';
  const o = { x: e.x, y: e.y, ang: e.dead ? (e.dang || e.ang) + 3.14 : e.ang, fur: dob ? '#17171c' : e.t.fur, fur2: dob ? '#b5651d' : e.t.fur2, beard: dob ? '#b5762f' : '#e9dfcf', walk: e.walk, dead: e.dead, boss: e.t.boss, scale: e.t.sr ? 1.5 : e.t.boss ? 1.35 : e.t.small ? .85 : 1, bandana: dob ? '#3a6bff' : '#e8472b', hurt: e.hurt > 0, browC: dob ? '#e09a3c' : '#2a1a10' };
  if (e.t.mod) Object.assign(o, { fur: e.t.fur, fur2: e.t.fur2, beard: e.t.beard, bandana: e.t.bandana, browC: '#cfcfd6', deco: e.t.deco, body: e.t.body });
  if (e.down > 0 && !e.dead) { o.walk = 0; o.dead = false; }
  drawDog(g, o);
  if (e.dead) return;
  g.save(); g.translate(Math.round(e.x), Math.round(e.y)); g.rotate(e.ang);
  const def = W[e.weapon];
  if (e.down > 0) { g.restore(); g.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) { const a = performance.now() / 200 + i * 2.1; g.fillRect(e.x + Math.cos(a) * 8 - 1, e.y - 12 + Math.sin(a) * 3, 2, 2); } return; }
  let wa = 0; if (def.melee) { wa = e.atk > 0 ? -1.8 + (.28 - e.atk) * 2 : (e.swingT > 0 ? 1.3 - (.18 - e.swingT) * 12 : -.3); } else wa = 0;
  g.translate(7, 6); g.rotate(wa); drawWeapon(g, e.weapon);
  if (e.flash > 0) { g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(def.len + 3, 0, 4, 0, 7); g.fill(); }
  g.restore();
  if (e.weapon === 'rifle' && e.sees && e.aim > .15) { let d = 8; while (d < 330 && !solidAt(e.x + Math.cos(e.ang) * d, e.y + Math.sin(e.ang) * d)) d += 6; g.strokeStyle = `rgba(255,40,40,${.25 + Math.min(1, e.aim) * .6})`; g.lineWidth = 1; g.beginPath(); g.moveTo(e.x + Math.cos(e.ang) * 14, e.y + Math.sin(e.ang) * 14); g.lineTo(e.x + Math.cos(e.ang) * d, e.y + Math.sin(e.ang) * d); g.stroke(); }
  if (e.atk > 0 || e.warn > 0) { g.fillStyle = '#ff3b3b'; g.fillRect(e.x - 1, e.y - 18, 2, 6); g.fillRect(e.x - 1, e.y - 11, 2, 2); }
  if (e.t.boss) { const w = 30; g.fillStyle = '#000'; g.fillRect(e.x - w / 2 - 1, e.y - 24, w + 2, 5); g.fillStyle = '#ff3b3b'; g.fillRect(e.x - w / 2, e.y - 23, w * e.hp / e.t.hp, 3); }
}
function drawPlayer(g, tag) {
  const p = player, sk = p.skin || curSkin(), o = Object.assign(skinOpts(sk), { x: p.x, y: p.y, ang: p.ang, walk: p.walk, dead: p.dead, scale: .95 });
  drawDog(g, o);
  if (players.length > 1) { const col = PAD_PLAYER_COLORS[p.slot]; g.save(); g.fillStyle = col; g.strokeStyle = col; g.globalAlpha = p.dead ? .5 : 1; g.font = 'bold 7px monospace'; g.textAlign = 'center'; g.fillText((p.name || 'J' + (p.slot + 1)) + (p.dead && !p.name ? ' ' + Math.max(0, Math.ceil(10 - p.rev)) : ''), Math.round(p.x), Math.round(p.y) - 14);
    if (!p.dead && p.ctl !== 'kb') { g.beginPath(); g.arc(p.x + Math.cos(p.ang) * 26, p.y + Math.sin(p.ang) * 26, 2.2, 0, 7); g.stroke(); } g.restore(); }
  if (p.dead) return;
  const wk = p.weapon ? p.weapon.k : 'fists', def = W[wk];
  g.save(); g.translate(Math.round(p.x), Math.round(p.y)); g.rotate(p.ang);
  if (def.melee) {
    const prog = p.swing > 0 ? 1 - p.swing / p.swingDur : -1;
    if (prog >= 0) g.rotate(angDiff(p.swingAng, p.ang));
    if (wk === 'fists') { const ext = prog >= 0 ? Math.sin(prog * Math.PI) * 10 : 0; g.fillStyle = skinOpts(sk).hood ? '#8fd11a' : '#2a2a36'; g.beginPath(); g.arc(9 + ext, 6, 3, 0, 7); g.fill(); g.beginPath(); g.arc(9 + (prog >= 0 ? 0 : 0), -6, 3, 0, 7); g.fill(); }
    else { const a = prog >= 0 ? -def.arc / 2 + prog * def.arc : -.5; g.translate(6, 3); g.rotate(a); drawWeapon(g, wk); if (prog >= 0) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(-6, -3, def.range - 4, -.6, .1); g.stroke(); } }
  } else { g.translate(7, 5); drawWeapon(g, wk); if (p.flash > 0) { g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(def.len + 3, 0, 5, 0, 7); g.fill(); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(def.len + 3, 0, 2.5, 0, 7); g.fill(); } }
  g.restore();
}

/* ---------- HUD ---------- */
let lastWeaponKey = '#', lastAmmo = -9;
function drawIcon(k) {
  const c = $('wicon'), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
  g.save(); g.translate(c.width / 2, c.height / 2);
  if (k === 'fists') { g.fillStyle = skinOpts(curSkin()).hood ? '#8fd11a' : '#2a2a36'; g.strokeStyle = '#f4f0e6'; g.lineWidth = 2; g.beginPath(); g.arc(0, 4, 14, 0, 7); g.fill(); g.stroke(); for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(i * 8, -12, 4.5, 0, 7); g.fill(); g.stroke(); } }
  else { const s = Math.min(3.2, 80 / (W[k].len + 8)); g.scale(s, s); g.translate(-W[k].len / 2, 0); drawWeapon(g, k); }
  g.restore();
}
function updateHUD() {
  const k = player.weapon ? player.weapon.k : 'fists', def = W[k];
  if (k !== lastWeaponKey) { lastWeaponKey = k; drawIcon(k); $('wname').textContent = def.name; lastAmmo = -9; }
  const a = def.ammo ? player.weapon.ammo : -1;
  if (a !== lastAmmo) { lastAmmo = a; const el = $('wammo'); el.textContent = def.ammo ? a + ' / ' + def.ammo : '∞'; el.classList.toggle('empty', !!def.ammo && a === 0); }
  $('hud-score').textContent = score;
  $('hud-combo').textContent = combo > 1 ? 'COMBO x' + combo : '';
  const left = allEnemies().filter(e => (!e.dead && !e.beaten) || e.reviveT > 0).length; $('hud-enemies').textContent = cleared ? '¡LIMPIO!' : (lvl.mod ? 'ENEMIGOS: ' : lvl.breed === 'doberman' ? 'DÓBERMAN: ' : 'PITBULLS: ') + left; modHud();
  { let el = $('hud-coop'); if (!el) { el = document.createElement('div'); el.id = 'hud-coop'; el.style.cssText = 'position:absolute;left:50%;bottom:6px;transform:translateX(-50%);font:8px "Press Start 2P",monospace;display:flex;gap:14px;pointer-events:none;text-shadow:1px 1px #000'; $('hud').appendChild(el); }
    const h = players.length > 1 ? players.map(p => `<span style="color:${PAD_PLAYER_COLORS[p.slot]}">${p.name ? netEsc(p.name) : 'J' + (p.slot + 1)} ${p.dead ? '☠' + Math.max(0, Math.ceil(10 - p.rev)) : W[p.weapon ? p.weapon.k : 'fists'].name + (p.weapon && W[p.weapon.k].ammo ? ' ' + p.weapon.ammo : '')}</span>`).join('') : ''; if (el._h !== h) { el._h = h; el.innerHTML = h; } }
  const it = nearestItem(); $('hud-hint').textContent = it && state === 'play' ? bindLabel('pickup') + ': ' + (player.weapon ? 'CAMBIAR POR ' : 'RECOGER ') + W[it.k].name : (player.weapon ? bindLabel('throw') + ': ARROJAR' : '');
}

/* ---------- victoria / pantallas ---------- */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === id));
  $('hud').classList.toggle('hidden', !['intro', 'pause', 'dead'].includes(id));
  if (id === 'levels') renderLevels(); if (id === 'skins') renderSkins(); if (id === 'controls') renderControls(); if (id === 'settings') renderSettings(); if (id === 'mods') renderMods();
}
function hideScreens() { document.querySelectorAll('.screen').forEach(s => s.classList.remove('show')); $('hud').classList.remove('hidden'); }
function winLevel() {
  state = 'win'; sfx('win'); if (car) sfx('car'); const time = clock, bonus = Math.max(0, Math.round((lvl.par - time) * 10)); const fin = score + bonus;
  const ratio = fin / (total * 100); const rank = ratio >= 2.4 ? 'S' : ratio >= 1.8 ? 'A' : ratio >= 1.3 ? 'B' : 'C';
  const r = { fin, rank, time, bonus, bones: Math.floor(fin / 10) + 20, kills, total, maxCombo, score, car: !!car };
  finishLevel(r); if (typeof NET !== 'undefined' && NET.on && NET.role === 'host') netEvent(['win', r]);
}
function finishLevel(r) {
  state = 'win'; const online = typeof NET !== 'undefined' && NET.on;
  save.bones += r.bones; if (typeof lvlIdx === 'number') save.unlocked = Math.max(save.unlocked, lvlIdx + 2);
  if (!online) { const prev = save.best[lvlIdx]; if (!prev || r.fin > prev.score) save.best[lvlIdx] = { score: r.fin, rank: r.rank }; } persist();
  if (online) netSubmit(r);
  $('rank').textContent = r.rank; $('result').querySelector('h2').textContent = lvl.endTitle || 'NIVEL COMPLETO';
  $('res-table').innerHTML = `<tr><td>${lvl.mod ? 'Enemigos' : lvl.breed === 'doberman' ? 'Dóberman' : 'Pitbulls'}</td><td>${r.kills}/${r.total}</td></tr><tr><td>Tiempo</td><td>${r.time.toFixed(1)} s (par ${lvl.par})</td></tr><tr><td>Mejor combo</td><td>x${r.maxCombo}</td></tr><tr><td>Puntos</td><td>${r.score} + ${r.bonus} de tiempo</td></tr><tr><td>Huesos 🦴</td><td>+${r.bones}</td></tr>` + (online ? `<tr><td>Compañero</td><td>${netOthers().map(q => netEsc(q.name)).join(', ')}</td></tr>` : '');
  $('b-next').style.display = nextLevelId() != null ? '' : 'none'; setMsg('');
  setTimeout(() => { if (state === 'win') showScreen('result'); }, r.car ? 2100 : 500);
}
let introTok = 0;
function typeIntro(txt) { // el texto previo a la misión se ve completo; la voz de quien habla lo recorre con su cadencia
  const tok = ++introTok, m = /^([A-ZÁÉÍÓÚÑa-záéíóúñ. ]{2,18}):/.exec(txt), who = m ? m[1].toUpperCase() : 'NARRADOR', el = $('intro-brief'); el.textContent = txt; let pos = 0; // texto completo de entrada; solo la voz sigue el ritmo
  const step = () => { if (tok !== introTok || state !== 'intro') return; pos++; const ch = txt[pos - 1]; dlgVoice(who, ch, pos, txt); if (pos < txt.length) setTimeout(step, ',;:'.includes(ch) ? 150 : '.!?…'.includes(ch) ? 300 : 28); };
  setTimeout(step, 250);
}
function nextLevelId() { if (typeof lvlIdx === 'string') { const n = lvl.mod + ':' + (lvl.idx + 1); return MODLV[n] && modOn(lvl.mod) ? n : null; } return lvlIdx + 1 < LEVELS.length ? lvlIdx + 1 : null; }
function renderLevels() {
  const el = $('level-list'); el.innerHTML = '';
  STAGES.forEach((title, st) => {
    const h = document.createElement('div'); h.className = 'stage-title'; h.textContent = title; el.appendChild(h);
    const row = document.createElement('div'); row.className = 'stage-row'; el.appendChild(row);
    LEVELS.forEach((L, i) => {
      if ((L.stage || 0) !== st) return;
      const d = document.createElement('div'), locked = i >= save.unlocked; d.className = 'card' + (locked ? ' locked' : '');
      const n = LEVELS.slice(0, i + 1).filter(q => (q.stage || 0) === st).length;
      const b = save.best[i]; d.innerHTML = `<div class="n">${n}</div><div>${L.name}</div><div class="tiny">${(L.floors ? L.floors.length : 1)} ${(L.floors ? L.floors.length : 1) > 1 ? 'pisos' : 'piso'}</div><div class="r">${locked ? '🔒' : b ? 'RANGO ' + b.rank : '—'}</div>`;
      if (!locked) d.onclick = () => { initAudio(); startLevel(i); }; row.appendChild(d);
    });
  });
  modsEquipped().forEach(m => {
    const h = document.createElement('div'); h.className = 'stage-title'; h.style.color = MODS[m].color; h.textContent = 'MOD — ' + MODS[m].name; el.appendChild(h);
    const row = document.createElement('div'); row.className = 'stage-row'; el.appendChild(row);
    modLevelsOf(m).forEach((L, k) => {
      const d = document.createElement('div'); d.className = 'card'; d.style.borderColor = MODS[m].color; const b = save.best[L.id];
      d.innerHTML = `<div class="n" style="color:${MODS[m].color}">${k + 1}</div><div>${L.name}</div><div class="tiny">${L.floors.length} pisos</div><div class="r">${b ? 'RANGO ' + b.rank : '—'}</div>`;
      d.onclick = () => { initAudio(); startLevel(L.id); }; row.appendChild(d);
    });
  });
}
function renderSkins() {
  $('bones').textContent = save.bones; const el = $('skin-list'); el.innerHTML = '';
  SKINS.filter(s => !s.mod || modOn(s.mod)).forEach(s => {
    const d = document.createElement('div'); d.className = 'card skin-card'; const cv = document.createElement('canvas'); cv.width = 80; cv.height = 55; d.appendChild(cv);
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#2a2438'; g.fillRect(0, 0, 80, 55); g.fillStyle = '#322a45'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(i * 20, j * 20, 20, 20);
    g.save(); g.scale(2.2, 2.2); drawDog(g, Object.assign(skinOpts(s.id), { x: 18, y: 12.5, ang: -.35, walk: 0 })); g.restore();
    const t = document.createElement('div'); t.innerHTML = `<b>${s.name}</b><br><span style="opacity:.7">${s.desc}</span>`; d.appendChild(t);
    const b = document.createElement('button'), own = save.owned.includes(s.id);
    if (save.skin === s.id) { b.textContent = 'EQUIPADA'; b.disabled = true; }
    else if (own) { b.textContent = 'EQUIPAR'; b.onclick = () => { save.skin = s.id; persist(); renderSkins(); }; }
    else { b.textContent = 'COMPRAR 🦴' + s.price; b.disabled = save.bones < s.price; b.onclick = () => { if (save.bones >= s.price) { save.bones -= s.price; save.owned.push(s.id); save.skin = s.id; persist(); renderSkins(); } }; }
    d.appendChild(b); el.appendChild(d);
  });
}

/* ---------- controles configurables ---------- */
const KEY_NAMES = { ShiftLeft: 'SHIFT IZQ', ShiftRight: 'SHIFT DER', Space: 'ESPACIO', Escape: 'ESC', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse0: 'CLIC IZQ', Mouse1: 'CLIC MEDIO', Mouse2: 'CLIC DER', ControlLeft: 'CTRL IZQ', ControlRight: 'CTRL DER', AltLeft: 'ALT IZQ', AltRight: 'ALT DER', Tab: 'TAB', CapsLock: 'BLOQ MAYÚS', Enter: 'ENTER', Backspace: 'RETROCESO', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', MetaLeft: 'WIN IZQ', MetaRight: 'WIN DER', ContextMenu: 'MENÚ', PrintScreen: 'IMP PANT', ScrollLock: 'BLOQ DESP', Pause: 'PAUSA', Insert: 'INSERT', Home: 'INICIO', End: 'FIN', PageUp: 'RE PÁG', PageDown: 'AV PÁG', Delete: 'SUPR', NumLock: 'BLOQ NUM' };
addEventListener('resize', () => { const f = document.querySelector('#kb .kbf'); if (f) f.style.setProperty('--ku', kbUnit() + 'px'); });
function keyName(c) { if (!c) return '—'; if (KEY_NAMES[c]) return KEY_NAMES[c]; if (c.startsWith('Key')) return c.slice(3); if (c.startsWith('Digit')) return c.slice(5); return c.replace(/^Numpad/, 'NUM ').toUpperCase(); }
const modActive = a => !a.mod || modOn(a.mod);
const actionsFor = c => ACTIONS.filter(a => modActive(a) && save.keys[a.id].includes(c));
const isAct = id => ctl === 'kb' ? (save.keys[id].some(c => c && keys[c]) || (typeof touchHeld === 'function' && touchHeld(id))) : ctl === 'net' ? !!(player.net && player.net.h && player.net.h[id]) : padHeld(+ctl.slice(3), id);
const bindLabel = id => keyName(save.keys[id].find(Boolean) || null);
let capturing = null, returnTo = 'menu';
function startCapture(id, slot) { capturing = { id, slot }; $('capture-what').textContent = ACTIONS.find(a => a.id === id).name + (slot ? ' (opción 2)' : ' (opción 1)'); $('capture').classList.add('show'); }
function endCapture() { capturing = null; $('capture').classList.remove('show'); }
function captureCode(code) {
  const { id, slot } = capturing;
  if (code === 'Escape') { endCapture(); return; }
  if (code === 'Delete' || code === 'Backspace') save.keys[id][slot] = null;
  else { for (const a of ACTIONS) save.keys[a.id] = save.keys[a.id].map(c => c === code ? null : c); save.keys[id][slot] = code; }
  persist(); endCapture(); renderControls();
}
/* teclado completo (100 %): [código, rótulo, x, y, ancho, alto] en unidades de tecla */
const KB_FULL = (() => {
  const L = [], add = (c, l, x, y, w, h) => L.push([c, l, x, y, w || 1, h || 1]);
  const row = (y, x, list) => list.forEach(([c, l, w]) => { add(c, l, x, y, w); x += w || 1; });
  add('Escape', 'ESC', 0, 0); [[2, 1], [6.5, 5], [11, 9]].forEach(([x, n]) => { for (let i = 0; i < 4; i++) add('F' + (n + i), 'F' + (n + i), x + i, 0); });
  add('PrintScreen', 'IMP', 15.25, 0); add('ScrollLock', 'BLQ DESP', 16.25, 0); add('Pause', 'PAUSA', 17.25, 0);
  const d = n => ['Digit' + n, n, 1];
  row(1.25, 0, [['Backquote', '`', 1], ...'1234567890'.split('').map(d), ['Minus', '-', 1], ['Equal', '=', 1], ['Backspace', 'RETROC.', 2]]);
  row(2.25, 0, [['Tab', 'TAB', 1.5], ...'QWERTYUIOP'.split('').map(n => ['Key' + n, n, 1]), ['BracketLeft', '[', 1], ['BracketRight', ']', 1], ['Backslash', '\\', 1.5]]);
  row(3.25, 0, [['CapsLock', 'MAYÚS', 1.75], ...'ASDFGHJKL'.split('').map(n => ['Key' + n, n, 1]), ['Semicolon', ';', 1], ['Quote', "'", 1], ['Enter', 'ENTER', 2.25]]);
  row(4.25, 0, [['ShiftLeft', 'SHIFT', 2.25], ...'ZXCVBNM'.split('').map(n => ['Key' + n, n, 1]), ['Comma', ',', 1], ['Period', '.', 1], ['Slash', '/', 1], ['ShiftRight', 'SHIFT', 2.75]]);
  row(5.25, 0, [['ControlLeft', 'CTRL', 1.25], ['MetaLeft', 'WIN', 1.25], ['AltLeft', 'ALT', 1.25], ['Space', 'ESPACIO', 6.25], ['AltRight', 'ALT GR', 1.25], ['MetaRight', 'WIN', 1.25], ['ContextMenu', 'MENÚ', 1.25], ['ControlRight', 'CTRL', 1.25]]);
  [['Insert', 'INS'], ['Home', 'INICIO'], ['PageUp', 'RE PÁG']].forEach(([c, l], i) => add(c, l, 15.25 + i, 1.25));
  [['Delete', 'SUPR'], ['End', 'FIN'], ['PageDown', 'AV PÁG']].forEach(([c, l], i) => add(c, l, 15.25 + i, 2.25));
  add('ArrowUp', '↑', 16.25, 4.25); [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']].forEach(([c, l], i) => add(c, l, 15.25 + i, 5.25));
  const nx = 18.5;
  [['NumLock', 'BLQ NUM'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '-']].forEach(([c, l], i) => add(c, l, nx + i, 1.25));
  [[7, 2.25], [4, 3.25], [1, 4.25]].forEach(([n, y]) => { for (let i = 0; i < 3; i++) add('Numpad' + (n + i), String(n + i), nx + i, y); });
  add('NumpadAdd', '+', nx + 3, 2.25, 1, 2); add('NumpadEnter', 'ENTER', nx + 3, 4.25, 1, 2); add('Numpad0', '0', nx, 5.25, 2); add('NumpadDecimal', '.', nx + 2, 5.25);
  add('Mouse0', 'CLIC IZQ', 7.7, 6.75, 2.2); add('Mouse1', 'RUEDA', 10, 6.75, 2.2); add('Mouse2', 'CLIC DER', 12.3, 6.75, 2.2);
  return L;
})();
const KB_UNITS = 22.6;
const kbUnit = () => Math.max(20, Math.min(46, Math.floor((Math.min(innerWidth, 1400) - 64) / KB_UNITS)));
function renderControls() {
  const kb = $('kb'); kb.innerHTML = '';
  const f = document.createElement('div'); f.className = 'kbf'; f.style.setProperty('--ku', kbUnit() + 'px'); kb.appendChild(f);
  KB_FULL.forEach(([code, label, x, y, w, h]) => {
    const k = document.createElement('div'), acts = actionsFor(code); k.className = 'key' + (acts.length ? ' bound' : '');
    k.style.cssText = `left:calc(var(--ku)*${x});top:calc(var(--ku)*${y});width:calc(var(--ku)*${w} - 4px);height:calc(var(--ku)*${h} - 4px)`;
    if (acts.length) { k.style.setProperty('--c', acts[0].color); k.title = acts.map(a => a.name).join(', '); }
    k.innerHTML = `<span>${label}</span>` + (acts.length ? `<span class="ka">${acts.map(a => a.short).join('/')}</span>` : ''); f.appendChild(k);
  });
  const t = $('bind-table'); t.innerHTML = '';
  ACTIONS.filter(modActive).forEach(a => {
    const tr = document.createElement('tr'), td = document.createElement('td'); td.textContent = a.name; tr.appendChild(td);
    [0, 1].forEach(slot => { const c = document.createElement('td'), b = document.createElement('button'), v = save.keys[a.id][slot]; b.textContent = keyName(v); if (!v) b.classList.add('empty'); b.onclick = () => startCapture(a.id, slot); c.appendChild(b); tr.appendChild(c); });
    t.appendChild(tr);
  });
  renderModControls(); renderPads(); if (typeof renderTouch === 'function') renderTouch();
}
function renderSettings() { const S = save.settings; $('m-bpm').value = S.bpm; $('v-bpm').textContent = S.bpm; $('m-key').value = S.key; $('m-mode').value = S.mode; $('m-dens').value = S.dens; buildProgOptions(); $('v-dens').textContent = S.dens; document.querySelectorAll('#m-genres button').forEach(b => b.classList.toggle('on', b.dataset.g === S.genre)); if (window.renderUserPresets) renderUserPresets(); applyEQ(); $('s-music').value = save.settings.music; $('s-sfx').value = save.settings.sfx; $('s-hud').value = $('n-hud').value = hudSize(); $('v-music').textContent = save.settings.music; $('v-sfx').textContent = save.settings.sfx; }
$('s-music').addEventListener('input', e => { save.settings.music = +e.target.value; $('v-music').textContent = e.target.value; if (musicGain) musicGain.gain.value = save.settings.music / 100; });
$('s-sfx').addEventListener('input', e => { save.settings.sfx = +e.target.value; $('v-sfx').textContent = e.target.value; if (sfxGain) sfxGain.gain.value = save.settings.sfx / 100; });
$('s-music').addEventListener('change', persist);
// tamaño del HUD (puntaje, nivel, arma, avisos); los controles táctiles tienen su propio tamaño
const hudSize = () => Math.max(50, Math.min(200, Math.round(+save.settings.hud) || 100));
const applyHud = () => document.documentElement.style.setProperty('--hs', hudSize() / 100);
const setHud = v => { v = Math.max(50, Math.min(200, Math.round(+v) || 100)); save.settings.hud = v; $('s-hud').value = v; if (document.activeElement !== $('n-hud')) $('n-hud').value = v; applyHud(); };
$('s-hud').addEventListener('input', e => setHud(e.target.value)); $('s-hud').addEventListener('change', persist);
$('n-hud').addEventListener('input', e => { if (e.target.value !== '') setHud(e.target.value); });
$('n-hud').addEventListener('change', e => { setHud(e.target.value); e.target.value = hudSize(); persist(); });
$('n-hud').addEventListener('keydown', e => e.stopPropagation());
applyHud();
{
  const S = save.settings, names = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
  names.forEach((n, i) => { const o = document.createElement('option'); o.value = i; o.textContent = n; $('m-key').appendChild(o); });
  Object.keys(GEN).forEach(k => { const b = document.createElement('button'); b.dataset.g = k; b.textContent = GEN[k].n; b.className = 'back'; b.onclick = () => { initAudio(); S.genre = k; S.bpm = GEN[k].bpm; S.prog = -1; S.seed++; genMusic(); persist(); renderSettings(); }; $('m-genres').appendChild(b); });
  EQ_BANDS.forEach((b, i) => {
    const c = document.createElement('div'); c.className = 'eqb'; const v = document.createElement('span'), r = document.createElement('input'), n = document.createElement('small');
    r.type = 'range'; r.min = -12; r.max = 12; r.step = 1; r.id = 'eq' + i; n.textContent = b.n; c.append(v, r, n); $('m-eq').appendChild(c);
    r.addEventListener('input', () => { initAudio(); S.eq[i] = +r.value; applyEQ(); });
    r.addEventListener('change', () => { persist(); if (window.renderUserPresets) renderUserPresets(); });
  });
  $('m-eqreset').onclick = () => { S.eq = [0, 0, 0, 0, 0]; applyEQ(); persist(); renderUserPresets(); };
  const regen = () => { genMusic(); persist(); if (window.renderUserPresets) renderUserPresets(); };
  $('m-bpm').addEventListener('input', e => { initAudio(); S.bpm = +e.target.value; $('v-bpm').textContent = S.bpm; }); $('m-bpm').addEventListener('change', persist);
  $('m-key').onchange = e => { S.key = +e.target.value; regen(); }; $('m-mode').onchange = e => { S.mode = e.target.value; if (S.genre !== 'francis' && S.prog >= (GEN[S.genre].pr[S.mode] || []).length) S.prog = -1; buildProgOptions(); regen(); }; $('m-prog').onchange = e => { initAudio(); S.prog = +e.target.value; regen(); }; $('m-dens').oninput = e => { initAudio(); S.dens = +e.target.value; $('v-dens').textContent = S.dens; genMusic(); }; $('m-dens').onchange = regen;
  const cfgOf = () => ({ genre: S.genre, bpm: S.bpm, key: S.key, mode: S.mode, dens: S.dens, seed: S.seed, eq: S.eq.slice(), prog: S.prog });
  const cleanDens = d => { const v = Math.round(+d.dens); return d.v === 2 ? clamp(Number.isFinite(v) ? v : 3, 0, 6) : clamp(Number.isFinite(v) ? v * 2 + 1 : 3, 0, 6); };
  const cleanCfg = d => { if (!d || typeof d !== 'object' || !GEN[d.genre]) return null; const n = (v, a, b, f) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : f; return { genre: d.genre, bpm: n(d.bpm, 50, 200, GEN[d.genre].bpm), key: n(d.key, 0, 11, 0), mode: d.mode === 'major' ? 'major' : 'minor', dens: cleanDens(d), seed: n(d.seed, 1, 99999, 1), eq: [0, 1, 2, 3, 4].map(i => n(Array.isArray(d.eq) ? d.eq[i] : 0, -12, 12, 0)), prog: n(d.prog, -1, 9, -1) }; };
  const applyCfg = c => { initAudio(); Object.assign(S, c); applyEQ(); genMusic(); persist(); renderSettings(); };
  const msg = t => { $('m-msg').textContent = t; };
  window.renderUserPresets = () => {
    const box = $('m-user'); box.textContent = ''; const cur = JSON.stringify(cfgOf());
    S.userPresets.forEach((p, i) => {
      const w = document.createElement('div'); w.className = 'userp';
      const b = document.createElement('button'); b.className = 'back' + (JSON.stringify(cleanCfg(p)) === cur ? ' on' : ''); b.textContent = p.name; b.onclick = () => { const c = cleanCfg(p); if (c) applyCfg(c); };
      const d = document.createElement('button'); d.className = 'back del'; d.textContent = '✕'; d.title = 'Borrar'; d.onclick = () => { S.userPresets.splice(i, 1); persist(); renderUserPresets(); msg('Preset borrado.'); };
      w.append(b, d); box.appendChild(w);
    });
  };
  $('m-save').onclick = () => {
    const name = ($('m-name').value || '').trim().slice(0, 24) || 'Preset ' + (S.userPresets.length + 1);
    const ex = S.userPresets.find(p => p.name.toLowerCase() === name.toLowerCase()); const c = Object.assign({ name, v: 2 }, cfgOf());
    if (ex) Object.assign(ex, c); else S.userPresets.push(c);
    persist(); $('m-name').value = ''; renderUserPresets(); msg(ex ? 'Preset "' + name + '" actualizado.' : 'Preset "' + name + '" guardado.');
  };
  const HDR = 'FRANCIS-Y-LOS-CHUCHOS musica v1';
  $('m-exp').onclick = async () => {
    const txt = HDR + '\n' + JSON.stringify(Object.assign({ v: 2 }, cfgOf())), fn = 'francis-musica.txt';
    try { const dl = window.claude && await window.claude.use('downloads'); if (dl) { await dl.save({ filename: fn, data: txt }); msg('Configuración lista para guardar.'); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); msg('Descarga iniciada.'); }
    catch (e) { msg(e && e.code === 'declined' ? 'Descarga cancelada.' : 'No se pudo descargar desde acá.'); }
  };
  $('m-imp').onclick = () => { $('m-file').value = ''; $('m-file').click(); };
  $('m-file').onchange = async () => {
    const f = $('m-file').files[0]; if (!f) return;
    try { let t = (await f.text()).trim(); if (t.startsWith(HDR)) t = t.slice(HDR.length).trim(); const c = cleanCfg(JSON.parse(t)); if (!c) throw 0; applyCfg(c); msg('Configuración cargada.'); }
    catch (e) { msg('Ese archivo no es una configuración de música válida.'); }
  };
  $('m-var').onclick = () => { initAudio(); S.seed++; regen(); };
}
function applyEQ() { const S = save.settings; if (eqF) eqF.forEach((f, i) => { f.gain.value = S.eq[i]; }); EQ_BANDS.forEach((b, i) => { const r = $('eq' + i); if (r) { r.value = S.eq[i]; r.previousSibling && 0; r.parentNode.firstChild.textContent = (S.eq[i] > 0 ? '+' : '') + S.eq[i] + ' dB'; } }); }
function buildProgOptions() {
  const S = save.settings, sel = $('m-prog'); sel.textContent = ''; const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
  add(-1, 'AUTO (VARIACIÓN)');
  if (S.genre === 'francis') FR_PROGS.forEach((q, i) => add(i, q.n.toUpperCase()));
  else { const g = GEN[S.genre], list = g.pr[S.mode] || g.pr.minor, rom = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].map(x => S.mode === 'minor' ? x.toLowerCase() : x); list.forEach((q, i) => add(i, q.map(d => rom[d]).join('–'))); }
  sel.value = S.prog;
}
function beatDot() { const ph = musPhase(), d = $('beat-dot'); d.style.transform = 'scale(' + (1 + .7 * (1 - ph)) + ')'; d.style.opacity = .35 + .65 * (1 - ph); }
$('s-sfx').addEventListener('change', () => { persist(); initAudio(); sfx('pistol'); });
$('b-keys-reset').onclick = () => { save.keys = defaultKeys(); persist(); renderControls(); };

/* ---------- diálogo (escena del jefe) ---------- */
const SR_SCENE = [
  ['FRANCIS', 'Se acabó, Pitbull. Se terminó vender en mi territorio.'],
  ['SR. PITBULL', '¡Pará, pará! ¡Por favor, no me mates!'],
  ['FRANCIS', 'Tus perros ensuciaron mi barrio. Dame una sola razón.'],
  ['SR. PITBULL', 'No es idea mía... Me obligan los Dóberman. Yo solo corro la operación para ellos.'],
  ['FRANCIS', '...Dóberman. Así que hay alguien más arriba.'],
  ['SR. PITBULL', 'Tienen la base en el puerto. Te cuento todo, pero dejame vivir, por favor.'],
  ['FRANCIS', 'Una sola chance. Si te vuelvo a ver vendiendo en mi esquina, no hay segunda.'],
  ['CHOCO', 'Jefa, ya tenemos la dirección. Vamos por los Dóberman.'],
];
let dlg = null;
/* ---------- retratos frontales (pixel art) en los diálogos ---------- */
const hexRGB = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); const n = m ? parseInt(m[1], 16) : 0x808080; return [n >> 16, n >> 8 & 255, n & 255]; };
const mixHex = (c, t, k) => { const a = hexRGB(c), b = hexRGB(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const shd = (c, k) => mixHex(c, '#000000', k), lit = (c, k) => mixHex(c, '#ffffff', k);
const PX = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function pBlob(g, cx, cy, rx, ry, c) { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .0001)))); PX(g, cx - w, cy + y, w * 2, 1, c); } }
function pRound(g, x0, y0, x1, y1, c) { PX(g, x0 + 1, y0, x1 - x0 - 1, 1, c); PX(g, x0, y0 + 1, x1 - x0 + 1, y1 - y0 - 1, c); PX(g, x0 + 1, y1, x1 - x0 - 1, 1, c); }
function pCircle(g, r, c) { for (let y = 0; y < 64; y++) { const dy = y + .5 - 32; if (Math.abs(dy) < r) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); PX(g, 32 - w, y, w * 2, 1, c); } } }
const PORT_OUT = '#0b0510';
const FRONT = {
  'SR. PITBULL': { fur: '#2d2a35', fur2: '#1c1a22', snout: '#e9dfcf', scarf: '#e8472b', ears: 'rose', brow: 'angry', chain: true, wide: true, scar: true },
  'CHOCO': { fur: '#8a5530', fur2: '#5a3318', snout: '#e8c9a0', scarf: '#19e3ff', ears: 'floppy', brow: 'kind', blaze: true, tongue: true },
  'ROCKY': { fur: '#8a8f99', fur2: '#5a5f69', snout: '#d8d4c8', scarf: '#ffe14d', ears: 'rose', brow: 'angry', torn: true, scar: true, wide: true },
  'FIDEO': { fur: '#f2efe6', fur2: '#cfc9b8', snout: '#ffffff', scarf: '#ff2d95', ears: 'floppy', brow: 'kind', tuft: true, fluff: true },
  'ARCHIMAGO': { fur: '#3a2b5a', fur2: '#241a3d', snout: '#ece3ff', scarf: '#8b6cff', ears: 'pointy', brow: 'angry', hat: 'wizard', eye: '#c08bff', beard: true, sparkle: true },
  'TIBURÓN PITBULL': { fur: '#6f8aa0', fur2: '#46607a', snout: '#e8eef2', scarf: '#ff6b2d', ears: 'rose', brow: 'angry', hat: 'fin', teeth: true, gills: true, wide: true },
  'DEMONIO JEFE': { fur: '#a3152a', fur2: '#6a0c1a', snout: '#ff9a6a', scarf: '#ffb347', ears: 'pointy', brow: 'angry', hat: 'horns', eye: '#ffd34a', fire: true, wide: true },
};
const frontOf = name => FRONT[name] || (lvl && lvl.scene && lvl.scene.name === name ? { fur: lvl.scene.fur, fur2: lvl.scene.fur2, snout: lvl.scene.beard, scarf: lvl.scene.bandana, ears: 'rose', brow: 'angry' } : { fur: '#7d7886', fur2: '#55525a', snout: '#e0dccf', scarf: '#aaaaaa', ears: 'rose', brow: 'kind' });
function pHat(g, kind, by, t) {
  if (kind === 'wizard' || kind === 'archmage') {
    const hc = kind === 'archmage' ? '#f1e6c4' : '#5b2a86', tr = '#ffd34a';
    PX(g, 11, 12 + by, 42, 5, PORT_OUT); PX(g, 12, 13 + by, 40, 3, shd(hc, .15)); PX(g, 12, 13 + by, 40, 1, lit(hc, .15));
    for (let i = 0; i < 12; i++) { const w = Math.max(3, 28 - i * 2), x = 32 - (w >> 1) + (i >> 2); PX(g, x - 1, 12 - i + by, w + 2, 1, PORT_OUT); }
    for (let i = 0; i < 12; i++) { const w = Math.max(3, 28 - i * 2), x = 32 - (w >> 1) + (i >> 2); PX(g, x, 12 - i + by, w, 1, hc); PX(g, x + w - 3, 12 - i + by, 3, 1, shd(hc, .22)); }
    PX(g, 19, 10 + by, 26, 2, tr); PX(g, 29, 5 + by, 2, 2, '#ffe14d'); PX(g, 24, 8 + by, 1, 1, '#ffe14d'); PX(g, 37, 7 + by, 1, 1, '#ffe14d');
  } else if (kind === 'fisher') {
    for (const [x0, x1, y] of [[24, 40, 6], [22, 42, 7], [20, 44, 8], [19, 45, 9], [18, 46, 10], [17, 47, 11], [16, 48, 12]]) { PX(g, x0 - 1, y + by, x1 - x0 + 3, 1, PORT_OUT); PX(g, x0, y + by, x1 - x0 + 1, 1, '#ffcf1f'); }
    PX(g, 9, 13 + by, 46, 4, PORT_OUT); PX(g, 10, 13 + by, 44, 3, '#d9a800'); PX(g, 10, 13 + by, 44, 1, '#ffe170'); PX(g, 18, 11 + by, 28, 2, '#2b6fb0');
  } else if (kind === 'captain') {
    PX(g, 8, 8 + by, 48, 9, PORT_OUT); PX(g, 9, 11 + by, 46, 4, '#16161c'); PX(g, 9, 9 + by, 7, 4, '#16161c'); PX(g, 48, 9 + by, 7, 4, '#16161c'); PX(g, 20, 5 + by, 24, 8, '#16161c'); PX(g, 9, 15 + by, 46, 1, '#ffd34a'); PX(g, 31, 8 + by, 2, 2, '#f4f1e0'); PX(g, 30, 10 + by, 4, 1, '#f4f1e0');
  } else if (kind === 'devil' || kind === 'horns') {
    const big = kind === 'horns', c = big ? '#f4e3c0' : '#c4271f';
    for (const s of [0, 1]) { const X = x => s ? 63 - x : x;
      const rows = big ? [[14, 13, 7], [13, 10, 6], [11, 7, 5], [9, 4, 4], [8, 1, 3]] : [[17, 12, 4], [16, 9, 3], [15, 6, 3], [15, 4, 2]];
      for (const [x, y, w] of rows) { const xx = s ? X(x) - w + 1 : x; PX(g, xx - 1, y + by - 1, w + 2, 3, PORT_OUT); }
      for (const [x, y, w] of rows) { const xx = s ? X(x) - w + 1 : x; PX(g, xx, y + by, w, 2, c); PX(g, xx, y + by, 1, 2, lit(c, .35)); } }
    if (big) { for (let k = 0; k < 7; k++) { const fl = Math.sin(t * 9 + k * 1.9); PX(g, 12 + k * 6, 1 + by + (fl > 0 ? 0 : 1) - (k % 2) * 2, 2, 3 + (fl > .3 ? 2 : 0), fl > .2 ? '#ffd34a' : '#ff6a2d'); } }
  } else if (kind === 'fin') {
    for (let i = 0; i < 13; i++) { const x0 = 27 + (i >> 1), x1 = 41 - Math.floor(i * .95); PX(g, x0 - 1, 13 - i + by, x1 - x0 + 3, 1, PORT_OUT); }
    for (let i = 0; i < 13; i++) { const x0 = 27 + (i >> 1), x1 = 41 - Math.floor(i * .95); PX(g, x0, 13 - i + by, x1 - x0 + 1, 1, '#5a7690'); PX(g, x0, 13 - i + by, 2, 1, '#8fb0c8'); }
  }
}
/* fondo tipo mirilla: círculo oscuro con tinte, luz arriba y líneas de barrido */
function pBackdrop(g, tint, t) {
  pCircle(g, 31.5, tint); pCircle(g, 30.5, shd(tint, .78));
  PX(g, 5, 18, 8, 28, shd(tint, .9)); PX(g, 51, 18, 8, 28, shd(tint, .9)); PX(g, 13, 20, 1, 24, shd(tint, .6)); PX(g, 50, 20, 1, 24, shd(tint, .6));
  for (let y = 0; y < 64; y += 2) PX(g, 0, y, 64, 1, 'rgba(0,0,0,.18)');
}
/* ----- Francis: cachorra schnauzer negra con campera, collar de pinches y cigarrillo ----- */
const FR = { ph: 'rest', pt: 0, wait: 1.2, hp: 0, inh: 0, bl: 0, nb: 2, sm: [], acc: 0, last: 0, t: 0 };
function frStep(dt, talking) {
  FR.t += dt; FR.bl -= dt; FR.nb -= dt; if (FR.nb <= 0) { FR.bl = .13; FR.nb = 2 + Math.random() * 3; }
  FR.pt += dt;
  if (talking && (FR.ph === 'raise' || FR.ph === 'hold')) { FR.ph = 'lower'; FR.pt = 0; if (FR.inh > .5) frExhale(); }
  if (FR.ph === 'rest') { if (talking) FR.wait = Math.max(FR.wait, .9); else { FR.wait -= dt; if (FR.wait <= 0) { FR.ph = 'raise'; FR.pt = 0; } } }
  else if (FR.ph === 'raise') { FR.hp = Math.min(1, FR.pt / .5); if (FR.pt >= .5) { FR.ph = 'hold'; FR.pt = 0; } }
  else if (FR.ph === 'hold') { FR.inh = Math.min(1, FR.pt / .8); if (FR.pt >= 1.1) { FR.ph = 'lower'; FR.pt = 0; frExhale(); } }
  else if (FR.ph === 'lower') { FR.hp = Math.max(0, 1 - FR.pt / .5); FR.inh = Math.max(0, FR.inh - dt * 2); if (FR.pt >= .5) { FR.ph = 'rest'; FR.wait = 1.6 + Math.random() * .8; FR.inh = 0; } }
  FR.acc += dt; const tip = frTip();
  while (FR.acc > .16) { FR.acc -= .16; FR.sm.push({ x: tip.x - 1, y: tip.y - 2, vx: (Math.random() - .5) * 2, vy: -7 - Math.random() * 3, a: 0, life: 2.6, s: 2, w: Math.random() * 6 }); }
  if (FR.puff > 0) { FR.puff -= dt; if (Math.random() < dt * 40) FR.sm.push({ x: 30 + Math.random() * 5, y: 40, vx: (Math.random() - .5) * 10, vy: -8 - Math.random() * 7, a: 0, life: 2.2, s: 3, w: Math.random() * 6 }); }
  for (const p of FR.sm) { p.a += dt; p.x += (p.vx + Math.sin(p.a * 3 + p.w) * 2.2) * dt; p.y += p.vy * dt; p.vy *= .995; }
  FR.sm = FR.sm.filter(p => p.a < p.life);
}
function frExhale() { FR.puff = 1.1; }
function frHand() { const e = FR.hp * FR.hp * (3 - 2 * FR.hp); return { x: 12 + e * 9, y: 43 - e * 4 }; }
function frTip() { const h = frHand(); return { x: h.x - 7, y: h.y - 1 }; }
function drawFrancisFront(g, talking, mouth) {
  const sk = skinOpts(curSkin()), fur = sk.fur, fur2 = sk.fur2, beard = sk.beard || '#dcd8cc', t = FR.t;
  const by = (Math.sin(t * 2.2) > .35 ? 1 : 0) + (talking && Math.sin(t * 13) > .2 ? 1 : 0);
  const jac = sk.hood ? '#8fd11a' : (sk.body || '#17171f'), jacD = shd(jac, .35);
  const closed = FR.bl > 0 || FR.ph === 'hold';
  pBackdrop(g, '#14564c', t);
  // campera
  for (let y = 46; y < 64; y++) { const hw = 13 + Math.round((y - 46) * 1.8); PX(g, 32 - hw - 1, y + by, hw * 2 + 2, 1, PORT_OUT); }
  for (let y = 46; y < 64; y++) { const hw = 13 + Math.round((y - 46) * 1.8); PX(g, 32 - hw, y + by, hw * 2, 1, jac); PX(g, 32 + (hw >> 1), y + by, hw - (hw >> 1), 1, jacD); PX(g, 32 - hw, y + by, 2, 1, lit(jac, .18)); }
  PX(g, 32, 50 + by, 1, 14, shd(jac, .6)); PX(g, 31, 56 + by, 3, 2, '#c9ced6');
  if (sk.hood) { PX(g, 18, 44 + by, 28, 4, shd(jac, .15)); }
  // cuello y collar de pinches
  PX(g, 24, 41 + by, 16, 5, fur);
  const cc = sk.collar ? '#e0243f' : '#2b1c12'; PX(g, 21, 43 + by, 22, 5, PORT_OUT); PX(g, 22, 44 + by, 20, 3, cc); PX(g, 22, 44 + by, 20, 1, lit(cc, .25));
  for (const x of [24, 28, 32, 36, 40]) { PX(g, x, 44 + by, 1, 4, '#e7efd9'); PX(g, x - 1, 45 + by, 3, 2, '#bcd0a8'); PX(g, x, 45 + by, 1, 2, '#ffffff'); PX(g, x, 48 + by, 1, 1, '#8aa07a'); }
  // orejas recortadas
  if (!sk.deco || ['diver'].includes(sk.deco)) for (const x0 of [15, 41]) { PX(g, x0 - 1, 3 + by, 10, 12, PORT_OUT); PX(g, x0, 4 + by, 8, 11, fur); PX(g, x0 + 3, 4 + by, 2, 2, PORT_OUT); PX(g, x0 + (x0 < 30 ? 1 : 5), 6 + by, 2, 8, fur2); }
  // cabeza cuadrada
  pRound(g, 15, 11 + by, 48, 43 + by, PORT_OUT); pRound(g, 16, 12 + by, 47, 42 + by, fur);
  PX(g, 16, 14 + by, 2, 26, fur2); PX(g, 44, 14 + by, 3, 26, shd(fur, .25)); PX(g, 24, 12 + by, 16, 1, fur2);
  // cejas tupidas y ojos entrecerrados
  for (const ex of [20, 35]) {
    PX(g, ex, 20 + by, 10, 3, fur2); PX(g, ex + (ex < 30 ? 0 : 1), 19 + by, 9, 1, lit(fur2, .2)); PX(g, ex + (ex < 30 ? -1 : 10), 21 + by, 1, 3, fur2); PX(g, ex + 2, 23 + by, 1, 1, fur2); PX(g, ex + 6, 23 + by, 1, 1, fur2);
    if (closed) { PX(g, ex + 1, 27 + by, 8, 1, PORT_OUT); PX(g, ex + 1, 28 + by, 8, 1, shd(fur, .2)); }
    else { PX(g, ex + 1, 24 + by, 8, 6, PORT_OUT); PX(g, ex + 1, 26 + by, 8, 3, '#eef2e4'); PX(g, ex + (ex < 30 ? 4 : 3), 26 + by, 3, 3, '#1a1a22'); PX(g, ex + (ex < 30 ? 4 : 3), 26 + by, 1, 1, '#ffffff'); PX(g, ex + 1, 24 + by, 8, 2, fur); PX(g, ex + 1, 26 + by, 8, 1, shd(fur, .35)); PX(g, ex + 1, 27 + by, 1, 2, '#d98a8a'); PX(g, ex + 8, 27 + by, 1, 2, '#d98a8a'); PX(g, ex + 1, 29 + by, 8, 1, shd(fur, .3)); }
  }
  // hocico claro
  const puff = Math.round(FR.inh * 2);
  pBlob(g, 32, 37 + by, 12 + puff, 9, PORT_OUT); pBlob(g, 32, 37 + by, 11 + puff, 8, beard); pBlob(g, 32, 40 + by, 10 + puff, 5, shd(beard, .12)); PX(g, 23 - puff, 33 + by, 2, 5, lit(beard, .25));
  // nariz
  PX(g, 30, 30 + by, 5, 1, PORT_OUT); PX(g, 29, 31 + by, 7, 2, PORT_OUT); PX(g, 30, 33 + by, 5, 1, PORT_OUT); PX(g, 30, 31 + by, 2, 1, '#555a66');
  // boca con colmillos
  const m = FR.ph === 'hold' ? 1 : mouth, my = 36 + by;
  PX(g, 25, my, 15, m + 2, '#220810'); PX(g, 25, my + m + 1, 15, 1, '#220810');
  if (m >= 2) PX(g, 30, my + m - 1, 6, 2, '#d9566f');
  for (let x = 25; x < 40; x += 3) { PX(g, x, my, 2, 1 + (x === 25 || x === 37 ? 2 : 0), '#f4f1e0'); PX(g, x, my + m + 1 - (x === 28 || x === 34 ? 1 : 0), 2, 1 + (x === 28 || x === 34 ? 1 : 0), '#f4f1e0'); }
  // humo de la boca y del cigarrillo
  const hand = frHand(), tip = frTip();
  // antebrazo + mano + cigarrillo
  const hx = Math.round(hand.x), hy = Math.round(hand.y) + by;
  for (let y = hy; y < 64; y++) { const k = (y - hy) / Math.max(1, 63 - hy), x = Math.round(hx + (3 - hx) * k * .9); PX(g, x - 3, y, 10, 1, PORT_OUT); }
  for (let y = hy; y < 64; y++) { const k = (y - hy) / Math.max(1, 63 - hy), x = Math.round(hx + (3 - hx) * k * .9); PX(g, x - 2, y, 8, 1, jac); PX(g, x + 3, y, 3, 1, jacD); }
  const cy = hy - 1, fx = hx + 6;
  PX(g, hx - 7, cy, 14, 2, PORT_OUT); PX(g, hx - 6, cy, 12, 1, '#f4f1e0'); PX(g, hx - 6, cy + 1, 12, 1, '#c9c6b8'); PX(g, fx - 2, cy, 3, 2, '#e0a15c');
  const glow = .5 + FR.inh * .5 + Math.sin(t * 8) * .12; PX(g, hx - 8, cy, 2, 2, glow > .8 ? '#ffd34a' : '#ff5a2a'); PX(g, hx - 7, cy - 1, 1, 1, 'rgba(255,120,40,.5)'); PX(g, hx - 6, cy, 1, 2, '#9a9a9a');
  pRound(g, hx - 3, hy - 3, hx + 4, hy + 4, PORT_OUT); pRound(g, hx - 2, hy - 2, hx + 3, hy + 3, '#15151c'); PX(g, hx - 2, hy - 2, 6, 1, '#34343f'); PX(g, hx + 1, hy - 1, 1, 4, '#34343f'); PX(g, hx - 1, hy - 1, 1, 3, '#2a2a34');
  PX(g, hx - 1, cy - 1, 4, 1, '#15151c'); PX(g, hx - 1, cy + 2, 4, 1, '#15151c');
  // humo
  for (const p of FR.sm) { const a = Math.max(0, 1 - p.a / p.life) * (p.s > 2 ? .7 : .5), s = p.s + (p.a > 1 ? 1 : 0); PX(g, p.x, p.y, s, s, 'rgba(214,236,230,' + a.toFixed(2) + ')'); }
  if (sk.deco) pHat(g, { wizard: 'wizard', archmage: 'archmage', fisher: 'fisher', captain: 'captain', devil: 'devil' }[sk.deco], by, t);
}
/* ----- el resto del elenco: perros de frente con su paleta ----- */
function drawFrontDog(g, who, talking, mouth, t) {
  const c = frontOf(who), by = (Math.sin(t * 2 + who.length) > .4 ? 1 : 0) + (talking && Math.sin(t * 13) > .2 ? 1 : 0), blink = (t * .7 + who.length * .37) % 4 > 3.85;
  const jac = shd(c.fur2, .35), fur = c.fur, fur2 = c.fur2, hw0 = c.wide ? 19 : 17, m = mouth;
  pBackdrop(g, shd(c.scarf, .62), t);
  if (c.fire) for (const s of [0, 1]) for (let k = 0; k < 4; k++) { const fl = Math.sin(t * 8 + k * 2 + s), h = 8 + k * 3 + (fl > 0 ? 3 : 0), x = s ? 52 - k * 2 : 9 + k * 2 - 1, y = 52 - k * 9; PX(g, x, y - h, 3, h, '#ff6a2d'); PX(g, x + 1, y - h + 2, 1, h - 2, '#ffd34a'); }
  // cuerpo y pañuelo
  for (let y = 46; y < 64; y++) { const hw = 12 + Math.round((y - 46) * 1.8); PX(g, 32 - hw - 1, y + by, hw * 2 + 2, 1, PORT_OUT); }
  for (let y = 46; y < 64; y++) { const hw = 12 + Math.round((y - 46) * 1.8); PX(g, 32 - hw, y + by, hw * 2, 1, jac); PX(g, 32 + (hw >> 1), y + by, hw - (hw >> 1), 1, shd(jac, .3)); PX(g, 32 - hw, y + by, 2, 1, lit(jac, .15)); }
  PX(g, 24, 41 + by, 16, 6, fur);
  for (let i = 0; i < 8; i++) { PX(g, 22 + i, 44 + by + i, 20 - i * 2, 1, PORT_OUT); PX(g, 23 + i, 44 + by + i, 18 - i * 2, 1, c.scarf); PX(g, 23 + i, 44 + by + i, 2, 1, lit(c.scarf, .35)); }
  if (c.chain) { for (let i = -9; i <= 9; i++) { const yy = 53 + by + Math.round(i * i / 14); PX(g, 32 + i, yy - 1, 1, 4, PORT_OUT); PX(g, 32 + i, yy, 1, 2, i % 2 ? '#ffd34a' : '#b8860b'); } PX(g, 30, 58 + by, 5, 5, PORT_OUT); PX(g, 31, 59 + by, 3, 3, '#ffe14d'); }
  // orejas
  if (c.ears === 'rose') for (const s of [0, 1]) { const x = s ? 41 : 13; pBlob(g, x + 5, 17 + by, 7, 7, PORT_OUT); pBlob(g, x + 5, 17 + by, 6, 6, fur2); pBlob(g, x + 5, 19 + by, 3, 3, shd(fur2, .3));
    if (c.torn && s) { PX(g, x + 5, 10 + by, 7, 4, shd(shd(c.scarf, .62), .78)); PX(g, x + 6, 14 + by, 5, 1, shd(shd(c.scarf, .62), .78)); PX(g, x + 5, 14 + by, 1, 1, PORT_OUT); } }
  else if (c.ears === 'floppy') for (const s of [0, 1]) { const x = s ? 50 : 14, fx = c.fluff ? 1 : 0; pBlob(g, x, 31 + by, 7 + fx, 14, PORT_OUT); pBlob(g, x, 31 + by, 6 + fx, 13, fur2); PX(g, x - 3 + (s ? 2 : 0), 24 + by, 2, 12, shd(fur2, .22));
    if (c.fluff) for (let k = 0; k < 4; k++) PX(g, x - 7 + (s ? 3 : 0) + (k % 2) * 8, 22 + k * 4 + by, 3, 2, lit(fur2, .5)); }
  else if (c.ears === 'pointy') for (const s of [0, 1]) for (let i = 0; i < 21; i++) { const w = 2 + Math.round(i * .62), L = 7 + Math.floor(i * .28), x = s ? 64 - L - w : L; PX(g, x - 1, 8 + i + by, w + 2, 1, PORT_OUT); PX(g, x, 8 + i + by, w, 1, i > 7 && i < 17 && ((s ? x + w - 1 - 3 : x + 3) > 0) ? fur2 : fur2); if (i > 4 && i < 18) PX(g, s ? x + 1 : x + w - 3, 8 + i + by, 2, 1, shd(c.snout === '#ff9a6a' ? '#ff6a2d' : '#d99ad0', .25)); }
  // cabeza
  const hy = 29 + by;
  pBlob(g, 32, hy, hw0, 17, PORT_OUT); pBlob(g, 32, hy, hw0 - 1, 16, fur); pBlob(g, 32, hy + 6, hw0 - 1, 10, fur); PX(g, 32 - hw0 + 2, 22 + by, 2, 12, lit(fur, .14)); PX(g, 32 + hw0 - 4, 22 + by, 3, 12, shd(fur, .22)); PX(g, 24, 13 + by, 16, 1, lit(fur, .12));
  if (c.wide) { PX(g, 32 + hw0 - 6, 36 + by, 4, 6, shd(fur, .18)); }
  if (c.blaze) { PX(g, 30, 14 + by, 4, 14, c.snout); PX(g, 31, 14 + by, 1, 14, lit(c.snout, .3)); PX(g, 38, 30 + by, 5, 3, c.snout); }
  if (c.tuft) { pBlob(g, 32, 12 + by, 9, 6, PORT_OUT); pBlob(g, 25, 14 + by, 6, 5, PORT_OUT); pBlob(g, 39, 14 + by, 6, 5, PORT_OUT); pBlob(g, 32, 12 + by, 8, 5, lit(fur, .2)); pBlob(g, 25, 14 + by, 5, 4, fur); pBlob(g, 39, 14 + by, 5, 4, fur); PX(g, 29, 9 + by, 3, 1, '#fff'); }
  if (c.fluff) for (let k = 0; k < 6; k++) { PX(g, 15 + (k % 2) * 1, 24 + k * 3 + by, 2, 2, fur2); PX(g, 47 - (k % 2) * 1, 24 + k * 3 + by, 2, 2, fur2); }
  if (c.gills) for (const s of [0, 1]) for (let k = 0; k < 3; k++) PX(g, s ? 44 - k : 18 + k, 33 + k * 2 + by, 1, 4, shd(fur, .4));
  // ojos y cejas
  const ec = c.eye || '#14141a';
  for (const s of [0, 1]) { const x = s ? 36 : 23;
    if (blink) PX(g, x, 27 + by, 5, 1, PORT_OUT);
    else { PX(g, x - 1, 25 + by, 7, 5, PORT_OUT); PX(g, x, 26 + by, 5, 3, c.eye ? lit(c.eye, .25) : '#f4f1e0'); PX(g, x + (s ? 1 : 2), 26 + by, 2, 3, ec); if (c.eye) { PX(g, x + (s ? 1 : 2), 26 + by, 1, 1, '#fff'); PX(g, x - 1, 24 + by, 7, 1, 'rgba(255,211,74,.35)'); } }
    const a = c.brow === 'angry';
    for (let i = 0; i < 7; i++) { const j = s ? 6 - i : i, yy = 22 + (a ? Math.floor(j * .5) : -Math.floor(j * .4) + 2) + (a ? 1 : 0); PX(g, x - 1 + i, yy + by, 1, 2, shd(fur2, .5)); } }
  if (c.scar) { for (let i = 0; i < 9; i++) PX(g, 38 + (i >> 1), 20 + i + by, 1, 1, '#e8a0a0'); for (let i = 0; i < 3; i++) PX(g, 37 + i * 2, 24 + i * 2 + by, 3, 1, '#c97d7d'); }
  // hocico, nariz
  pBlob(g, 32, 38 + by, 12, 8, PORT_OUT); pBlob(g, 32, 38 + by, 11, 7, c.snout); pBlob(g, 32, 41 + by, 10, 4, shd(c.snout, .1)); PX(g, 24, 35 + by, 2, 3, lit(c.snout, .3));
  PX(g, 28, 31 + by, 9, 4, PORT_OUT); PX(g, 29, 31 + by, 7, 2, '#3a3d48'); PX(g, 30, 31 + by, 3, 1, '#9aa0b0');
  PX(g, 31, 35 + by, 1, 3, PORT_OUT);
  for (let k = 0; k < 3; k++) { PX(g, 22 - k, 36 + k * 2 + by, 1, 1, shd(c.snout, .45)); PX(g, 41 + k, 36 + k * 2 + by, 1, 1, shd(c.snout, .45)); }
  if (c.beard) { for (let y = 43; y < 63; y++) { const q = (y - 43) / 20, hw = Math.max(2, Math.round(12 * (1 - q * .75))); PX(g, 32 - hw - 1, y + by, hw * 2 + 2, 1, PORT_OUT); }
    for (let y = 43; y < 63; y++) { const q = (y - 43) / 20, hw = Math.max(2, Math.round(12 * (1 - q * .75))); PX(g, 32 - hw, y + by, hw * 2, 1, '#f2eefc'); PX(g, 32 + (hw >> 1), y + by, hw - (hw >> 1), 1, '#cfc6e8'); if (y % 4 === 0) PX(g, 30 - (y % 8 ? 2 : 0), y + by, 1, 3, '#bdb2db'); } }
  // boca
  PX(g, 26, 38 + by, 13, m + 1, '#220810'); PX(g, 25, 37 + by, 1, 1, PORT_OUT); PX(g, 39, 37 + by, 1, 1, PORT_OUT);
  if (m >= 2) PX(g, 29, 38 + by + m - 1, 7, 2, '#d9566f');
  if (c.tongue && m >= 3) { PX(g, 29, 38 + by + m, 7, 3, PORT_OUT); PX(g, 30, 38 + by + m, 5, 2, '#ff7a9a'); }
  if (c.teeth) { for (let x = 26; x < 39; x += 2) { PX(g, x, 38 + by, 1, 3, '#f4f1e0'); PX(g, x, 38 + by + m - 1, 1, 3, '#f4f1e0'); } }
  else { PX(g, 27, 38 + by, 2, 2 + (m > 1 ? 1 : 0), '#f4f1e0'); PX(g, 36, 38 + by, 2, 2 + (m > 1 ? 1 : 0), '#f4f1e0'); if (c.wide) PX(g, 31, 38 + by + m - 1, 3, 2, '#f4f1e0'); }
  if (c.beard) for (const s of [0, 1]) { for (let i = 0; i < 9; i++) { const x = s ? 33 + i : 31 - i, y = 36 + by + Math.round(i * i / 18); PX(g, x, y - 1, 1, 4, PORT_OUT); PX(g, x, y, 1, 2, '#f2eefc'); } }
  if (c.hat) pHat(g, c.hat, by, t);
  if (c.sparkle) for (let k = 0; k < 6; k++) { const ph = (t * .8 + k * .37) % 1, x = 6 + k * 10 + Math.round(Math.sin(k * 7) * 3), y = 8 + (k * 13) % 36, a = (1 - ph * 2).toFixed(2); if (ph < .5) { PX(g, x, y - 1, 1, 3, 'rgba(255,230,120,' + a + ')'); PX(g, x - 1, y, 3, 1, 'rgba(255,230,120,' + a + ')'); } }
}
/* ----- bucle de animación del diálogo ----- */
let portRAF = 0, portR = 'SR. PITBULL', portBuf = null, portMask = null, portLast = 0;
function portDraw(cv, fn) {
  if (!portBuf) { portBuf = document.createElement('canvas'); portBuf.width = portBuf.height = 64; }
  const b = portBuf.getContext('2d'); b.imageSmoothingEnabled = false; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, 64, 64); fn(b);
  if (!portMask) { portMask = document.createElement('canvas'); portMask.width = portMask.height = 64; pCircle(portMask.getContext('2d'), 31.5, '#000'); }
  b.globalCompositeOperation = 'destination-in'; b.drawImage(portMask, 0, 0); b.globalCompositeOperation = 'source-over';
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 64, 64); g.drawImage(portBuf, 0, 0);
}
function portFrame(now) {
  if (state !== 'dialogue' || !dlg) { portRAF = 0; return; }
  const dt = Math.min(.05, (now - portLast) / 1000 || .016); portLast = now;
  const who = dlg.lines[dlg.i][0], speaking = dlg.pos < dlg.txt.length && /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/.test(dlg.txt[Math.max(0, dlg.pos - 1)] || 'a');
  const talkF = who === 'FRANCIS' && dlg.pos < dlg.txt.length, talkR = who !== 'FRANCIS' && dlg.pos < dlg.txt.length, t = now / 1000;
  const open = (talk, ph) => talk ? 1 + Math.round(Math.abs(Math.sin(t * 17 + ph)) * 3) * (speaking ? 1 : 0) : 1;
  frStep(dt, talkF);
  portDraw($('pf'), g => drawFrancisFront(g, talkF, FR.ph === 'hold' ? 1 : (talkF ? 2 + Math.round(Math.abs(Math.sin(t * 17)) * 3) * (speaking ? 1 : 0) : 2)));
  portDraw($('pp'), g => drawFrontDog(g, portR, talkR, talkR ? 1 + Math.round(Math.abs(Math.sin(t * 15)) * 3) * (speaking ? 1 : 0) : 1, t));
  portRAF = requestAnimationFrame(portFrame);
}
function drawPortraits() {
  portR = lvl.scene ? lvl.scene.name : 'SR. PITBULL'; FR.ph = 'rest'; FR.wait = 1.4; FR.hp = 0; FR.inh = 0; FR.sm = []; FR.puff = 0; portLast = performance.now();
  if (!portRAF) portRAF = requestAnimationFrame(portFrame);
}
function showLine() {
  const [who, text] = dlg.lines[dlg.i]; $('dlg-name').textContent = who; dlg.txt = text; dlg.pos = 0; $('dlg-text').textContent = '';
  if (who !== 'FRANCIS' && FRONT[who]) portR = who;
  $('pf').classList.toggle('dim', who !== 'FRANCIS'); $('pp').classList.toggle('dim', who === 'FRANCIS');
  clearTimeout(dlg.timer); const D = dlg, line = dlg.i;
  const step = () => { if (dlg !== D || D.i !== line) return; D.pos++; $('dlg-text').textContent = D.txt.slice(0, D.pos); const ch = D.txt[D.pos - 1]; dlgVoice(who, ch, D.pos, D.txt);
    if (D.pos < D.txt.length) D.timer = setTimeout(step, ',;:'.includes(ch) ? 150 : '.!?…'.includes(ch) ? 300 : 28); };
  D.timer = setTimeout(step, 28);
}
/* voces de los personajes en los diálogos: cada uno con su timbre; una sílaba cada 2 letras, tono según la letra y pausas en la puntuación */
const VOICES = {
  'FRANCIS': { type: 'square', f: 560, rng: 7, dur: .05, vol: .09, slide: .8, yip: true },
  'SR. PITBULL': { type: 'sawtooth', f: 125, rng: 5, dur: .08, vol: .11, slide: .75 },
  'CHOCO': { type: 'triangle', f: 330, rng: 6, dur: .06, vol: .15, slide: .9 },
  'ROCKY': { type: 'square', f: 200, rng: 5, dur: .07, vol: .09, slide: .85 },
  'FIDEO': { type: 'triangle', f: 400, rng: 7, dur: .055, vol: .15, slide: .95 },
  'TODOS': { type: 'square', f: 260, rng: 8, dur: .06, vol: .08, slide: .9 },
  'ARCHIMAGO': { type: 'sine', f: 420, rng: 9, dur: .1, vol: .17, slide: 1.25, vib: true },
  'TIBURÓN PITBULL': { type: 'sawtooth', f: 92, rng: 4, dur: .1, vol: .12, slide: .7, noise: true },
  'DEMONIO JEFE': { type: 'sawtooth', f: 68, rng: 6, dur: .12, vol: .14, slide: .6, noise: true, sub: true },
};
function dlgVoice(who, ch, pos, txt) {
  if (!AC || muted || !ch || !/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/.test(ch) || pos % 2) return;
  const v = VOICES[who] || { type: 'triangle', f: 260, rng: 5, dur: .06, vol: .12, slide: .9 }, t = AC.currentTime, c = ch.toLowerCase().charCodeAt(0);
  const vowel = 'aeiouáéíóú'.includes(ch.toLowerCase()), st = (c * 7) % (v.rng + 1) + (vowel ? 2 : 0);
  const q = txt.trimEnd().endsWith('?') && pos > txt.length - 8 ? 1.25 : 1, ex = txt.trimEnd().endsWith('!') ? 1.15 : 1;
  const f = v.f * Math.pow(2, st / 12) * q, vol = v.vol * ex, dest = sfxGain;
  tone(f, t, v.dur, v.type, vol, Math.max(30, f * v.slide), dest);
  if (v.vib) tone(f * 1.5, t, v.dur, 'sine', vol * .4, f * 1.5 * v.slide, dest);
  if (v.sub) tone(f / 2, t, v.dur * 1.2, 'square', vol * .6, f / 2 * v.slide, dest);
  if (v.noise) noise(t, v.dur * .7, vol * .6, f * 3, dest);
  if (v.yip && vowel) tone(f * 1.9, t + .02, v.dur * .6, 'square', vol * .35, f * 1.5, dest);
}
function startDialogue(lines, onEnd) { state = 'dialogue'; dlg = { lines, i: 0, onEnd, txt: '', pos: 0, timer: 0 }; showScreen('dialogue'); drawPortraits(); showLine(); }
function advanceDialogue() {
  if (!dlg) return;
  if (dlg.pos < dlg.txt.length) { clearTimeout(dlg.timer); dlg.pos = dlg.txt.length; $('dlg-text').textContent = dlg.txt; return; }
  dlg.i++; if (dlg.i >= dlg.lines.length) { clearTimeout(dlg.timer); const f = dlg.onEnd; dlg = null; f(); } else showLine();
}

/* ---------- entrada ---------- */
function beginPlay() { hideScreens(); state = 'play'; lastWeaponKey = '#'; mouse.click = false; setMsg(''); }
function restart() { startLevel(lvlIdx); beginPlay(); }
const BARK_TXT = ['¡GUAU!', '¡WOF WOF!', '¡YIP!', '¡RUUF! ¡RUF!'];
let lastBark = -1, barkT = 0;
function bark() {
  if (!player || player.dead || clock - barkT < .45) return; barkT = clock;
  let i; do { i = Math.floor(Math.random() * 4); } while (i === lastBark); lastBark = i;
  initAudio(); sfx('bark' + i); pops.push({ x: player.x, y: player.y - 16, t: 1, txt: BARK_TXT[i], c: '#ff6ad5' });
}
function dispatch(code, acts) {
  if (acts.includes('mute')) { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; }
  if (state === 'play') {
    if (player) player.idle = 0;
    if (acts.includes('attack')) { if (ctl === 'kb') mouse.click = true; else player.click = true; }
    if (acts.includes('pickup')) pickup();
    if (acts.includes('bark')) bark();
    { const mm = acts.filter(a => MOD_ACTIONS.some(q => q.id === a)); if (mm.length) modAct(mm); }
    if (acts.includes('throw')) throwWeapon();
    if (acts.includes('pause')) { if (typeof NET !== 'undefined' && NET.on) netToggleMenu(); else { state = 'pause'; showScreen('pause'); } } else if (acts.includes('restart')) restart();
  } else if (state === 'pause') { if (acts.includes('pause') && $('pause').classList.contains('show')) beginPlay(); }
  else if (state === 'dead') { if (acts.includes('restart') || (acts.includes('attack') && $('dead').classList.contains('show'))) respawn(); }
  else if (state === 'intro' && (code === 'Enter' || code === 'Space')) beginPlay();
  else if (state === 'dialogue' && (code === 'Enter' || code === 'Space' || acts.includes('attack'))) advanceDialogue();
}
function dispatchFor(key, code, acts) {
  if (typeof NET !== 'undefined' && NET.on && state === 'play') { if (acts.includes('pause')) return netToggleMenu(); if (netUiBlocked()) return; }
  if (typeof NET !== 'undefined' && NET.on && NET.role === 'guest' && state === 'play') return netAct(acts);
  if (state !== 'play') return dispatch(code, acts);
  const p = players.find(q => q.ctl === key), glob = acts.filter(a => a === 'pause' || a === 'mute' || a === 'restart');
  if (p && !p.dead) withP(p, dispatch, code, acts); else if (glob.length) dispatch(code, glob);
}
function padEvents(evs) {
  if (typeof padCaptureEvent === 'function' && padCaptureEvent(evs)) return;
  if (!evs.length) return; initAudio();
  for (const ev of evs) {
    const key = 'pad' + ev.pad, acts = padActsFor(ev.btn);
    if (state === 'play' || state === 'dead' || state === 'pause') {
      if (state === 'dead' && ev.btn === 0) { respawn(); continue; }
      dispatchFor(key, null, acts);
    } else if (state === 'intro') { if (ev.btn === 0 || ev.btn === 9) beginPlay(); continue; }
    else if (state === 'dialogue') { if (ev.btn === 0) advanceDialogue(); continue; }
    if ((state !== 'play' && state !== 'dead') || (typeof NET !== 'undefined' && netUiBlocked())) padMenu([ev]);
  }
}
function padLost(P) { if (state === 'play' && !(typeof NET !== 'undefined' && NET.on)) { state = 'pause'; showScreen('pause'); } }
addEventListener('keydown', e => {
  if (capturing) { e.preventDefault(); captureCode(e.code); return; }
  keys[e.code] = true; const acts = actionsFor(e.code).map(a => a.id);
  if (state === 'play' && (acts.length || ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))) e.preventDefault();
  if (!e.repeat) dispatchFor('kb', e.code, acts);
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('mousedown', e => {
  mouse.x = e.clientX; mouse.y = e.clientY; const code = 'Mouse' + e.button;
  if (capturing) { e.preventDefault(); captureCode(code); return; }
  keys[code] = true;
  if (state === 'intro') { if (e.target.closest('#intro')) beginPlay(); return; }
  if (state === 'dialogue') { if (e.target.closest('#dialogue')) advanceDialogue(); return; }
  if (state === 'play' || state === 'dead') dispatchFor('kb', code, actionsFor(code).map(a => a.id));
});
addEventListener('mouseup', e => { keys['Mouse' + e.button] = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'play' && !(typeof NET !== 'undefined' && NET.on)) { state = 'pause'; showScreen('pause'); } });
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { initAudio(); state = 'menu'; musicOn = true; returnTo = 'menu'; showScreen(b.dataset.go); }));
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { if (returnTo === 'menu') state = 'menu'; showScreen(returnTo); }));
$('b-resume').onclick = beginPlay; $('b-restart').onclick = restart; $('b-quit').onclick = () => { state = 'menu'; showScreen('menu'); };
$('b-pcontrols').onclick = () => { returnTo = 'pause'; showScreen('controls'); }; $('b-psettings').onclick = () => { returnTo = 'pause'; showScreen('settings'); };
$('b-next').onclick = () => { startLevel(nextLevelId()); }; $('b-again').onclick = () => startLevel(lvlIdx); $('b-menu2').onclick = () => { state = 'menu'; showScreen('menu'); };

/* ---------- bucle ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); // primero: si algo falla en este cuadro, el bucle sigue
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  padEvents(padPoll()); if (typeof netTick === 'function') netTick(); if (typeof touchTick === 'function') touchTick(dt);
  if (state === 'play' || state === 'dead') { if (state === 'play') update(dt); else { for (const e of enemies) if (e.dead) updEnemy(e, dt); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; } parts = parts.filter(p => p.t > 0); shake *= .88; } }
  if (state === 'play') updateHUD();
  if (document.getElementById('settings').classList.contains('show')) beatDot();
  if (lvl && state !== 'menu') render(); else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07050c'; ctx.fillRect(0, 0, VW, VH); }
}
buildLogo(); (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => {});
requestAnimationFrame(frame);
// ganchos de prueba
window.__fyc = { respawn, get cam() { return cam; }, get SCALE() { return SCALE; }, mouse, get bullets() { return bullets; }, modOn, get MR() { return MR; }, castSpell, fireCannon, fishCall, fishParty, modAct, MODLV, MODS, startLevel, beginPlay, get state() { return state; }, get player() { return player; }, get enemies() { return enemies; }, enemiesAll: () => allEnemies(), get floors() { return floors; }, get cur() { return curFloor; }, useStairs, get stairs() { return stairs; }, get lvl() { return lvl; }, get boss() { return allEnemies().find(e => e.t.sr); }, killEnemy, beatBoss, get grenades() { return grenades; }, get barrels() { return barrels; }, get doors() { return doors; }, explode, meleeSweep, playerAttack, get items() { return items; }, save, LEVELS };
