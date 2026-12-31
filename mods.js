'use strict';
/* FRANCIS Y LOS CHUCHOS — MODS
   Cada mod suma armas, skins, habilidades, enemigos y 3 misiones propias. Se pueden equipar varios a la vez;
   sin mods equipados el juego base queda intacto. Este archivo se carga antes que game.js: sus funciones usan
   las variables del motor recién cuando se ejecutan. */

const MOD_ORDER = ['magia', 'peces', 'piratas'];
const MODS = {
  magia: {
    name: 'MAGIA', color: '#c08bff', tag: 'Hechizos, teletransporte y armas de fuego mágico.',
    desc: 'Francis aprende magia: maná que se recarga solo, cuatro hechizos y armas arcanas. Los brujos y el Archimago te van a devolver cada bola de fuego.',
    feats: [
      ['spell', 'Lanzar el hechizo elegido. Consume MANÁ (barra abajo al centro; se recarga solo y con cada enemigo caído).'],
      ['spellnext', 'Cambiar de hechizo: TELETRANSPORTE · BOLA DE FUEGO · NOVA ARCANA · ESCUDO ARCANO.'],
      [null, 'TELETRANSPORTE: apuntá con el mouse a un enemigo y aparecés a su ESPALDA, dejándolo aturdido (remátalo con otro golpe). Sin enemigo cerca, saltás hacia el cursor.'],
      [null, 'BOLA DE FUEGO: proyectil que explota al impactar (quema enemigos y barriles, no te daña). NOVA ARCANA: onda que aturde y empuja a todos los cercanos y borra sus balas. ESCUDO ARCANO: absorbe el próximo golpe mortal.'],
      [null, 'Armas del mod: BASTÓN DE FUEGO, VARITA ARCANA y ESPADA RÚNICA (aparecen en el piso de cualquier misión).'],
    ],
  },
  peces: {
    name: 'CON LOS TGPECES', color: '#4de3ff', tag: 'Tres peces aleatorios se suman al equipo.',
    desc: 'Cada misión se suman a Francis 3 peces al azar salidos de TGPECES, con su aspecto y su personalidad. Flotan en burbujas de agua (las balas no los tocan) y pelean a su manera.',
    feats: [
      ['fishcall', 'Los peces atacan YA al enemigo más cercano al cursor (saltándose la espera de su habilidad).'],
      ['fishparty', '¡FIESTA!: los peces bailan, tiran confeti y aturden a todos los enemigos que te ven (recarga 25 s).'],
      [null, 'PAYASO y BORRACHÍN muerden en carrera · AZULITO dispara chorros de agua que aturden · GLOBO se infla y empuja a todos · NEÓN y ENHARINADO sueltan rayitos.'],
      [null, 'Aturdir + golpear = remate. Los peces comentan la acción con sus frases de acuario.'],
      [null, 'Armas del mod: PEZ ESPADA, CAÑÓN DE BURBUJAS (aturde) y PEZ GLOBO (granada).'],
    ],
  },
  piratas: {
    name: 'PIRATAS, ESQUELETOS Y DEMONIOS', color: '#ff8a3c', tag: 'Cañonazos, calaveras que se levantan y diablillos.',
    desc: 'Mar, huesos y fuego del infierno. Los esqueletos se levantan de nuevo a los pocos segundos: hay que pisar los huesos. Francis ahora tiene un cañón de proa.',
    feats: [
      ['cannon', 'CAÑONAZO: bala de cañón en dirección al mouse; explota al chocar (recarga 7 s, no te daña).'],
      [null, 'MALDICIÓN: los ESQUELETOS se levantan UNA vez a los 5 s. Para que no vuelvan: rematálos con un golpe cuerpo a cuerpo sobre los huesos, o con una explosión/fuego.'],
      [null, 'Los DIABLILLOS son chicos y rapidísimos; los jefes pueden invocar refuerzos.'],
      [null, 'Armas del mod: SABLE DE ABORDAJE, TRABUCO, PISTOLA DE CHISPA y GUADAÑA.'],
    ],
  },
};

/* ---------- acciones configurables (aparecen en CONTROLES solo con el mod equipado) ---------- */
const MOD_ACTIONS = [
  { id: 'spell', name: 'Magia: lanzar hechizo', short: 'HECHIZO', color: '#c08bff', def: 'Space', mod: 'magia' },
  { id: 'spellnext', name: 'Magia: cambiar hechizo', short: 'CAMBIAR', color: '#a56bff', def: 'KeyQ', mod: 'magia' },
  { id: 'fishcall', name: 'Peces: ¡atacar!', short: 'PECES', color: '#4de3ff', def: 'KeyG', mod: 'peces' },
  { id: 'fishparty', name: 'Peces: ¡fiesta!', short: 'FIESTA', color: '#7af0b0', def: 'KeyH', mod: 'peces' },
  { id: 'cannon', name: 'Piratas: cañonazo', short: 'CAÑÓN', color: '#ff8a3c', def: 'KeyC', mod: 'piratas' },
];

/* ---------- armas ---------- */
const MODW = {
  // magia
  staff:   { name: 'BASTÓN DE FUEGO', sfx: 'fire', gun: true, ammo: 14, cd: .5, spread: .03, pellets: 1, speed: 270, life: 1.2, fire: true, splash: 30, col: '#ff7a1a', noise: 240, kick: 1, len: 24, mod: 'magia' },
  wand:    { name: 'VARITA ARCANA', sfx: 'zap', gun: true, ammo: 28, cd: .15, spread: .06, pellets: 1, speed: 390, life: 1, auto: true, col: '#c08bff', noise: 200, len: 13, mod: 'magia' },
  runeblade: { name: 'ESPADA RÚNICA', melee: true, range: 29, arc: 2.5, cd: .4, dmg: 4, len: 23, mod: 'magia' },
  // peces
  swordfish: { name: 'PEZ ESPADA', melee: true, range: 37, arc: 1.5, cd: .5, dmg: 4, len: 30, mod: 'peces' },
  bubblegun: { name: 'CAÑÓN DE BURBUJAS', sfx: 'bubble', gun: true, ammo: 20, cd: .34, spread: .2, pellets: 3, speed: 210, life: .85, stun: true, col: '#8fe3ff', noise: 160, len: 16, mod: 'peces' },
  puffer:  { name: 'PEZ GLOBO', grenade: true, ammo: 2, cd: .7, noise: 120, len: 9, R: 44, mod: 'peces' },
  // piratas
  cutlass: { name: 'SABLE', melee: true, range: 30, arc: 2.4, cd: .33, dmg: 4, len: 22, mod: 'piratas' },
  blunder: { name: 'TRABUCO', sfx: 'shotgun', gun: true, ammo: 3, cd: 1.1, spread: .42, pellets: 9, speed: 270, life: .45, kick: 4, noise: 360, len: 24, mod: 'piratas' },
  flint:   { name: 'PISTOLA DE CHISPA', sfx: 'shotgun', gun: true, ammo: 2, cd: .6, spread: .01, pellets: 1, speed: 500, life: 1.5, pierce: true, kick: 2, noise: 340, len: 13, mod: 'piratas' },
  scythe:  { name: 'GUADAÑA', melee: true, range: 35, arc: 3.4, cd: .6, dmg: 4, len: 27, mod: 'piratas' },
  // armas de enemigos del mod (no se sueltan)
  hex:     { name: 'HECHIZO', sfx: 'fire', gun: true, ammo: 99, cd: 1.3, spread: .02, pellets: 1, speed: 160, life: 2.4, fire: true, splash: 0, col: '#ff5ad1', noise: 200, len: 13, ecd: 1.4, nodrop: true, look: 'wand' },
  hexb:    { name: 'HECHIZO MAYOR', sfx: 'fire', gun: true, ammo: 99, cd: 1, spread: .3, pellets: 3, speed: 170, life: 2.4, fire: true, splash: 0, col: '#b266ff', noise: 220, len: 24, ecd: 1, nodrop: true, look: 'staff' },
  apstaff: { name: 'BASTÓN', melee: true, range: 24, arc: 2, cd: .5, dmg: 3, len: 20, nodrop: true, look: 'staffm' },
  rod:     { name: 'CAÑA', melee: true, range: 28, arc: 1.4, cd: .7, dmg: 3, len: 26, nodrop: true, look: 'rodm' },
  harpoon: { name: 'ARPÓN', sfx: 'throw', gun: true, ammo: 99, cd: 1.3, spread: .012, pellets: 1, speed: 430, life: 1.5, noise: 240, len: 26, ecd: 2.1, nodrop: true, look: 'harpoonm' },
  jaw:     { name: 'MANDÍBULA', melee: true, range: 17, arc: 1.9, cd: .45, nodrop: true, len: 0 },
  bonesword: { name: 'SABLE ÓSEO', melee: true, range: 24, arc: 2, cd: .5, dmg: 3, len: 21, nodrop: true, look: 'cutlass' },
  bonegun: { name: 'TRABUCO ÓSEO', sfx: 'shotgun', gun: true, ammo: 99, cd: 1.5, spread: .35, pellets: 6, speed: 250, life: .5, noise: 300, len: 24, ecd: 1.7, nodrop: true, look: 'blunder' },
  claws:   { name: 'GARRAS', melee: true, range: 13, arc: 1.7, cd: .5, nodrop: true, len: 0 },
  hellfire: { name: 'FUEGO INFERNAL', sfx: 'fire', gun: true, ammo: 99, cd: 1, spread: .45, pellets: 5, speed: 150, life: 2.6, fire: true, splash: 0, col: '#ff4a1a', noise: 240, len: 22, ecd: .95, nodrop: true, look: 'staff' },
};
const MODPICK = { '1': 'staff', '2': 'wand', '3': 'runeblade', '4': 'swordfish', '5': 'bubblegun', '6': 'puffer', '7': 'cutlass', '8': 'blunder', '9': 'flint', '0': 'scythe' };
const MODLOOT = { magia: ['staff', 'wand', 'runeblade'], peces: ['swordfish', 'bubblegun', 'puffer'], piratas: ['cutlass', 'blunder', 'flint', 'scythe'] };

