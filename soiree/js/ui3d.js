// Panneaux de texte en 3D (accueil, texte d'introduction, « À suivre », « Quitter ») et fondu au noir.
// Repris et simplifié du socle des démonstrations précédentes (cabine/js/vr-base.js).
import * as THREE from '../../vendor/three.module.min.js';

// Typographie française : apostrophe courbe, espace fine insécable devant ; ! ?, insécable devant :.
export const fr = s => String(s).replace(/'/g, '’').replace(/ ([;!?])/g, ' $1').replace(/ :/g, ' :')
  .replace(/« /g, '« ').replace(/ »/g, ' »');

export const POLICE = 'system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
export const C = {card: 'rgba(14,18,26,.92)', card2: '#1d2633', hov: '#2f6fe0', ink: '#f2f4f7', muted: '#a7b0bd', line: '#334052', acc: '#4c8dff', accInk: '#ffffff'};
const ST = {
  eyebrow: {font: '700 30px ' + POLICE, color: '#8fb5ff', lh: 40, gap: 10},
  h1: {font: '700 76px ' + POLICE, color: C.ink, lh: 84, gap: 22},
  h2: {font: '700 56px ' + POLICE, color: C.ink, lh: 64, gap: 16},
  p: {font: '400 38px ' + POLICE, color: C.ink, lh: 50, gap: 16},
  intro: {font: '500 46px ' + POLICE, color: C.ink, lh: 60, gap: 10},
  muted: {font: '400 32px ' + POLICE, color: C.muted, lh: 44, gap: 14},
  li: {font: '400 36px ' + POLICE, color: C.ink, lh: 48, gap: 12},
  mono: {font: '400 24px ui-monospace,monospace', color: C.ink, lh: 32, gap: 2},
};
const PAD = 48;
export function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function couper(g, texte, maxW) {
  const mots = fr(texte).split(' '), lignes = []; let cur = '';
  for (const m of mots) { const t = cur ? cur + ' ' + m : m; if (cur && g.measureText(t).width > maxW) { lignes.push(cur); cur = m; } else cur = t; }
  if (cur) lignes.push(cur); return lignes;
}

// blocs : [{t: 'h1'|'p'|..., text, alpha?}, {t: 'buttons', items: [{label, action, primary}]}]
function mise(g, blocs, W, dessiner, carte) {
  let y = PAD; const rects = [];
  for (const b of blocs) {
    const st = ST[b.t];
    if (st) {
      g.font = st.font; const centre = b.centre;
      for (const l of couper(g, b.text, W - 2 * PAD - (b.t === 'li' ? 40 : 0))) {
        if (dessiner) {
          g.globalAlpha = b.alpha ?? 1; g.fillStyle = b.color || st.color;
          if (b.t === 'li' && l === couper(g, b.text, W - 2 * PAD - 40)[0]) { g.beginPath(); g.arc(PAD + 10, y + st.lh * .52, 7, 0, 7); g.fill(); }
          g.textAlign = centre ? 'center' : 'left';
          g.fillText(l, centre ? W / 2 : PAD + (b.t === 'li' ? 40 : 0), y + st.lh * .78); g.textAlign = 'left'; g.globalAlpha = 1;
        }
        y += st.lh;
      }
      y += st.gap; continue;
    }
    if (b.t === 'buttons') {
      g.font = '700 40px ' + POLICE; let x = PAD; const h = 100;
      for (const it of b.items) {
        const w = g.measureText(fr(it.label)).width + 84;
        if (x > PAD && x + w > W - PAD) { x = PAD; y += h + 16; }
        rects.push({x, y, w, h, action: it.action});
        if (dessiner) {
          const hov = carte && carte.survol === rects.length - 1;
          g.fillStyle = hov ? '#ffffff' : (it.primary ? C.acc : C.card2); rrect(g, x, y, w, h, 50); g.fill();
          g.lineWidth = hov ? 6 : 2; g.strokeStyle = hov ? C.acc : (it.primary ? C.acc : C.line); g.stroke();
          g.fillStyle = hov ? '#0d1b33' : (it.primary ? C.accInk : C.ink); g.textBaseline = 'middle'; g.fillText(fr(it.label), x + 42, y + h / 2 + 2); g.textBaseline = 'alphabetic';
        }
        x += w + 16;
      }
      y += h + 22;
    }
  }
  return {h: y + PAD - 14, rects};
}
const gMesure = document.createElement('canvas').getContext('2d');

// Panneau cliquable. opt : {w (px), larg (m), fond (bool), parent, pos {yaw (degrés, + = à gauche), d, dy}}
export function creerCarte(blocs, opt = {}) {
  const W = opt.w || 1024, larg = opt.larg || .9;
  const H = Math.ceil(mise(gMesure, blocs, W, false).h);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false});
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(larg, larg * H / W), mat); mesh.renderOrder = opt.ordre || 1010;
  const carte = {blocs, mesh, survol: -1, rects: [], opacite: 1};
  carte.dessiner = () => {
    g.clearRect(0, 0, W, H);
    if (opt.fond !== false) { g.fillStyle = opt.transparence ? `rgba(14,18,26,${opt.transparence})` : C.card; rrect(g, 3, 3, W - 6, H - 6, 36); g.fill(); g.lineWidth = 3; g.strokeStyle = C.line; g.stroke(); }
    carte.rects = mise(g, blocs, W, true, carte).rects; tex.needsUpdate = true;
  };
  carte.dessiner();
  // Interface « cible » attendue par input.js
  carte.cible = {
    mesh,
    survoler: uv => { const px = uv.x * W, py = (1 - uv.y) * H; const i = carte.rects.findIndex(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h); if (i !== carte.survol) { carte.survol = i; carte.dessiner(); } return i >= 0; },
    quitter: () => { if (carte.survol !== -1) { carte.survol = -1; carte.dessiner(); } },
    activer: () => { const r = carte.rects[carte.survol]; if (r) { carte.survol = -1; carte.dessiner(); r.action(); return true; } return false; },
  };
  carte.fixerOpacite = a => { carte.opacite = a; mat.opacity = a; mesh.visible = a > .01; };
  if (opt.pos) placer(mesh, opt.pos);
  if (opt.parent) opt.parent.add(mesh);
  carte.retirer = () => { mesh.parent && mesh.parent.remove(mesh); mesh.geometry.dispose(); mat.dispose(); tex.dispose(); };
  return carte;
}
export function placer(mesh, {yaw = 0, d = 1.5, dy = 0}) {
  const a = yaw * Math.PI / 180; mesh.position.set(-Math.sin(a) * d, dy, -Math.cos(a) * d); mesh.rotation.set(Math.atan2(dy, d), a, 0, 'YXZ');
}

/* ================= Fondu au noir ================= */
export function creerFondu(camera, duree = .5) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false}));
  m.renderOrder = 1000; m.visible = false; camera.add(m);
  const f = {v: 0, cible: 0, resoudre: null};
  // Va jusqu'à « cible » (0 = transparent, 1 = noir) ; renvoie une promesse résolue à l'arrivée.
  f.aller = cible => new Promise(res => { f.cible = cible; f.resoudre = res; if (f.v === cible) { f.resoudre = null; res(); } });
  f.maj = dt => {
    if (f.v !== f.cible) {
      const s = Math.sign(f.cible - f.v); f.v += s * dt / duree;
      if ((s > 0 && f.v >= f.cible) || (s < 0 && f.v <= f.cible)) { f.v = f.cible; const r = f.resoudre; f.resoudre = null; r && r(); }
    }
    m.material.opacity = f.v; m.visible = f.v > .001;
  };
  return f;
}
