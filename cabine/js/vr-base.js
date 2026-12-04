// Socle commun repris des démonstrations « Mon vélo est-il prêt ? » et « Le voyez-vous ? » :
// rendu WebXR, bouton « Entrer en VR », panneaux 3D, télécommande en pointeur laser, fondu au noir,
// bouton « Quitter », panneau d'erreurs, compteur d'images par seconde.
import * as THREE from '../../vendor/three.module.min.js';
import {TEXTES, fr} from './textes.js';

const PI = Math.PI;
export const DEBUG = new URLSearchParams(location.search).get('debug') === '1';

/* ================= Rendu ================= */
export const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local'); // utilisateur assis : l'origine est la tête
document.body.prepend(renderer.domElement);

export const scene = new THREE.Scene();
// « rig » : porte la tête, les télécommandes et les panneaux. On le déplace pour changer de point de vue.
export const rig = new THREE.Group(); scene.add(rig);
export const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .03, 300); rig.add(camera);
// Tout ce qui est interface : masqué pendant le rendu des rétroviseurs.
export const ui = new THREE.Group(); rig.add(ui);
export const uiMonde = new THREE.Group(); scene.add(uiMonde);

let deskYaw = 0, deskPitch = -.12;
export function cameraEcran(yaw, pitch) { if (yaw != null) deskYaw = yaw; if (pitch != null) deskPitch = pitch; camera.position.set(0, 0, 0); camera.rotation.set(deskPitch, deskYaw, 0, 'YXZ'); }
cameraEcran();
export const xrOn = () => renderer.xr.isPresenting;
export const headW = new THREE.Vector3();
export const headDir = new THREE.Vector3();

/* ================= Panneaux 3D ================= */
const FD = '"Roboto Condensed","Arial Narrow",system-ui,sans-serif', FB = 'system-ui,"Segoe UI",Roboto,sans-serif';
const C = {card: 'rgba(16,22,28,.95)', card2: '#18212a', hov: '#26323d', ink: '#eef1ea', muted: '#9aa7ad', line: '#2a3640', acc: '#ff9a1f', accHov: '#ffb44f', accInk: '#1d1103', red: '#ff4a3d', ok: '#5fd59a', off: '#2a3138', offInk: '#69757c'};
const ST = {
  eyebrow: {font: '700 30px ' + FB, color: C.acc, lh: 40, gap: 8},
  h1: {font: '700 88px ' + FD, color: C.ink, lh: 88, gap: 20},
  h2: {font: '700 62px ' + FD, color: C.ink, lh: 66, gap: 18},
  p: {font: '400 36px ' + FB, color: C.ink, lh: 48, gap: 16},
  strong: {font: '700 36px ' + FB, color: C.ink, lh: 48, gap: 16},
  muted: {font: '400 32px ' + FB, color: C.muted, lh: 44, gap: 14},
  small: {font: '400 26px ' + FB, color: C.muted, lh: 36, gap: 10},
  ok: {font: '700 40px ' + FB, color: C.ok, lh: 50, gap: 12},
  err: {font: '400 28px ' + FB, color: '#ffb0a8', lh: 38, gap: 8},
  mono: {font: '400 24px ui-monospace,monospace', color: C.ink, lh: 32, gap: 2},
};
const PAD = 48;
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function wrap(ctx, text, maxW) { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }

function layout(ctx, blocks, W, draw, card) {
  let y = PAD; const rects = [];
  for (const b of blocks) {
    const st = ST[b.t];
    if (st) {
      ctx.font = st.font;
      for (const l of wrap(ctx, fr(b.text), W - 2 * PAD)) { if (draw) { ctx.fillStyle = b.color || st.color; ctx.fillText(l, PAD, y + st.lh * .8); } y += st.lh; }
      y += st.gap; continue;
    }
    if (b.t === 'li') {
      ctx.font = ST.p.font;
      wrap(ctx, fr(b.text), W - 2 * PAD - 40).forEach((l, i) => { if (draw) { if (!i) { ctx.fillStyle = C.acc; ctx.beginPath(); ctx.arc(PAD + 10, y + 26, 7, 0, 7); ctx.fill(); } ctx.fillStyle = C.ink; ctx.fillText(l, PAD + 40, y + 38); } y += 48; });
      y += 10; continue;
    }
    if (b.t === 'buttons') {
      ctx.font = '700 38px ' + FB; let x = PAD; const h = 96;
      for (const it of b.items) {
        const w = ctx.measureText(fr(it.label)).width + 76;
        if (x > PAD && x + w > W - PAD) { x = PAD; y += h + 16; }
        if (!it.disabled) rects.push({x, y, w, h, action: it.action});
        if (draw) {
          const hov = !it.disabled && card && card.hover === rects.length - 1;
          ctx.fillStyle = it.disabled ? C.off : it.primary ? (hov ? C.accHov : C.acc) : (hov ? C.hov : C.card2); rrect(ctx, x, y, w, h, 22); ctx.fill();
          ctx.lineWidth = hov ? 6 : 2; ctx.strokeStyle = hov ? C.ink : (it.disabled ? C.off : it.primary ? C.acc : C.line); ctx.stroke();
          ctx.fillStyle = it.disabled ? C.offInk : it.primary ? C.accInk : C.ink; ctx.textBaseline = 'middle'; ctx.fillText(fr(it.label), x + 38, y + h / 2 + 2); ctx.textBaseline = 'alphabetic';
        }
        x += w + 16;
      }
      y += h + 22; continue;
    }
  }
  return {h: y + PAD - 14, rects};
}
const measureCtx = document.createElement('canvas').getContext('2d');
export const cards = new Set();
// pos : {yaw (degrés, positif = à gauche), d (distance), dy (hauteur par rapport aux yeux)}
export function makeCard(blocks, opt = {}) {
  const W = opt.w || 1024, wM = opt.wM || .9;
  const H = Math.ceil(layout(measureCtx, blocks, W, false).h);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
  const overlay = opt.overlay !== false;
  const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, depthTest: !overlay, fog: false});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, wM * H / W), mat); mesh.renderOrder = overlay ? 10 : 0;
  const card = {blocks, W, H, mesh, tex, hover: -1, rects: []};
  card.draw = () => {
    ctx.clearRect(0, 0, W, H);
    if (opt.bg !== false) { ctx.fillStyle = opt.fond || C.card; rrect(ctx, 3, 3, W - 6, H - 6, 34); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke(); }
    card.rects = layout(ctx, blocks, W, true, card).rects; tex.needsUpdate = true;
  };
  card.draw(); mesh.userData.card = card;
  if (opt.pos) placeCard(mesh, opt.pos);
  (opt.parent || ui).add(mesh); cards.add(card);
  return card;
}
export function dropCard(card) { if (!card) return; card.mesh.parent && card.mesh.parent.remove(card.mesh); card.mesh.geometry.dispose(); card.mesh.material.dispose(); card.tex.dispose(); cards.delete(card); }
export function placeCard(mesh, {yaw = 0, d = 1.5, dy = -.25}) {
  const a = yaw * PI / 180; mesh.position.set(-Math.sin(a) * d, dy, -Math.cos(a) * d); mesh.rotation.set(Math.atan2(dy, d), a, 0, 'YXZ');
}
let mainCard = null;
export function show(blocks, pos, opt) { dropCard(mainCard); mainCard = makeCard(blocks, Object.assign({pos}, opt || {})); return mainCard; }
export function hideMain() { dropCard(mainCard); mainCard = null; }

/* ================= Son ================= */
let actx = null;
export function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} return actx; }
export function beep(f, dur, vol) { const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol || .12, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02); }
function haptic(p, i, ms) { try { const h = p.src && p.src.gamepad && p.src.gamepad.hapticActuators && p.src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(i, ms); } catch (e) {} }

/* ================= Fondu au noir (0,3 s) ================= */
const FADE = .3;
const fadeMesh = new THREE.Mesh(new THREE.SphereGeometry(.25, 16, 12), new THREE.MeshBasicMaterial({color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false}));
fadeMesh.renderOrder = 1000; camera.add(fadeMesh);
const fade = {v: 0, target: 0, then: null, wait: 0};
export function transition(fn, delay) { fade.wait = delay || 0; fade.target = 1; fade.then = () => { fn(); fade.target = 0; }; }
export const fondu = () => fade.v;