/* ---------- enemigos ---------- */
const MODETYPE = {
  W: { w: 'hex', hp: 1, spd: 60, fur: '#6b5a8c', fur2: '#463a66', body: '#5b3f8e', deco: 'wizard', bandana: null, beard: '#cfc6e8', mod: 'magia' },
  V: { w: 'apstaff', hp: 1, spd: 86, fur: '#5a7aa6', fur2: '#3a557d', body: '#3f64a8', deco: 'wizardS', bandana: null, beard: '#d9dff0', mod: 'magia' },
  A: { w: 'hexb', hp: 20, spd: 62, boss: true, mb: true, name: 'ARCHIMAGO', ai: 'archi', fur: '#3a2b5a', fur2: '#241a3d', body: '#2a1d4a', deco: 'archmage', bandana: null, beard: '#ece3ff', mod: 'magia' },
  F: { w: 'rod', hp: 1, spd: 76, reach: 30, fur: '#7a8a6a', fur2: '#55644a', body: '#e0b81c', deco: 'fisher', bandana: null, beard: '#e9dfcf', mod: 'peces' },
  L: { w: 'harpoon', hp: 1, spd: 60, fur: '#6a8294', fur2: '#46596a', body: '#2f7a5a', deco: 'fisher', bandana: null, beard: '#e9dfcf', mod: 'peces' },
  Y: { w: 'jaw', hp: 22, spd: 70, boss: true, mb: true, name: 'TIBURÓN PITBULL', ai: 'shark', reach: 22, fur: '#6f8aa0', fur2: '#46607a', body: '#7a96ac', deco: 'shark', bandana: null, beard: '#e8eef2', mod: 'peces' },
  O: { w: 'bonesword', hp: 1, spd: 84, fur: '#ece6d2', fur2: '#bdb69c', body: '#ece6d2', deco: 'skull', bandana: '#c4271f', skel: true, revive: true, beard: '#ece6d2', mod: 'piratas' },
  I: { w: 'bonegun', hp: 1, spd: 58, fur: '#e3ddc6', fur2: '#b5ae94', body: '#e3ddc6', deco: 'skull', bandana: '#2b3a7a', skel: true, revive: true, beard: '#e3ddc6', mod: 'piratas' },
  T: { w: 'claws', hp: 1, spd: 138, small: true, wind: .15, reach: 15, fur: '#c4271f', fur2: '#8a1a14', body: '#c4271f', deco: 'devil', bandana: null, beard: '#ff9a6a', mod: 'piratas' },
  N: { w: 'hellfire', hp: 26, spd: 60, boss: true, mb: true, name: 'DEMONIO JEFE', ai: 'demon', fur: '#7a0f1b', fur2: '#4a0710', body: '#7a0f1b', deco: 'devilB', bandana: null, beard: '#ff9a6a', mod: 'piratas' },
};

/* ---------- skins de Francis ---------- */
const MODSKINS = [
  { id: 'hechicera', name: 'Hechicera', price: 90, mod: 'magia', desc: 'Túnica violeta y sombrero de estrellas.', opts: { body: '#5b2a86', deco: 'wizard', beard: '#e8defa' } },
  { id: 'archimaga', name: 'Archimaga', price: 160, mod: 'magia', desc: 'Manto blanco y dorado con halo.', opts: { body: '#f1e6c4', deco: 'archmage', beard: '#fff8e0' } },
  { id: 'pescadora', name: 'Pescadora', price: 90, mod: 'peces', desc: 'Piloto amarillo y sombrero de lluvia.', opts: { body: '#ffcf1f', deco: 'fisher' } },
  { id: 'buzo_acuario', name: 'Buzo de Acuario', price: 160, mod: 'peces', desc: 'Traje de neoprene y casco con burbujas.', opts: { body: '#2b6fb0', deco: 'diver' } },
  { id: 'capitana', name: 'Capitana', price: 90, mod: 'piratas', desc: 'Casaca roja, tricornio y parche.', opts: { body: '#8a1626', deco: 'captain' } },
  { id: 'diablita', name: 'Diablita', price: 160, mod: 'piratas', desc: 'Cuernos, cola y mucha mala leche.', opts: { body: '#b3201c', deco: 'devil', beard: '#ffb08a' } },
];

/* ---------- niveles de mods ---------- */
const MODLV = {};
if (typeof MOD_LEVELS !== 'undefined') MOD_ORDER.forEach(m => (MOD_LEVELS[m] || []).forEach((L, i) => { L.id = m + ':' + i; L.mod = m; L.stage = 'mod'; L.idx = i; MODLV[L.id] = L; }));
const modLevelsOf = m => (MOD_LEVELS && MOD_LEVELS[m]) || [];
const modList = () => (typeof NET !== 'undefined' && NET.on && NET.mods) || (save && save.mods);
const modOn = id => { const l = modList(); return !!(l && l.includes(id)); };
const modAny = () => { const l = modList(); return !!(l && l.length); };
const modsEquipped = () => MOD_ORDER.filter(modOn);

