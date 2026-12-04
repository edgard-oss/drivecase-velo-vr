// Décor réutilisable : carrefour urbain de jour, avec feu, sas vélo, bande cyclable et trottoirs.
// Réutilisé par la scène 4 « À vous de vous placer ».
//
// Repère (mètres) : y vers le haut. La rue principale suit l'axe z ; la circulation va vers -z.
// x = 0 : axe de la voie de droite (celle du poids lourd).
//   voie de droite      x ∈ [-1,75 ; 1,75]
//   bande cyclable      x ∈ [ 1,75 ; 3,25]
//   voie d'en face      x ∈ [-5,25 ; -1,75]
//   trottoirs           x > 3,25 et x < -5,25
// z = 0 : ligne d'arrêt des véhicules. Sas vélo de z = 0 à z = -4. Passage piéton de -4,5 à -7.
// Rue transversale de z = -8 à z = -18.
import * as THREE from '../../vendor/three.module.min.js';

export const CARREFOUR = {
  voie: {xMin: -1.75, xMax: 1.75},
  bande: {xMin: 1.75, xMax: 3.25},
  enFace: {xMin: -5.25, xMax: -1.75},
  trottoirDroit: 3.25, trottoirGauche: -5.25, hautTrottoir: .14,
  ligneArret: 0, sasAvant: -4, pieton: [-4.5, -7], transversale: [-8, -18],
};

const lam = c => new THREE.MeshLambertMaterial({color: c});
const plat = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; };
const boite = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };

// Pictogramme vélo peint au sol (texture dessinée une fois).
function texturePicto() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.strokeStyle = '#f2f2ec'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
  [[66, 170], [190, 170]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 46, 0, 7); g.stroke(); });
  g.beginPath(); g.moveTo(66, 170); g.lineTo(110, 100); g.lineTo(170, 100); g.lineTo(190, 170); g.moveTo(110, 100); g.lineTo(128, 170); g.lineTo(170, 100); g.moveTo(100, 82); g.lineTo(124, 82); g.moveTo(170, 100); g.lineTo(160, 70); g.lineTo(184, 66); g.stroke();
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
// Façade : fenêtres dessinées une fois, répétées.
function textureFacade() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#7d8c99'; g.fillRect(28, 26, 72, 70);
  g.fillStyle = '#a9b8c4'; g.fillRect(28, 26, 72, 12);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function creerCarrefour(scene) {
  const G = new THREE.Group(); G.name = 'decor-carrefour'; scene.add(G);
  const C = CARREFOUR;

  // Ciel et lumière de jour, sans ombres (performance).
  scene.background = new THREE.Color(0xbfd6e6);
  scene.fog = new THREE.Fog(0xbfd6e6, 60, 160);
  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x6b6656, 1.1));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.6); soleil.position.set(-30, 50, 20); scene.add(soleil);

  const bitume = lam(0x55595e), bitume2 = lam(0x5c6066), trott = lam(0xb9b5ab), bord = lam(0xd6d3cb), peinture = lam(0xf2f2ec), sol = lam(0x8c9a6e);
  const Y = .01; // marquages au-dessus du bitume

  // Sol, rues
  G.add(plat(400, 400, sol, 0, -.02, 0));
  G.add(plat(C.bande.xMax - C.enFace.xMin, 120, bitume, (C.bande.xMax + C.enFace.xMin) / 2, 0, -2));          // rue principale
  G.add(plat(140, C.transversale[0] - C.transversale[1], bitume2, 0, .002, (C.transversale[0] + C.transversale[1]) / 2)); // rue transversale

  // Trottoirs (quatre coins) et bordures
  const H = C.hautTrottoir, zN = C.transversale[0], zF = C.transversale[1];
  [[C.trottoirDroit, 1], [C.trottoirGauche, -1]].forEach(([x0, s]) => {
    [[zN, 60], [-62, zF]].forEach(([za, zb]) => {
      const w = 60, d = Math.abs(zb - za);
      G.add(boite(w, H, d, trott, x0 + s * w / 2, H / 2, (za + zb) / 2));
      G.add(boite(.18, H + .01, d, bord, x0 + s * .09, H / 2 + .005, (za + zb) / 2));
    });
  });

  // Marquages : axe, bande cyclable, ligne d'arrêt, sas vélo, passage piéton
  const zAxe = [[zN, 60]];
  zAxe.forEach(([za, zb]) => {
    for (let z = za + 1; z < zb; z += 6) G.add(plat(.12, 3, peinture, C.voie.xMin, Y, z + 1.5));                // axe discontinu
    G.add(plat(.12, Math.min(14, zb - za), peinture, C.voie.xMin, Y, za + 7));                                    // axe continu près du feu
    for (let z = C.ligneArret + .5; z < zb; z += 4) G.add(plat(.15, 1.5, peinture, C.bande.xMin, Y, z + .75));   // ligne de la bande cyclable
  });
  G.add(plat(C.voie.xMax - C.voie.xMin, .3, peinture, 0, Y, C.ligneArret + .15));                                 // ligne d'arrêt véhicules
  G.add(plat(C.bande.xMax - C.voie.xMin, .3, peinture, (C.bande.xMax + C.voie.xMin) / 2, Y, C.sasAvant + .15));   // ligne d'arrêt vélos (avant du sas)
  for (let z = C.sasAvant + .3; z < C.ligneArret; z += 1) G.add(plat(.12, .5, peinture, C.bande.xMin, Y, z + .25)); // côté du sas
  const picto = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshLambertMaterial({map: texturePicto(), transparent: true, depthWrite: false}));
  picto.rotation.x = -Math.PI / 2; picto.position.set(0, Y, (C.ligneArret + C.sasAvant) / 2); G.add(picto);
  const picto2 = picto.clone(); picto2.scale.setScalar(.7); picto2.position.set((C.bande.xMin + C.bande.xMax) / 2, Y, 6); G.add(picto2);
  for (let x = C.enFace.xMin + .5; x < C.bande.xMax - .3; x += 1) G.add(plat(.5, C.pieton[0] - C.pieton[1], peinture, x + .25, Y, (C.pieton[0] + C.pieton[1]) / 2));

  // Feu tricolore, au coin droit, à l'avant du sas (là où s'arrêtent les vélos)
  const feu = new THREE.Group(); feu.position.set(C.trottoirDroit + .45, H, C.sasAvant - .3); G.add(feu);
  const metal = lam(0x2f3438), noir = new THREE.MeshBasicMaterial({color: 0x15181b});
  feu.add(boite(.12, 3.6, .12, metal, 0, 1.8, 0));
  const tete = boite(.36, 1.05, .25, metal, -.2, 3.2, 0); feu.add(tete);
  const lampes = {};
  [['rouge', 0xff2a1a, .32], ['orange', 0xffa21a, 0], ['vert', 0x20e070, -.32]].forEach(([n, c, dy]) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(.12, 20), noir.clone()); m.position.set(0, dy, .13); tete.add(m); lampes[n] = {m, c};
  });
  const rep = boite(.18, .5, .14, metal, -.12, 1.5, 0); feu.add(rep); // répétiteur à hauteur des cyclistes
  [['rouge', .12], ['orange', 0], ['vert', -.12]].forEach(([n, dy]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.05, 14), noir.clone()); m.position.set(0, dy, .075); rep.add(m); lampes[n].r = m; });
  function setFeu(etat) {
    Object.entries(lampes).forEach(([n, l]) => { const on = n === etat; [l.m, l.r].forEach(m => m.material.color.setHex(on ? l.c : 0x15181b)); });
  }
  setFeu('rouge');

  // Immeubles : boîtes simples, fenêtres en texture répétée
  const facade = textureFacade();
  const couleurs = [0xd9cbb4, 0xc7b8a6, 0xe2dccf, 0xb9a48f, 0xd0c4b8];
  let k = 0;
  const immeuble = (x0, x1, z0, z1, h) => {
    const t = facade.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) / 3.2)), Math.round(h / 3));
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), h, Math.abs(z1 - z0)), new THREE.MeshLambertMaterial({color: couleurs[k++ % couleurs.length], map: t}));
    m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); G.add(m);
  };
  [[9, 1], [-11, -1]].forEach(([x0, s]) => {
    [[-7.5, 6, 15], [6, 22, 12], [22, 45, 18]].forEach(([za, zb, h]) => immeuble(x0, x0 + s * 12, za, zb, h + (s > 0 ? 0 : 3)));
    [[-19, -34, 18], [-34, -55, 13]].forEach(([za, zb, h]) => immeuble(x0, x0 + s * 12, za, zb, h));
  });

  // Quelques arbres sur le trottoir de droite (pas devant le camion)
  const tronc = lam(0x5a4632), feuillage = lam(0x55803d), gTronc = new THREE.CylinderGeometry(.12, .15, 2.6, 6), gFeuil = new THREE.IcosahedronGeometry(1.6, 0);
  [[6.5, 14], [6.5, 26], [-7.5, 10], [-7.5, 24], [6.5, -28], [-7.5, -30]].forEach(([x, z]) => {
    const t = new THREE.Mesh(gTronc, tronc); t.position.set(x, H + 1.3, z); G.add(t);
    const f = new THREE.Mesh(gFeuil, feuillage); f.position.set(x, H + 3.4, z); G.add(f);
  });

  return {groupe: G, setFeu, occultants: [feu.children[0], tete]};
}