/* ================= Pointeurs ================= */
// La scène fournit : onPointer(p, ray) → cible hors panneau (pour réticule), onPress(p) → action hors panneau.
export const hooks = {press: null, aim: null};
const raycaster = new THREE.Raycaster();
export const pointers = [];
function makePointer(kind) { const p = {kind, hover: null, src: null, obj: null, ray: new THREE.Ray()}; pointers.push(p); return p; }
const laserMat = new THREE.MeshBasicMaterial({color: 0xff9a1f, transparent: true, opacity: .8, depthTest: false, depthWrite: false, fog: false});
const dotMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, fog: false});
for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i); ui.add(c);
  const p = makePointer('xr'); p.obj = c;
  const laser = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, 1, 6, 1, true), laserMat); laser.rotation.x = -PI / 2; laser.position.z = -.5; laser.renderOrder = 20;
  const lg = new THREE.Group(); lg.add(laser); c.add(lg); p.laser = lg;
  const body = new THREE.Mesh(new THREE.BoxGeometry(.035, .022, .11), new THREE.MeshBasicMaterial({color: 0x30383d})); body.position.z = .05; c.add(body);
  p.dot = new THREE.Mesh(new THREE.CircleGeometry(.008, 16), dotMat); p.dot.renderOrder = 21; uiMonde.add(p.dot);
  c.visible = false; p.dot.visible = false;
  c.addEventListener('connected', e => { p.src = e.data; c.visible = !e.data.hand; });
  c.addEventListener('disconnected', () => { p.src = null; c.visible = false; p.dot.visible = false; setHover(p, null); });
  c.addEventListener('selectstart', () => press(p));
}
export const mouse = makePointer('mouse'); const ndc = new THREE.Vector2(9, 9);
const el = renderer.domElement;
el.addEventListener('pointermove', e => ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
el.addEventListener('pointerleave', () => ndc.set(9, 9));
el.addEventListener('pointerdown', e => { audio(); ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); castMouse(); press(mouse); });
addEventListener('keydown', e => {
  if (xrOn()) return;
  if (e.key === 'ArrowLeft') deskYaw += .2; if (e.key === 'ArrowRight') deskYaw -= .2;
  if (e.key === 'ArrowUp') deskPitch = Math.min(1.2, deskPitch + .15); if (e.key === 'ArrowDown') deskPitch = Math.max(-1.2, deskPitch - .15);
  cameraEcran();
});