/* ---------- dibujo extra para perros y armas ---------- */
const MODDECO = {
  wizard(g, o) { g.fillStyle = '#3b1b66'; g.beginPath(); g.arc(7, 0, 7.4, 0, 7); g.fill(); g.fillStyle = o.hatC || '#5b2a86'; g.beginPath(); g.arc(7, 0, 5.2, 0, 7); g.fill(); g.fillStyle = '#ffe14d'; g.fillRect(5.6, -.7, 1.6, 1.6); g.fillRect(8, -2.6, 1.2, 1.2); g.fillRect(8.4, 1.6, 1.2, 1.2); },
  wizardS(g) { g.fillStyle = '#244a86'; g.beginPath(); g.arc(7, 0, 6.6, 0, 7); g.fill(); g.fillStyle = '#3f64a8'; g.beginPath(); g.arc(7, 0, 4.4, 0, 7); g.fill(); g.fillStyle = '#ffe14d'; g.fillRect(6.4, -.6, 1.4, 1.4); },
  archmage(g, o) { g.strokeStyle = '#ffd34a'; g.lineWidth = 1.4; g.beginPath(); g.arc(7.5, 0, 7.4, 0, 7); g.stroke(); g.fillStyle = '#ffd34a'; g.fillRect(-9, -1, 5, 2); g.fillRect(-3, -6.4, 1.4, 12.8); },
  fisher(g) { g.fillStyle = '#d9a800'; g.beginPath(); g.arc(7, 0, 7.2, 0, 7); g.fill(); g.fillStyle = '#ffcf1f'; g.beginPath(); g.arc(7.5, 0, 4.8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(5, -3, 3, 1.2); },
  diver(g) { g.fillStyle = 'rgba(150,220,255,.5)'; g.strokeStyle = '#b8c4cc'; g.lineWidth = 1.6; g.beginPath(); g.arc(8, 0, 7.2, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#e6f6ff'; g.fillRect(11, -5, 1.4, 1.4); g.fillRect(12.6, -3.2, 1, 1); g.fillStyle = '#7a8a94'; g.fillRect(1.6, -1.4, 3, 2.8); },
  captain(g) { g.fillStyle = '#111'; g.beginPath(); g.moveTo(3, -7.5); g.lineTo(12, -1.6); g.lineTo(12, 1.6); g.lineTo(3, 7.5); g.lineTo(5.5, 0); g.fill(); g.fillStyle = '#ffd34a'; g.fillRect(4.6, -.6, 1.6, 1.6); g.fillStyle = '#000'; g.fillRect(10, 1.4, 2.6, 2.2); g.fillStyle = '#ffd34a'; g.fillRect(-4, -4, 1.4, 1.4); g.fillRect(-4, 2.6, 1.4, 1.4); },
  devil(g, o) { g.fillStyle = '#ffe9c8'; g.beginPath(); g.moveTo(9, -4.2); g.lineTo(15, -8.6); g.lineTo(12, -2.6); g.fill(); g.beginPath(); g.moveTo(9, 4.2); g.lineTo(15, 8.6); g.lineTo(12, 2.6); g.fill(); g.strokeStyle = '#8a1a14'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-9, 0); g.lineTo(-14, 3); g.lineTo(-16, 1); g.stroke(); },
  devilB(g) { MODDECO.devil(g); g.fillStyle = '#ffd34a'; g.fillRect(6, -5, 1.6, 10); g.fillRect(7.6, -5, 1.2, 2); g.fillRect(7.6, 3, 1.2, 2); },
  skull(g) { g.fillStyle = '#f3eedc'; g.beginPath(); g.arc(8, 0, 5.6, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(8.6, -3.8, 2.6, 2.6); g.fillRect(8.6, 1.2, 2.6, 2.6); g.fillRect(12.4, -.6, 1.6, 1.2); g.fillStyle = '#b9b39d'; g.fillRect(-6, -4, 1, 8); g.fillRect(-3, -5, 1, 10); g.fillRect(0, -5, 1, 10); },
  shark(g) { g.fillStyle = '#546f86'; g.beginPath(); g.moveTo(-6, -1); g.lineTo(-1, -11); g.lineTo(3, -1); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(13.2, -3 + i * 2, 1.6, 1.2); g.fillStyle = '#fff'; g.fillRect(-6, -1, 7, 2); },
};
function modDecoDraw(g, o) { if (o.deco && MODDECO[o.deco]) MODDECO[o.deco](g, o); }

function modDrawWeapon(g, k) { // devuelve true si dibujó
  if (k === 'staff') { g.strokeStyle = '#7a4a22'; g.lineCap = 'round'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-5, 0); g.lineTo(21, 0); g.stroke(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(23, 0, 3.4 + Math.sin(performance.now() / 120) * .5, 0, 7); g.fill(); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(23, 0, 1.6, 0, 7); g.fill(); }
  else if (k === 'staffm') { g.strokeStyle = '#8a5a2a'; g.lineCap = 'round'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-3, 0); g.lineTo(18, 0); g.stroke(); g.fillStyle = '#7ad0ff'; g.beginPath(); g.arc(19, 0, 2.6, 0, 7); g.fill(); }
  else if (k === 'wand') { g.fillStyle = '#2a1a3a'; g.fillRect(-2, -1.1, 11, 2.2); g.fillStyle = '#c08bff'; g.fillRect(9, -1.4, 3, 2.8); g.fillStyle = '#fff'; g.fillRect(11.6, -.8, 1.4, 1.6); }
  else if (k === 'runeblade') { g.fillStyle = '#3a2a5a'; g.fillRect(-2, -1.4, 5, 2.8); g.fillStyle = '#c08bff'; g.fillRect(3, -3.6, 1.6, 7.2); g.fillStyle = '#d9d0ff'; g.beginPath(); g.moveTo(4.5, -2); g.lineTo(21, -1.4); g.lineTo(24, 0); g.lineTo(21, 1.4); g.lineTo(4.5, 2); g.fill(); g.fillStyle = '#7a4aff'; g.fillRect(8, -.5, 2, 1); g.fillRect(13, -.5, 2, 1); }
  else if (k === 'swordfish') { g.fillStyle = '#3d6fa8'; g.beginPath(); g.ellipse(2, 0, 6, 3.6, 0, 0, 7); g.fill(); g.fillStyle = '#9fd0ff'; g.beginPath(); g.moveTo(6, -1.2); g.lineTo(30, 0); g.lineTo(6, 1.2); g.fill(); g.fillStyle = '#e8412f'; g.fillRect(-5, -1, 3, 2); g.fillStyle = '#fff'; g.fillRect(4, -1.6, 1.4, 1.4); }
  else if (k === 'bubblegun') { g.fillStyle = '#2d5f8a'; g.fillRect(-2, -2.4, 10, 4.8); g.fillStyle = '#8fe3ff'; g.fillRect(8, -3.4, 7, 6.8); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(16, 0, 2.2, 0, 7); g.fill(); g.fillStyle = '#1b3b5a'; g.fillRect(0, 2, 3, 5); }
  else if (k === 'puffer') { g.fillStyle = '#e8c23a'; g.beginPath(); g.arc(4, 0, 4.6, 0, 7); g.fill(); g.fillStyle = '#b8901a'; for (let i = 0; i < 8; i++) { const a = i * .785; g.fillRect(4 + Math.cos(a) * 4.8 - .6, Math.sin(a) * 4.8 - .6, 1.4, 1.4); } g.fillStyle = '#000'; g.fillRect(6.4, -2, 1.2, 1.2); g.fillRect(6.4, 1, 1.2, 1.2); }
  else if (k === 'rodm') { g.strokeStyle = '#6b4a2a'; g.lineCap = 'round'; g.lineWidth = 2; g.beginPath(); g.moveTo(-2, 0); g.lineTo(26, 0); g.stroke(); g.strokeStyle = '#ddd'; g.lineWidth = .7; g.beginPath(); g.moveTo(26, 0); g.lineTo(28, 5); g.stroke(); g.strokeStyle = '#aab'; g.lineWidth = 1.2; g.beginPath(); g.arc(28, 6.6, 1.8, -1.5, 2.2); g.stroke(); }
  else if (k === 'harpoonm') { g.strokeStyle = '#5a3d22'; g.lineCap = 'round'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-6, 0); g.lineTo(24, 0); g.stroke(); g.fillStyle = '#c9d2d9'; g.beginPath(); g.moveTo(22, -3); g.lineTo(30, 0); g.lineTo(22, 3); g.lineTo(24, 0); g.fill(); }
  else if (k === 'cutlass') { g.fillStyle = '#5a3a1a'; g.fillRect(-2, -1.4, 5, 2.8); g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(3.5, 0, 3.2, -1.5, 1.5); g.stroke && 0; g.fillRect(3, -3.2, 1.6, 6.4); g.fillStyle = '#e6eef5'; g.beginPath(); g.moveTo(4.6, -2); g.quadraticCurveTo(15, -4.4, 23, 1.2); g.lineTo(22, 2); g.quadraticCurveTo(14, -.4, 4.6, 1.6); g.fill(); }
  else if (k === 'blunder') { g.fillStyle = '#5a3a1a'; g.fillRect(-7, -1.9, 10, 3.8); g.fillStyle = '#7a7f86'; g.fillRect(3, -1.2, 16, 2.4); g.beginPath(); g.moveTo(17, -1.2); g.lineTo(25, -4); g.lineTo(25, 4); g.lineTo(17, 1.2); g.fill(); g.fillStyle = '#c9a23a'; g.fillRect(5, -2, 1.4, 4); g.fillRect(11, -2, 1.4, 4); }
  else if (k === 'flint') { g.fillStyle = '#5a3a1a'; g.fillRect(-2, -1.6, 5, 5.6); g.fillStyle = '#6e737b'; g.fillRect(0, -2.6, 12, 3.2); g.fillStyle = '#c9a23a'; g.fillRect(1, -2.6, 2, 3.2); g.fillStyle = '#9aa'; g.fillRect(-1, -3.8, 2.4, 1.4); }
  else if (k === 'scythe') { g.strokeStyle = '#4a3320'; g.lineCap = 'round'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 0); g.lineTo(26, 0); g.stroke(); g.fillStyle = '#d9e2e8'; g.beginPath(); g.moveTo(24, -1); g.quadraticCurveTo(34, -2, 36, 9); g.quadraticCurveTo(29, 3, 23, 2); g.fill(); }
  else return false;
  return true;
}

/* ---------- audio extra ---------- */
function modSfx(k, t) {
  if (k === 'tp') { tone(300, t, .28, 'sine', .3, 1400); tone(1500, t + .12, .2, 'triangle', .18, 300); }
  else if (k === 'fire') { noise(t, .22, .5, 1200); tone(180, t, .25, 'sawtooth', .25, 520); }
  else if (k === 'nova') { noise(t, .4, .55, 500); tone(120, t, .45, 'sine', .45, 600); }
  else if (k === 'shield') { tone(520, t, .12, 'triangle', .25); tone(780, t + .08, .18, 'triangle', .25); tone(1040, t + .16, .2, 'triangle', .22); }
  else if (k === 'cannon') { noise(t, .5, 1, 600); tone(80, t, .4, 'sawtooth', .5, 30); }
  else if (k === 'bubble') { tone(500, t, .08, 'sine', .18, 900); }
  else if (k === 'glub') { tone(260, t, .07, 'sine', .14, 480); tone(380, t + .06, .08, 'sine', .12, 220); }
  else if (k === 'zap') { noise(t, .1, .4, 4200); tone(900, t, .12, 'square', .15, 200); }
  else if (k === 'crush') { noise(t, .12, .5, 900); tone(160, t, .1, 'square', .2, 70); }
  else if (k === 'rise') { tone(110, t, .3, 'sawtooth', .22, 220); }
}

/* ---------- peces (inspirados en TGPECES) ---------- */
const FISH_SH = [
  [".....FFF.....", "T..BBBBBBB...", "TTBBBBBBBBB..", "TTBBBBBBBEBB.", "TTBBBBBBBBBB.", "TTBBBBBBBBB..", "T..BBBBBFF...", "......FF....."],
  ["T....BBBBB.....", "TTBBBBBBBBBBB..", "TTBBBBBBBBBEBB.", "TTBBBBBBBBBBB..", "T....FBBBB....."],
  ["...BBBB...", "..BBBBBB..", ".BBBBBBBB.", "TBBBBBBEBB", "TBBBBBBBBB", ".BBBBBBBB.", "..BBBBBB..", "..FBBBBF..", "...BBBB..."],
  [".....F.....", "....FF.....", "...FBBB....", "T.BBBBBB...", "TBBBBBBEB..", "TBBBBBBBBB.", "T.BBBBBBB..", "..BBBBBB...", "...FBBB....", "....FF.....", ".....F....."],
  [".......FF........", "......FBBB.......", "T...BBBBBBBBBBB..", "TT.BBBBBBBBBEBBB.", "T...BBBBBBBBBBB..", ".....BBBBFFBB....", "......FF........."],
  ["......BBB......", "....BBBBBBB....", "..FBBBBBBBBBF..", "TTBBBBBBBBBEBBB", "..FBBBBBBBBBF..", "....BBBBBBB....", "......BBB......"],
];
function fishShp(k, i, j, w, h) {
  const cx = w * .55, cy = (h - 1) / 2, dx = i - cx, dy = j - cy;
  if (k === 8) { const R = Math.min(h * .5, w * .32), X = dx / R * 1.15, Y = -dy / R * 1.15 + .12; return (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0; }
  const R = Math.min(h * .55, w * .34), r = R * .45, a = Math.atan2(dy, dx) + Math.PI / 2, P = Math.PI * 2 / 5, t = (((a % P) + P) % P) / P;
  return Math.hypot(dx, dy) <= r + (R - r) * Math.abs(2 * t - 1);
}
function fishSprite(s) {
  const g = FISH_SH[s.sh], h = g.length, w = g[0].length, c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2; const k = c.getContext('2d');
  const get = (i, j) => (g[j] || '')[i] || '.';
  k.fillStyle = '#0a1020';
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (get(i, j) === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => get(i + a, j + b) !== '.')) k.fillRect(i + 1, j + 1, 1, 1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const ch = get(i, j); let q = null;
    if (ch === 'E') q = '#0a1020'; else if (ch === 'F' || ch === 'T') q = s.f;
    else if (ch === 'B') { const o = [0, i % 4 === 3, (i + j * 2) % 5 === 0, j >= h - 3 && j < h - 1, (i + j) % 4 === 0, ((i >> 1) + (j >> 1)) % 2 === 1, j < h / 3, i >= w * .65, fishShp(8, i, j, w, h), fishShp(9, i, j, w, h)][s.pt]; q = o ? s.p : s.b; }
    if (q) { k.fillStyle = q; k.fillRect(i + 1, j + 1, 1, 1); }
  }
  return c;
}
const FISH_ARCH = [
  { id: 'payaso', n: 'Payaso', s: { sh: 0, pt: 1, b: '#ff8a1f', f: '#ff8a1f', p: '#ffffff' }, beh: 'dash', trait: 'Valiente y bocón', col: '#ff9a3c',
    say: ['¡Glub! ¡Soy el más bravo!', 'Yo muerdo primero', '¡Ñam ñam, a morder!', 'Nadando y peleando'], hit: ['¡Mordisco!', '¡Payasada!'] },
  { id: 'azulito', n: 'Azulito', s: { sh: 1, pt: 3, b: '#2f7bff', f: '#ffd23f', p: '#1a3fa8' }, beh: 'jet', trait: 'Tímido y estudioso', col: '#6fa8ff',
    say: ['Mejor desde lejos...', 'Calculé la trayectoria', 'No me miren, glub', '¿Y si leemos un libro?'], hit: ['¡Chorro!', 'Perdón...'] },
  { id: 'globo', n: 'Globo', s: { sh: 2, pt: 2, b: '#ffe14d', f: '#ff9a3d', p: '#d9772b' }, beh: 'pulse', trait: 'Glotón y dormilón', col: '#ffe14d',
    say: ['Tengo hambre...', 'Qué sueño, glub', '¿Hay comida acá?', 'Me inflo y listo'], hit: ['¡PUF!', '¡Inflado!'] },
  { id: 'neon', n: 'Neón', s: { sh: 1, pt: 1, b: '#3df5c8', f: '#ff4fa3', p: '#ff4fa3' }, beh: 'zap', trait: 'Veloz e hiperactivo', col: '#3df5c8',
    say: ['¡Soy veloz como el rayo!', '¡Rápido rápido rápido!', 'Casi tan rápido', '¡Zzzap!'], hit: ['¡ZAP!', '¡Chispa!'] },
  { id: 'borrachin', n: 'Borrachín', s: { sh: 3, pt: 4, b: '#9fd8c2', f: '#7fd6c2', p: '#c0392b' }, beh: 'dash', wob: true, trait: 'Todo le da vueltas', col: '#7fd6c2',
    say: ['Hip... ¿quién movió el mar?', 'Yo no fui, glub', 'Todo gira... jiji', 'Un vodka y me voy'], hit: ['¡Hip! ¡Golpe!', '¡Ups!'] },
  { id: 'enharinado', n: 'Enharinado', s: { sh: 4, pt: 5, b: '#f4f0dc', f: '#9fd8ff', p: '#d8d2c2' }, beh: 'zap', fast: true, trait: 'Polvo en las aletas', col: '#d8f0ff',
    say: ['¡Estoy enharinado!', 'Soy un rayo blanco', 'Ni me hables de harina', '¡Voy a mil!'], hit: ['¡ZAP!', '¡Fuiii!'] },
];
const FISH_NAMES = ['Burbuja', 'Chispa', 'Sushi', 'Fideo', 'Pochoclo', 'Anchoa', 'Glub', 'Mojarra', 'Pejerrey', 'Bagre', 'Cumbia', 'Tonina', 'Milanesa', 'Sardina', 'Mate', 'Dorado'];
const FISH_PAL = [['#ff6f91', '#ffd1dc', '#c4366a'], ['#a06bff', '#ffe14d', '#5a2eb8'], ['#4cd964', '#fff', '#1f8f37'], ['#ff5d4d', '#ffd35a', '#9c2217']];
function modPickFish() { // siempre 3 de los 4 peces plantilla de TGPECES (Payaso, Azulito, Globo, Neón), con su nombre y sus colores
  const idx = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, 3);
  return idx.map((ai, k) => {
    const a = FISH_ARCH[ai], s = Object.assign({ sz: ai === 3 ? 2 : 3 }, a.s);
    return { spec: { ai, s, name: a.n }, arch: a, name: a.n, cv: fishSprite(s), x: 0, y: 0, vx: 0, vy: 0, r: 5, cd: rand(.8, 2), t: rand(0, 6), sayT: rand(4, 8), dashT: 0, chg: 0, sleepT: 0, ang: 0, slot: k, tgt: null, force: null, st: 0, stT: 0, stCd: rand(10, 24) };
  });
}