function setHover(p, h) {
  const prev = p.hover;
  if (prev && h && prev.card === h.card && prev.i === h.i) return;
  p.hover = h;
  const touched = new Set([prev && prev.card, h && h.card].filter(Boolean));
  touched.forEach(card => { const any = pointers.find(q => q.hover && q.hover.card === card); const ni = any ? any.hover.i : -1; if (card.hover !== ni) { card.hover = ni; card.draw(); } });
}
function isShown(m) { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function cardHit(ray) {
  raycaster.ray.copy(ray); raycaster.far = 10;
  const meshes = [...cards].filter(c => isShown(c.mesh)).map(c => c.mesh);
  const h = raycaster.intersectObjects(meshes, false)[0];
  if (!h) return {hit: null, btn: null};
  const card = h.object.userData.card, px = h.uv.x * card.W, py = (1 - h.uv.y) * card.H;
  const i = card.rects.findIndex(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  return {hit: h, btn: i >= 0 ? {card, i} : null};
}
function castMouse() { raycaster.setFromCamera(ndc, camera); mouse.ray.copy(raycaster.ray); const r = ndc.x > 2 ? {hit: null, btn: null} : cardHit(mouse.ray); setHover(mouse, r.btn); return r; }
const rotM = new THREE.Matrix4();
function castController(p) {
  const c = p.obj; c.updateMatrixWorld(); rotM.identity().extractRotation(c.matrixWorld);
  p.ray.origin.setFromMatrixPosition(c.matrixWorld); p.ray.direction.set(0, 0, -1).applyMatrix4(rotM);
  const r = cardHit(p.ray); setHover(p, r.btn);
  let dist = r.hit ? r.hit.distance : null, point = r.hit ? r.hit.point : null;
  if (!r.hit && hooks.aim) { const a = hooks.aim(p.ray); if (a) { dist = a.distance; point = a.point; } }
  if (point) { p.laser.scale.set(1, 1, dist); p.dot.visible = true; p.dot.position.copy(point); p.dot.lookAt(headW); }
  else { p.dot.visible = false; p.laser.scale.set(1, 1, 4); }
}
function press(p) {
  audio();
  if (p.hover) { const r = p.hover.card.rects[p.hover.i]; beep(1400, .05); haptic(p, .4, 30); setHover(p, null); r.action(); return; }
  if (hooks.press) { const ok = hooks.press(p); haptic(p, ok ? 1 : .3, ok ? 80 : 40); }
}

/* ================= Bouton « Quitter » (toujours disponible en VR) ================= */
export let session = null;
const quitCard = makeCard([{t: 'buttons', items: [{label: TEXTES.quitter, action: () => session && session.end()}]}], {w: 300, wM: .16, pos: {yaw: 28, d: .9, dy: -.55}});
quitCard.mesh.visible = false;

/* ================= Panneau d'erreurs ================= */
// Les erreurs sont collectées par index.html (window.__erreurs) dès le chargement ; on les affiche aussi dans le casque.
let errCard = null, errVues = 0;
function majErreurs() {
  const errs = window.__erreurs || [];
  if (errs.length === errVues) return; errVues = errs.length;
  dropCard(errCard);
  errCard = makeCard([{t: 'eyebrow', text: TEXTES.erreurs.titre + ' (' + errs.length + ')', color: C.red}, ...errs.slice(-4).map(e => ({t: 'err', text: e}))], {w: 900, wM: .7, pos: {yaw: -30, d: 1.4, dy: .15}, fond: 'rgba(60,10,10,.95)'});
}

/* ================= Compteur d'images par seconde (?debug=1) ================= */
let fpsCard = null, fpsN = 0, fpsT = 0;
export const perf = {fps: 0, infos: ''};
function majFps(dt) {
  fpsN++; fpsT += dt;
  if (fpsT < 1) return;
  perf.fps = fpsN / fpsT; fpsN = 0; fpsT = 0;
  if (!DEBUG) return;
  dropCard(fpsCard);
  fpsCard = makeCard([{t: 'mono', text: Math.round(perf.fps) + ' i/s ' + (perf.infos || '')}], {w: 560, wM: .3, pos: {yaw: -32, d: 1.1, dy: -.5}, overlay: true});
  const d = document.getElementById('fps'); if (d) d.textContent = Math.round(perf.fps) + ' i/s ' + perf.infos;
}

/* ================= Session VR ================= */
const btn = document.getElementById('enter'), msgEl = document.getElementById('msg');
const msg = t => { msgEl.textContent = t; };
export const evenements = {entree: null, sortie: null};
async function checkXR() {
  if (!('xr' in navigator)) { btn.textContent = 'VR non disponible'; msg(TEXTES.erreurs.pasWebXR); return; }
  if (!window.isSecureContext) { btn.textContent = 'VR non disponible'; msg(TEXTES.erreurs.pasHttps); return; }
  let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) {}
  if (!ok) { btn.textContent = 'VR non disponible'; msg(TEXTES.erreurs.pasCasque); return; }
  btn.disabled = false; btn.textContent = 'Entrer en VR'; msg('');
}
btn.addEventListener('click', async () => {
  audio();
  if (session) { session.end(); return; }
  try {
    const s = await navigator.xr.requestSession('immersive-vr');
    await renderer.xr.setSession(s);
    session = s; btn.textContent = 'Quitter la VR'; quitCard.mesh.visible = true;
    setHover(mouse, null); camera.rotation.set(0, 0, 0);
    evenements.entree && evenements.entree();
    s.addEventListener('end', () => {
      session = null; quitCard.mesh.visible = false; cameraEcran(); btn.textContent = 'Entrer en VR';
      pointers.forEach(p => { if (p.kind === 'xr') { p.dot.visible = false; setHover(p, null); } });
      evenements.sortie && evenements.sortie();
    });
  } catch (e) { msg(TEXTES.erreurs.entreeVR + (e && e.message || e)); (window.__erreurs = window.__erreurs || []).push(TEXTES.erreurs.entreeVR + (e && e.message || e)); }
});
checkXR();
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/* ================= Boucle ================= */
// avant(dt) : logique de la scène, appelée avant le rendu principal.
export function demarrer(avant) {
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(.05, clock.getDelta());
    rig.updateMatrixWorld(true);
    camera.getWorldPosition(headW); camera.getWorldDirection(headDir);
    if (fade.wait > 0) fade.wait -= dt;
    else if (fade.v !== fade.target) {
      fade.v += Math.sign(fade.target - fade.v) * dt / FADE; fade.v = Math.min(1, Math.max(0, fade.v));
      if (fade.v === 1 && fade.then) { const f = fade.then; fade.then = null; f(); }
    }
    fadeMesh.material.opacity = fade.v; fadeMesh.visible = fade.v > .001;
    avant(dt);
    if (xrOn()) pointers.forEach(p => { if (p.kind === 'xr' && p.src && p.obj.visible) castController(p); else if (p.kind === 'xr') p.dot.visible = false; });
    else castMouse();
    el.style.cursor = mouse.hover ? 'pointer' : 'crosshair';
    majErreurs(); majFps(dt);
    renderer.render(scene, camera);
  });
}