function modFishFromSpec(sp, k) { const a = FISH_ARCH[sp.ai]; return { spec: sp, arch: a, name: sp.name, cv: fishSprite(sp.s), x: 0, y: 0, vx: 0, vy: 0, r: 5, cd: 1, t: rand(0, 6), sayT: 6, dashT: 0, chg: 0, sleepT: 0, ang: 0, slot: k, tgt: null, force: null, say: null, st: 0, stT: 0, stCd: 0 }; }
/* estados temporales de los peces (como en TGPECES): 1 = borrachín, 2 = enharinado; después vuelven a su nombre */
const FISH_ST = [null, { n: 'Borrachín', col: '#7fd6c2', tint: 'rgba(127,214,194,.5)', on: ['Hip... ¿quién movió el mar?', 'Todo gira... jiji', 'Un vodka y me voy'] }, { n: 'Enharinado', col: '#d8f0ff', tint: 'rgba(255,255,255,.72)', on: ['¡Estoy enharinado!', 'Soy un rayo blanco', '¡Voy a mil!'] }];
const fishNm = f => (FISH_ST[f.st] || f.arch).n;
function fishTint(f) { if (!f.st) return f.cv; if (f.tc && f.tc.st === f.st && f.tc.src === f.cv) return f.tc.cv; const c = document.createElement('canvas'); c.width = f.cv.width; c.height = f.cv.height; const k = c.getContext('2d'); k.drawImage(f.cv, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = FISH_ST[f.st].tint; k.fillRect(0, 0, c.width, c.height); f.tc = { st: f.st, src: f.cv, cv: c }; return c; }
/* ---------- estado y ciclo de vida ---------- */
let MR = { fish: [], fx: [], partyCd: 0, cannonCd: 0, spellCd: 0, spellSel: 0, shield: 0, hud: '' };
const MAG_SPELLS = [
  { id: 'tp', n: 'TELETRANSPORTE', cost: 35 }, { id: 'fire', n: 'BOLA DE FUEGO', cost: 18 }, { id: 'nova', n: 'NOVA ARCANA', cost: 40 }, { id: 'shield', n: 'ESCUDO ARCANO', cost: 30 },
];
const MOD_JET = { speed: 270, life: .9, spread: .02, stun: true, col: '#8fe3ff' };
const MOD_FIREBALL = { speed: 300, life: 1.1, spread: 0, fire: true, splash: 34, col: '#ff7a1a' };
const MOD_CANNON = { speed: 270, life: 1.5, spread: 0, ball: true, fire: true, splash: 46, col: '#222', cannon: true };

function modStart(startFloor) {
  MR = { fish: [], fx: [], partyCd: 0, cannonCd: 0, spellCd: 0, spellSel: 0, shield: 0, hud: '', said: false }; document.getElementById('hud-mod').innerHTML = '';
  player.mana = 100;
  if (modOn('peces')) { MR.fish = modPickFish(); MR.fish.forEach((f, i) => { f.x = player.x + (i - 1) * 14; f.y = player.y + 10; f.say = null; }); MR.greet = 1.2; }
  // armas de los mods equipados repartidas por la misión (las misiones de cada mod ya traen las suyas)
  const f = floors[startFloor], W0 = f.MW, H0 = f.MH, seen = new Uint8Array(W0 * H0), q = [], sx = Math.floor(f.start.x / TS), sy = Math.floor(f.start.y / TS), spots = [];
  q.push([sx, sy]); seen[sy * W0 + sx] = 1;
  while (q.length) { const [x, y] = q.pop(); if (!f.out[y * W0 + x] && f.grid[y * W0 + x] === 0 && Math.hypot(x - sx, y - sy) > 3) spots.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W0 || ny >= H0 || seen[ny * W0 + nx]) continue; const v = f.grid[ny * W0 + nx]; if (v === 0 || v === 3) { seen[ny * W0 + nx] = 1; q.push([nx, ny]); } } }
  spots.sort(() => Math.random() - .5);
  modsEquipped().forEach(m => { if (lvl.mod === m) return; MODLOOT[m].slice().sort(() => Math.random() - .5).slice(0, 2).forEach(k => { const s = spots.pop(); if (!s) return; f.items.push({ x: s[0] * TS + TS / 2, y: s[1] * TS + TS / 2, k, ammo: W[k].ammo || 0, ang: rand(0, 6.28) }); }); });
}
function modOnKill(e) { if (modOn('magia') && player) player.mana = Math.min(100, (player.mana || 0) + 12); }
function modShield() { if (MR.shield > 0) { MR.shield = 0; if (pops) pops.push({ x: player.x, y: player.y - 14, t: 1, txt: '¡ESCUDO!', c: '#c08bff' }); shake = Math.max(shake, 5); MR.fx.push({ k: 'ring', x: player.x, y: player.y, t: .4, T: .4, R: 22, c: '#c08bff' }); return true; } return false; }
function modOnDeath() { MR.fish.forEach((f, i) => { if (i === 0) pops.push({ x: f.x, y: f.y - 16, t: 1.8, txt: '¡NOOO, JEFA!', c: f.arch.col }); }); }

const freeSpot = (x, y, r) => !solidAt(x, y) && !solidAt(x + r, y) && !solidAt(x - r, y) && !solidAt(x, y + r) && !solidAt(x, y - r);
function modPuff(x, y, c, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(20, 90); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: rand(.25, .5), c }); } }
function fireBlast(x, y, R, dmg) {
  expl.push({ x, y, t: .3, R }); shake = Math.max(shake, 5); sfx('shotgun'); noiseAt(x, y, 260);
  modPuff(x, y, '#ff9a3c', 14); modPuff(x, y, '#ffe14d', 8);
  for (const e of enemies) { if (!targetable(e)) continue; if (Math.hypot(e.x - x, e.y - y) < R + e.r && los(x, y, e.x, e.y)) damageEnemy(e, e.t.boss ? 2 : (dmg || 5), Math.atan2(e.y - y, e.x - x), 'blast'); }
  for (const e of enemies) if (e.dead && e.reviveT > 0 && Math.hypot(e.x - x, e.y - y) < R + 10) modCrush(e);
  for (const b of barrels.slice()) if (Math.hypot(b.x - x, b.y - y) < R + 10) explodeBarrel(b);
  flowTile = -1;
}
function modCrush(e) {
  e.reviveT = 0; e.crushed = true; sfx('crush'); modPuff(e.x, e.y, '#f3eedc', 10); pops.push({ x: e.x, y: e.y - 10, t: .9, txt: '¡HUESOS TRITURADOS!', c: '#ffe14d' }); checkCleared();
}
function modMeleeCrush(wk, def) {
  if (!player.swingHit) return;
  for (const e of enemies) {
    if (!(e.dead && e.reviveT > 0) || player.swingHit.has(e)) continue;
    const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy); if (d > def.range + 9) continue;
    if (Math.abs(angDiff(Math.atan2(dy, dx), player.swingAng)) < Math.max(def.arc / 2, .5) + .4) { player.swingHit.add(e); modCrush(e); }
  }
}

/* ---------- acciones del jugador ---------- */
function modAct(acts) {
  if (player.dead) return;
  if (acts.includes('spellnext') && modOn('magia')) { MR.spellSel = (MR.spellSel + 1) % MAG_SPELLS.length; pops.push({ x: player.x, y: player.y - 16, t: .9, txt: MAG_SPELLS[MR.spellSel].n, c: '#c08bff' }); }
  if (acts.includes('spell') && modOn('magia')) castSpell();
  if (acts.includes('cannon') && modOn('piratas')) fireCannon();
  if (acts.includes('fishcall') && modOn('peces')) fishCall();
  if (acts.includes('fishparty') && modOn('peces')) fishParty();
}
function castSpell() {
  const sp = MAG_SPELLS[MR.spellSel];
  if (MR.spellCd > 0) return;
  if ((player.mana || 0) < sp.cost) { sfx('empty'); pops.push({ x: player.x, y: player.y - 16, t: .8, txt: 'SIN MANÁ', c: '#8a8aff' }); MR.spellCd = .25; return; }
  const ap = aimPt(), wx = ap.x, wy = ap.y; let ok = true;
  if (sp.id === 'tp') ok = spellTeleport(wx, wy);
  else if (sp.id === 'fire') { const mx = player.x + Math.cos(player.ang) * 14, my = player.y + Math.sin(player.ang) * 14; fireBullet(mx, my, player.ang, MOD_FIREBALL, 'p'); sfx('shotgun'); shake = Math.max(shake, 2); noiseAt(player.x, player.y, 200); }
  else if (sp.id === 'nova') spellNova();
  else if (sp.id === 'shield') { MR.shield = 6; sfx('pickup'); MR.fx.push({ k: 'ring', x: player.x, y: player.y, t: .5, T: .5, R: 26, c: '#c08bff' }); }
  if (!ok) return;
  player.mana -= sp.cost; MR.spellCd = .35; if (ctl === 'kb') mouse.click = false; else player.click = false;
}
function spellTeleport(wx, wy) {
  let tg = null, bd = 70; for (const e of enemies) if (targetable(e)) { const d = Math.hypot(e.x - wx, e.y - wy); if (d < bd) { bd = d; tg = e; } }
  let nx = null, ny = null; const ox = player.x, oy = player.y;
  if (tg) {
    const base = tg.ang + Math.PI, dd = tg.r + player.r + 5;
    for (const da of [0, .5, -.5, 1, -1, 1.6, -1.6, Math.PI]) { const a = base + da, cx = tg.x + Math.cos(a) * dd, cy = tg.y + Math.sin(a) * dd; if (freeSpot(cx, cy, player.r)) { nx = cx; ny = cy; break; } }
  } else {
    const a = Math.atan2(wy - player.y, wx - player.x); let d = Math.min(130, Math.hypot(wx - player.x, wy - player.y));
    while (d > 12 && !freeSpot(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d, player.r)) d -= 6;
    if (d > 12) { nx = player.x + Math.cos(a) * d; ny = player.y + Math.sin(a) * d; }
  }
  if (nx == null) { sfx('empty'); return false; }
  modPuff(ox, oy, '#c08bff', 12); player.x = nx; player.y = ny; resolve(player); modPuff(player.x, player.y, '#e6d0ff', 14);
  sfx('tp');
  if (tg) { player.ang = Math.atan2(tg.y - player.y, tg.x - player.x); if (!tg.t.boss) { tg.down = 2.6; tg.state = 'hunt'; tg.hurt = .12; pops.push({ x: tg.x, y: tg.y - 12, t: .9, txt: '¡POR LA ESPALDA!', c: '#c08bff' }); } }
  return true;
}
function spellNova() {
  const R = 85; sfx('nova'); shake = Math.max(shake, 6); MR.fx.push({ k: 'ring', x: player.x, y: player.y, t: .45, T: .45, R, c: '#c08bff' });
  for (const e of enemies) {
    if (!targetable(e)) continue; const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy); if (d > R + e.r) continue;
    const a = Math.atan2(dy, dx); if (e.t.boss) damageEnemy(e, 2, a, 'blast'); else { e.down = Math.max(e.down, 2.4); e.state = 'hunt'; e.hurt = .12; moveEnt(e, Math.cos(a) * 12, Math.sin(a) * 12); pops.push({ x: e.x, y: e.y - 10, t: .8, txt: '¡NOQUEADO!', c: '#19e3ff' }); }
  }
  for (const b of bullets) if (b.owner === 'e' && Math.hypot(b.x - player.x, b.y - player.y) < R) b.life = 0;
}
function fireCannon() {
  if (MR.cannonCd > 0) return; MR.cannonCd = 7; sfx('cannon'); initAudio();
  const mx = player.x + Math.cos(player.ang) * 16, my = player.y + Math.sin(player.ang) * 16; fireBullet(mx, my, player.ang, MOD_CANNON, 'p'); shake = Math.max(shake, 7); noiseAt(player.x, player.y, 420);
  moveEnt(player, -Math.cos(player.ang) * 5, -Math.sin(player.ang) * 5); modPuff(mx, my, '#999', 8);
}
function fishCall() {
  if (!MR.fish.length) return; const ap = aimPt(), wx = ap.x, wy = ap.y; let tg = null, bd = 1e9;
  for (const e of enemies) if (targetable(e)) { const d = Math.hypot(e.x - wx, e.y - wy); if (d < bd && los(player.x, player.y, e.x, e.y)) { bd = d; tg = e; } }
  if (!tg) { pops.push({ x: player.x, y: player.y - 16, t: .8, txt: 'SIN BLANCO', c: '#4de3ff' }); return; }
  MR.fish.forEach(f => { f.force = tg; f.cd = 0; f.say = { t: f.arch.hit[Math.random() * f.arch.hit.length | 0], l: 1.4 }; }); sfx('glub');
}
function fishParty() {
  if (!MR.fish.length || MR.partyCd > 0) return; MR.partyCd = 25; sfx('win'); MR.partyT = 2.2;
  MR.fish.forEach(f => modPuff(f.x, f.y, ['#ff4fa3', '#ffe14d', '#3df5c8', '#9d4dff'][Math.random() * 4 | 0], 14));
  for (const e of enemies) if (targetable(e) && !e.t.boss && Math.hypot(e.x - player.x, e.y - player.y) < 230 && los(e.x, e.y, player.x, player.y)) { e.down = Math.max(e.down, 2); e.state = 'hunt'; pops.push({ x: e.x, y: e.y - 10, t: .9, txt: '¡DISTRAÍDO!', c: '#ff4fa3' }); }
  MR.fish.forEach(f => { f.say = { t: ['¡FIESTA, GLUB!', '¡A bailar!', '¡Confeti!'][Math.random() * 3 | 0], l: 2 }; });
}

/* ---------- actualización ---------- */
function nearestEnemyLOS(f, range) { let t = null, bd = range; for (const e of enemies) if (targetable(e)) { const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < bd && los(f.x, f.y, e.x, e.y)) { bd = d; t = e; } } return t; }
function fishMove(f, tx, ty, spd, dt) { spd *= f.st === 2 ? 1.35 : f.st === 1 ? .85 : 1; const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy); if (d < 1.5) return; const st = Math.min(d, spd * dt); f.vx = dx / d * st / dt; f.vy = dy / d * st / dt; moveEnt(f, dx / d * st, dy / d * st); }
function fishHit(f, tg, kind) {
  const a = Math.atan2(tg.y - f.y, tg.x - f.x);
  if (kind === 'dash') { if (tg.down > 0 && !tg.t.boss) killEnemy(tg, a, 'exec'); else if (tg.t.boss) damageEnemy(tg, 2, a, 'melee'); else { tg.down = (f.arch.wob || f.st === 1) ? 3 : 2.2; tg.state = 'hunt'; tg.hurt = .15; moveEnt(tg, Math.cos(a) * 8, Math.sin(a) * 8); pops.push({ x: tg.x, y: tg.y - 10, t: .8, txt: '¡NOQUEADO!', c: '#19e3ff' }); splat(tg.x, tg.y, a, 3); sfx('hit'); } shake = Math.max(shake, 3); }
  else if (kind === 'zap') { MR.fx.push({ k: 'bolt', x: f.x, y: f.y, x2: tg.x, y2: tg.y, t: .18, T: .18 }); damageEnemy(tg, 1, a, 'zap'); sfx('zap'); }
}
function modUpdate(dt) {
  if (!player) return;
  MR.spellCd = Math.max(0, MR.spellCd - dt); MR.cannonCd = Math.max(0, MR.cannonCd - dt); MR.partyCd = Math.max(0, MR.partyCd - dt); MR.shield = Math.max(0, MR.shield - dt); MR.partyT = Math.max(0, (MR.partyT || 0) - dt);
  if (modOn('magia')) for (const p of players) p.mana = Math.min(100, (p.mana || 0) + 12 * dt);
  for (const fx of MR.fx) fx.t -= dt; MR.fx = MR.fx.filter(fx => fx.t > 0);
  // esqueletos que se levantan
  for (const e of allEnemies()) if (e.dead && e.reviveT > 0) {
    e.reviveT -= dt;
    if (e.reviveT <= 0 && players.some(p => !p.dead)) { e.dead = false; e.hp = 1; e.state = 'hunt'; e.react = .5; e.down = .4; e.revived = true; e.dvx = e.dvy = 0; kills = Math.max(0, kills - 1); sfx('rise'); modPuff(e.x, e.y, '#f3eedc', 10); pops.push({ x: e.x, y: e.y - 12, t: .9, txt: '¡SE LEVANTA!', c: '#ff8a3c' }); }
  }
  if (!MR.fish.length) return;
  if (MR.greet > 0) { MR.greet -= dt; if (MR.greet <= 0) { const f = MR.fish[0]; f.say = { t: '¡Glub! ¡Vamos, jefa!', l: 2.2 }; } }
  if (cleared && !MR.said) { MR.said = true; const f = MR.fish[1 % MR.fish.length]; f.say = { t: '¡Ganamos! ¡Glub glub!', l: 3 }; }
  MR.fish.forEach((f, i) => {
    f.t += dt; f.cd -= dt * (f.st === 2 ? 1.5 : 1); if (f.say) { f.say.l -= dt; if (f.say.l <= 0) f.say = null; }
    const A = f.arch, d0 = Math.hypot(player.x - f.x, player.y - f.y), wob = A.wob || f.st === 1, fast = A.fast || f.st === 2;
    if (f.st) { f.stT -= dt; if (f.stT <= 0) { f.st = 0; f.stCd = rand(18, 34); f.say = { t: '¡Ya estoy bien!', l: 1.8 }; } }
    else if ((f.stCd -= dt) <= 0) { f.st = Math.random() < .5 ? 1 : 2; f.stT = rand(10, 16); f.say = { t: FISH_ST[f.st].on[Math.random() * 3 | 0], l: 2.4 }; sfx('glub'); }
    if (d0 > 190) { for (let k = 0; k < 12; k++) { const a = rand(0, 6.28), x = player.x + Math.cos(a) * 24, y = player.y + Math.sin(a) * 24; if (freeSpot(x, y, f.r)) { f.x = x; f.y = y; break; } } }
    f.sayT -= dt; if (f.sayT <= 0 && !f.say) { f.sayT = rand(9, 16); f.say = { t: A.say[Math.random() * A.say.length | 0], l: 2.4 }; sfx('glub'); }
    let tg = f.force && targetable(f.force) ? f.force : (f.force = null, nearestEnemyLOS(f, A.beh === 'jet' ? 220 : A.beh === 'dash' ? 170 : A.beh === 'pulse' ? 80 : fast ? 95 : 125));
    const orbit = () => { const a = f.t * .9 + f.slot * 2.094; fishMove(f, player.x + Math.cos(a) * 30 + (f.st === 1 ? Math.sin(f.t * 5) * 14 : 0), player.y + Math.sin(a) * 30 + (f.st === 1 ? Math.cos(f.t * 4) * 14 : 0), 95, dt); };
    if (f.dashT > 0) {
      f.dashT -= dt; if (!tg) { f.dashT = 0; } else { fishMove(f, tg.x + (wob ? Math.sin(f.t * 14) * 14 : 0), tg.y + (wob ? Math.cos(f.t * 11) * 14 : 0), 300, dt); if (Math.hypot(tg.x - f.x, tg.y - f.y) < tg.r + 8) { fishHit(f, tg, 'dash'); f.dashT = 0; f.cd = f.force ? 1 : 3.2; f.force = null; } }
      if (f.dashT <= 0 && f.cd < 1) f.cd = 2.5;
    } else if (A.beh === 'dash') {
      if (tg && f.cd <= 0) { f.dashT = .55; f.say = { t: A.hit[0], l: 1 }; sfx('bubble'); } else orbit();
    } else if (A.beh === 'jet') {
      if (tg) { const dd = Math.hypot(tg.x - f.x, tg.y - f.y); if (dd < 75) fishMove(f, f.x - (tg.x - f.x), f.y - (tg.y - f.y), 80, dt); else orbit(); if (f.cd <= 0 && dd < 230) { const a = Math.atan2(tg.y - f.y, tg.x - f.x); fireBullet(f.x + Math.cos(a) * 8, f.y + Math.sin(a) * 8, a, MOD_JET, 'p'); sfx('bubble'); f.cd = f.force ? .5 : 1.3; f.force = null; } } else orbit();
    } else if (A.beh === 'pulse') {
      if (f.chg > 0) { f.chg -= dt; if (f.chg <= 0) { MR.fx.push({ k: 'ring', x: f.x, y: f.y, t: .35, T: .35, R: 66, c: '#ffe14d' }); sfx('nova'); f.say = { t: A.hit[0], l: 1 };
        for (const e of enemies) { if (!targetable(e)) continue; const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy); if (d > 66 + e.r) continue; const a = Math.atan2(dy, dx); if (e.t.boss) damageEnemy(e, 1, a, 'blast'); else { e.down = Math.max(e.down, 2.2); e.state = 'hunt'; moveEnt(e, Math.cos(a) * 12, Math.sin(a) * 12); pops.push({ x: e.x, y: e.y - 10, t: .8, txt: '¡NOQUEADO!', c: '#19e3ff' }); } }
        for (const b of bullets) if (b.owner === 'e' && Math.hypot(b.x - f.x, b.y - f.y) < 66) b.life = 0; f.cd = f.force ? 1.5 : 6.5; f.force = null; } }
      else if (tg && f.cd <= 0) { f.chg = .7; } else orbit();
    } else if (A.beh === 'zap') {
      if (tg) { const dd = Math.hypot(tg.x - f.x, tg.y - f.y); if (dd > 60) fishMove(f, tg.x, tg.y, fast ? 230 : 170, dt); else orbit(); if (f.cd <= 0 && dd < (fast ? 100 : 130)) { fishHit(f, tg, 'zap'); f.cd = f.force ? .5 : fast ? 1.3 : 2; f.force = null; if (Math.random() < .3) f.say = { t: A.hit[Math.random() * A.hit.length | 0], l: 1 }; } } else orbit();
    }
  });
}

/* ---------- jefes de mod ---------- */
function modBossTick(e, dt) {
  e.stunT = Math.max(0, (e.stunT || 0) - dt); e.warn = Math.max(0, (e.warn || 0) - dt);
  if (e.stunT > 0) return true;
  const ai = e.t.ai; e.bt = (e.bt === undefined ? rand(2, 4) : e.bt) - dt;
  if (!e.ph) e.ph = 1;
  if (ai === 'archi') {
    if (e.ph === 1 && e.hp <= 10) { e.ph = 2; shake = 10; setMsg('¡LLEGAN LOS BRUJOS!', 2.5); spawnGuards(['W', 'W', 'V']); sfx('die'); }
    if (e.bt <= 0 && e.sees && !player.dead) {
      e.bt = e.ph === 2 ? 4 : 5.5; modPuff(e.x, e.y, '#c08bff', 14);
      for (const da of [Math.PI, 2.4, -2.4, 0]) { const a = player.ang + da, d = 56, nx = player.x + Math.cos(a) * d, ny = player.y + Math.sin(a) * d; if (freeSpot(nx, ny, e.r)) { e.x = nx; e.y = ny; break; } }
      modPuff(e.x, e.y, '#e6d0ff', 14); sfx('tp'); pops.push({ x: e.x, y: e.y - 16, t: 1, txt: '¡TELETRANSPORTE!', c: '#c08bff' }); e.react = .35; e.cd = Math.min(e.cd, .25);
    }
  } else if (ai === 'shark') {
    if (e.ph === 1 && e.hp <= 11) { e.ph = 2; shake = 10; setMsg('¡LLEGAN LOS PESCADORES!', 2.5); spawnGuards(['F', 'F', 'L']); sfx('die'); }
    if (e.dashT > 0) {
      e.dashT -= dt; const sp = 340 * dt, ox = e.x, oy = e.y; moveEnt(e, Math.cos(e.dashA) * sp, Math.sin(e.dashA) * sp); e.ang = e.dashA; e.walk += sp * .22;
      if (!player.dead && Math.hypot(player.x - e.x, player.y - e.y) < e.r + player.r + 3) killPlayer(e.dashA);
      if (Math.hypot(e.x - ox, e.y - oy) < sp * .4) { e.dashT = 0; e.stunT = 1.3; shake = 9; sfx('kill'); pops.push({ x: e.x, y: e.y - 16, t: 1, txt: '¡SE ESTRELLÓ!', c: '#ffe14d' }); modPuff(e.x, e.y, '#bbb', 10); }
      if (e.dashT <= 0 && !e.stunT) e.stunT = .5;
      return true;
    }
    if (e.warn > 0) { e.ang = turnToward(e.ang, Math.atan2(player.y - e.y, player.x - e.x), dt * 6); if (e.warn <= dt) { e.dashT = .6; e.dashA = e.ang; sfx('swing'); } return true; }
    if (e.bt <= 0 && e.sees && !player.dead && dist(e, player) < 280) { e.bt = e.ph === 2 ? 3.2 : 4.6; e.warn = .65; }
  } else if (ai === 'demon') {
    if (e.ph === 1 && e.hp <= 13) { e.ph = 2; shake = 10; setMsg('¡EL INFIERNO SE ABRE!', 2.5); spawnGuards(['T', 'T', 'T', 'I']); sfx('die'); }
    if (e.warn > 0) { if (e.warn <= dt) { const n = e.ph === 2 ? 22 : 16, o = rand(0, 6.28); for (let i = 0; i < n; i++) bullets.push({ x: e.x, y: e.y, px: e.x, py: e.y, vx: Math.cos(o + i * 6.283 / n) * 125, vy: Math.sin(o + i * 6.283 / n) * 125, life: 3, owner: 'e', pierce: false, hits: null, col: '#ff4a1a', fire: true, splash: 0 }); sfx('nova'); shake = 8; } return false; }
    if (e.bt <= 0 && e.sees && !player.dead) { e.bt = e.ph === 2 ? 5 : 7; e.warn = .8; }
  }
  return false;
}

/* ---------- dibujo ---------- */
function modDrawBones(g, e) {
  g.save(); g.translate(Math.round(e.x), Math.round(e.y)); g.rotate(e.dang || 0);
  const sh = e.reviveT > 0 && e.reviveT < 1.6 ? Math.sin(performance.now() / 30) * 1.4 : 0; g.translate(sh, 0);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 2, 11, 7, 0, 0, 7); g.fill();
  g.strokeStyle = e.crushed ? '#8d8878' : '#f3eedc'; g.lineWidth = 2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-8, -5); g.lineTo(6, 4); g.moveTo(-8, 5); g.lineTo(6, -4); g.moveTo(-2, -7); g.lineTo(-3, 7); g.moveTo(3, -6); g.lineTo(2, 6); g.stroke();
  g.fillStyle = e.crushed ? '#8d8878' : '#f3eedc'; g.beginPath(); g.arc(9, 0, 4.4, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(9.6, -2.6, 1.8, 1.8); g.fillRect(9.6, .8, 1.8, 1.8);
  if (e.reviveT > 0) { g.restore(); const p = 1 - e.reviveT / 5; g.strokeStyle = 'rgba(255,138,60,.9)'; g.lineWidth = 1.6; g.beginPath(); g.arc(e.x, e.y, 11, -1.57, -1.57 + p * 6.283); g.stroke(); return; }
  g.restore();
}
function modDrawFishes(g) {
  g.font = '6px "Press Start 2P", monospace'; g.textAlign = 'center';
  MR.fish.forEach(f => {
    const A = f.arch, t = performance.now() / 1000, bob = Math.sin(t * 3 + f.slot) * 1.4, party = MR.partyT > 0;
    const px = Math.round(f.x), py = Math.round(f.y + bob), face = (f.dashT > 0 || f.chg > 0 || true) ? ((f.vx || 0) >= 0 ? 1 : -1) : 1;
    const infl = f.chg > 0 ? 1 + (1 - f.chg / .7) * .6 : 1;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(px, py + 9, 7, 3, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(140,220,255,.28)'; g.strokeStyle = 'rgba(210,245,255,.8)'; g.lineWidth = 1; g.beginPath(); g.arc(px, py, 10.5 * infl, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(px - 5, py - 7, 3, 1.4);
    g.save(); g.translate(px, py); if (party) g.rotate(Math.sin(t * 14 + f.slot) * .5); else if (f.st === 1) g.rotate(Math.sin(t * 5 + f.slot) * .35); g.scale(face * .95 * infl, .95 * infl); const c = fishTint(f); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
    if (f.st === 2 && Math.random() < .25) modPuff(f.x + rand(-6, 6), f.y + rand(-6, 6), '#ffffff', 2);
    if (f.st === 1) { g.fillStyle = 'rgba(190,245,230,.85)'; for (let i = 0; i < 3; i++) { const q = (t * .9 + i / 3 + f.slot * .2) % 1; g.beginPath(); g.arc(px + Math.sin(q * 9 + i) * 5 + 3, py - 9 - q * 12, 1.5 - q * .6, 0, 7); g.fill(); } }
    if (f.sleepT > 0) { g.fillStyle = '#cfe8ff'; g.fillText('z', px + 8, py - 10); }
    const S = FISH_ST[f.st] || A; g.fillStyle = '#000'; g.fillText(S.n.toUpperCase(), px + 1, py + 19); g.fillStyle = S.col; g.fillText(S.n.toUpperCase(), px, py + 18);
    if (f.say) { g.font = '8px "Press Start 2P", monospace'; g.fillStyle = '#000'; g.fillText(f.say.t, px + 1, py - 15); g.fillStyle = A.col; g.fillText(f.say.t, px, py - 16); g.font = '6px "Press Start 2P", monospace'; }
  });
  g.font = '8px "Press Start 2P", monospace';
}
function modDrawFx(g) {
  for (const fx of MR.fx) {
    const k = 1 - fx.t / fx.T;
    if (fx.k === 'ring') { g.strokeStyle = fx.c; g.globalAlpha = 1 - k; g.lineWidth = 3; g.beginPath(); g.arc(fx.x, fx.y, fx.R * (.3 + k * .75), 0, 7); g.stroke(); g.globalAlpha = 1; }
    else if (fx.k === 'bolt') { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx.x, fx.y); const n = 5; for (let i = 1; i < n; i++) { const p = i / n; g.lineTo(fx.x + (fx.x2 - fx.x) * p + rand(-5, 5), fx.y + (fx.y2 - fx.y) * p + rand(-5, 5)); } g.lineTo(fx.x2, fx.y2); g.stroke(); g.strokeStyle = '#3df5c8'; g.lineWidth = 1; g.stroke(); }
  }
}
function modDrawFront(g) {
  if (MR.shield > 0 && player && !player.dead) { const p = performance.now() / 200; g.strokeStyle = 'rgba(192,139,255,' + (.6 + Math.sin(p) * .25) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(player.x, player.y, 13, 0, 7); g.stroke(); g.fillStyle = 'rgba(192,139,255,.14)'; g.fill(); }
  modDrawFx(g);
}

/* ---------- HUD ---------- */
function modHud() {
  const parts = [];
  if (modOn('magia')) { const sp = MAG_SPELLS[MR.spellSel], m = Math.max(0, Math.min(100, player.mana || 0)); parts.push(`<div class="mh" style="--c:#c08bff"><b>MANÁ</b><span class="bar"><i style="width:${m}%"></i></span><span>${bindLabel('spellnext')}: <em>${sp.n}</em> (${sp.cost}) · ${bindLabel('spell')} lanzar${MR.shield > 0 ? ' · ESCUDO ' + MR.shield.toFixed(0) + 's' : ''}</span></div>`); }
  if (modOn('peces') && MR.fish.length) parts.push(`<div class="mh" style="--c:#4de3ff"><b>PECES</b><span>${MR.fish.map(f => `<em style="color:${(FISH_ST[f.st] || f.arch).col}">${fishNm(f)}</em>`).join(' · ')}</span><span>${bindLabel('fishcall')} atacar · ${bindLabel('fishparty')} fiesta ${MR.partyCd > 0 ? MR.partyCd.toFixed(0) + 's' : 'LISTA'}</span></div>`);
  if (modOn('piratas')) parts.push(`<div class="mh" style="--c:#ff8a3c"><b>CAÑÓN</b><span>${bindLabel('cannon')}: ${MR.cannonCd > 0 ? MR.cannonCd.toFixed(1) + 's' : '<em>LISTO</em>'}</span></div>`);
  const h = parts.join(''); if (h !== MR.hud) { MR.hud = h; document.getElementById('hud-mod').innerHTML = h; }
}

/* ---------- pantallas: MODS y ayuda en CONTROLES ---------- */
function modPreview(cv, m) {
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#2a2438'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#322a45'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 20, j * 20, 20, 20);
  const dog = (x, y, sc, o) => { g.save(); g.scale(sc, sc); drawDog(g, Object.assign({ x: x / sc, y: y / sc, ang: 0, walk: 0 }, o)); g.restore(); };
  if (m === 'magia') { dog(40, 50, 2.6, skinOpts('hechicera')); dog(122, 50, 2.2, Object.assign({ fur: '#6b5a8c', fur2: '#463a66', beard: '#cfc6e8', ang: Math.PI }, { body: '#5b3f8e', deco: 'wizard' })); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(78, 50, 5, 0, 7); g.fill(); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(78, 50, 2.4, 0, 7); g.fill(); }
  else if (m === 'peces') { [['#ff8a1f', 1, '#fff', 0], ['#2f7bff', 3, '#1a3fa8', 1], ['#3df5c8', 1, '#ff4fa3', 1]].forEach((q, i) => { const c = fishSprite({ sh: q[3], pt: q[1], b: q[0], f: q[0] === '#2f7bff' ? '#ffd23f' : q[0], p: q[2] }); g.fillStyle = 'rgba(140,220,255,.3)'; g.strokeStyle = 'rgba(210,245,255,.8)'; g.beginPath(); g.arc(30 + i * 50, 55, 20, 0, 7); g.fill(); g.stroke(); g.drawImage(c, 30 + i * 50 - c.width * 1.1, 55 - c.height * 1.1, c.width * 2.2, c.height * 2.2); }); }
  else { dog(36, 52, 2.6, skinOpts('capitana')); dog(88, 52, 2.2, { fur: '#ece6d2', fur2: '#bdb69c', body: '#ece6d2', deco: 'skull', bandana: '#c4271f', beard: '#ece6d2', ang: Math.PI }); dog(130, 55, 1.9, { fur: '#c4271f', fur2: '#8a1a14', body: '#c4271f', deco: 'devil', beard: '#ff9a6a', ang: Math.PI, scale: .9 }); }
}
function renderMods() {
  const el = $('mod-list'); el.innerHTML = '';
  const mk = (title, color, sub, lines, btn) => {
    const d = document.createElement('div'); d.className = 'card mod-card'; d.style.borderColor = color; d.style.cursor = 'default';
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 110; d.appendChild(cv);
    const t = document.createElement('div'); t.innerHTML = `<b style="color:${color}">${title}</b><br><span class="tiny">${sub}</span>`; d.appendChild(t);
    if (lines) { const u = document.createElement('ul'); u.className = 'mod-ft'; lines.forEach(l => { const li = document.createElement('li'); li.textContent = l; u.appendChild(li); }); d.appendChild(u); }
    d.appendChild(btn); el.appendChild(d); return cv;
  };
  const bb = document.createElement('button'), none = !modAny();
  bb.textContent = none ? 'JUEGO BASE ACTIVO' : 'VOLVER AL JUEGO BASE'; bb.disabled = none; bb.onclick = () => { save.mods = []; persist(); renderMods(); };
  const cb = mk('JUEGO BASE', '#9dff3a', 'El juego original, tal cual.', ['Francis, los Pitbulls y los Dóberman.', 'Las 15 misiones de siempre (siempre disponibles).', 'Sin ningún mod equipado el juego no cambia.'], bb);
  { const g = cb.getContext('2d'); g.fillStyle = '#2a2438'; g.fillRect(0, 0, 160, 110); g.fillStyle = '#322a45'; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 20, j * 20, 20, 20); g.save(); g.scale(2.8, 2.8); drawDog(g, Object.assign(skinOpts('clasica'), { x: 22, y: 20, ang: 0, walk: 0 })); g.restore(); g.save(); g.scale(2.4, 2.4); drawDog(g, { x: 48, y: 22, ang: Math.PI, walk: 0, fur: '#a2703d', fur2: '#6e4a2a', beard: '#e9dfcf', bandana: '#e8472b', browC: '#2a1a10' }); g.restore(); }
  MOD_ORDER.forEach(m => {
    const M = MODS[m], on = modOn(m), b = document.createElement('button');
    b.textContent = on ? 'QUITAR MOD' : 'EQUIPAR MOD'; if (on) { b.style.background = M.color; b.style.color = '#14081c'; }
    b.onclick = () => { if (on) save.mods = save.mods.filter(q => q !== m); else save.mods.push(m); persist(); renderMods(); };
    const cv = mk(M.name + (on ? ' ✔' : ''), M.color, M.tag + ' · 3 misiones propias', [M.desc].concat(M.feats.map(f => f[1])).slice(0, 3).concat(['Skins y armas propias.']), b); modPreview(cv, m);
  });
  $('mod-status').textContent = modAny() ? 'EQUIPADOS: ' + modsEquipped().map(m => MODS[m].name).join(' + ') + ' — sus misiones están en JUGAR, abajo de las del juego base.' : 'Ningún mod equipado: estás jugando el juego base.';
}
function renderModControls() {
  const el = $('mod-ctl'); if (!el) return; el.innerHTML = '';
  modsEquipped().forEach(m => {
    const M = MODS[m], d = document.createElement('div'); d.className = 'mod-box'; d.style.borderColor = M.color;
    d.innerHTML = `<h3 style="color:${M.color}">MOD: ${M.name}</h3>` + M.feats.map(f => `<div class="mod-row">${f[0] ? `<span class="kk" style="--c:${M.color}">${keyName(save.keys[f[0]].find(Boolean) || null)}</span>` : '<span class="kk dot">•</span>'}<span>${f[1]}</span></div>`).join('');
    el.appendChild(d);
  });
}
