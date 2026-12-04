// Poids lourd porteur (cabine avancée + caisse), avec poste de conduite et rétroviseurs rendus en texture.
// Réutilisé par la scène 4 (vu de l'extérieur).
//
// Repère local du camion : avant de la cabine en z = 0, le camion s'étend vers +z (il regarde vers -z).
// Axe du camion en x = 0. Largeur 2,5 m (hypothèse du brief). Poste de conduite à gauche.
import * as THREE from '../../vendor/three.module.min.js';

export const PL = {
  largeur: 2.5, longueurCabine: 2.3, debutCaisse: 2.5, finCaisse: 10,
  oeil: new THREE.Vector3(-.6, 2.4, .9),   // yeux du chauffeur (hypothèse du brief : 2,4 m)
  appuiVitre: 2.0,                         // bas des vitres latérales : cache un cycliste collé à la cabine
  basPareBrise: 1.85, hautVitre: 2.95, toit: 3.1,
};

const lam = c => new THREE.MeshLambertMaterial({color: c});
const bas = c => new THREE.MeshBasicMaterial({color: c});
// boîte définie par ses bornes
function bloc(mat, x0, x1, y0, y1, z0, z1) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m;
}

// Rétroviseurs : nom, position du miroir, taille (l × h), point visé par la caméra, champ vertical (°).
// Réglages « crédibles », pas réglementaires (hypothèse du brief).
export const RETROS = [
  {id: 'retroD', nom: 'Rétroviseur droit', pos: [1.78, 2.47, .25], taille: [.30, .48], vise: [2.2, .9, 16], champ: 20},
  {id: 'grandAngle', nom: 'Grand-angle droit', pos: [1.78, 2.11, .25], taille: [.30, .26], vise: [2.6, .2, 9], champ: 42},
  {id: 'proximite', nom: 'Rétroviseur de proximité', pos: [1.5, 2.86, .38], taille: [.34, .25], vise: [4.2, 0, 2.2], champ: 46},
  {id: 'retroG', nom: 'Rétroviseur gauche', pos: [-1.78, 2.47, .25], taille: [.30, .48], vise: [-2.3, .9, 16], champ: 20},
];

export function creerPoidsLourd(scene, {tailleTexture = 384} = {}) {
  const G = new THREE.Group(); G.name = 'poids-lourd'; scene.add(G);
  const L = PL.largeur / 2, P = PL;
  const blanc = lam(0xeef0f0), gris = lam(0x9aa1a6), noir = lam(0x24282c), caisse = lam(0xdfe3e6), interieur = bas(0x3a4046), interieur2 = bas(0x2b3035), tableau = bas(0x1f2327);
  const occultants = []; // tout ce qui cache la vue (pour les tests de visibilité)
  const ext = (m) => { G.add(m); occultants.push(m); return m; };

  /* ---------- Extérieur ---------- */
  ext(bloc(noir, -L, L, .35, .75, -.12, .2));                                   // pare-chocs
  ext(bloc(blanc, -L, L, .75, P.basPareBrise, 0, .3));                         // face avant (calandre)
  ext(bloc(gris, -L + .25, L - .25, 1.0, 1.6, -.01, .02));                      // grille
  ext(bloc(blanc, -L, L, P.hautVitre, P.toit, 0, P.longueurCabine));            // toit
  ext(bloc(blanc, -L, L, .75, P.toit, P.longueurCabine - .1, P.longueurCabine)); // paroi arrière
  [-1, 1].forEach(s => {
    const x0 = s < 0 ? -L : L - .08, x1 = x0 + .08;
    ext(bloc(blanc, x0, x1, .75, P.appuiVitre, 0, P.longueurCabine));          // portière (bas)
    ext(bloc(blanc, x0, x1, P.appuiVitre, P.hautVitre, 1.5, P.longueurCabine)); // panneau derrière la vitre
    ext(bloc(noir, x0, x1, P.appuiVitre, P.hautVitre, 0, .06));                // montant avant
  });
  // montants du pare-brise
  [-1, 1].forEach(s => ext(bloc(noir, s * L - (s > 0 ? .1 : 0), s * L + (s < 0 ? .1 : 0), P.basPareBrise, P.hautVitre, -.01, .07)));
  // marchepieds, passages de roue
  [-1, 1].forEach(s => ext(bloc(noir, s * (L - .05) - .15, s * (L - .05) + .15, .35, .75, .6, 1.6)));
  // caisse
  ext(bloc(caisse, -L, L, .95, 3.9, P.debutCaisse, P.finCaisse));
  ext(bloc(noir, -L + .1, L - .1, .5, .95, P.longueurCabine, P.finCaisse));     // châssis
  // roues
  const gRoue = new THREE.CylinderGeometry(.5, .5, .32, 16).rotateZ(Math.PI / 2);
  [[1.1], [6.8], [8.2]].forEach(([z]) => [-1, 1].forEach(s => { const r = new THREE.Mesh(gRoue, noir); r.position.set(s * (L - .18), .5, z); G.add(r); occultants.push(r); }));
  // clignotant avant droit (extérieur)
  const clignoExt = bloc(bas(0x5a3a10), L - .25, L - .02, .8, .95, -.13, -.11); G.add(clignoExt);
  const clignoCote = bloc(bas(0x5a3a10), L, L + .02, 1.6, 1.75, .3, .5); G.add(clignoCote);

  /* ---------- Intérieur (vu par le chauffeur) ---------- */
  const cab = new THREE.Group(); G.add(cab);
  cab.add(bloc(tableau, -L + .1, L - .1, 1.4, P.basPareBrise, .06, .6));      // tableau de bord
  cab.add(bloc(interieur2, -L + .1, L - .1, P.basPareBrise - .01, P.basPareBrise + .005, .06, .55)); // dessus
  cab.add(bloc(interieur, -L + .1, L - .1, 2.96, 3.0, .1, P.longueurCabine - .1));  // ciel de toit
  cab.add(bloc(interieur, -L + .1, L - .1, 1.2, 2.95, P.longueurCabine - .2, P.longueurCabine - .1)); // cloison arrière
  [-1, 1].forEach(s => cab.add(bloc(interieur, s < 0 ? -L + .08 : L - .12, s < 0 ? -L + .12 : L - .08, 1.2, P.appuiVitre, .3, P.longueurCabine - .1))); // garnitures de portes
  cab.add(bloc(interieur2, -L + .1, L - .1, 1.2, 1.25, .5, P.longueurCabine - .1)); // plancher
  // siège passager
  cab.add(bloc(interieur2, .3, .9, 1.25, 1.75, .9, 1.4)); cab.add(bloc(interieur2, .3, .9, 1.75, 2.5, 1.35, 1.5));
  // volant (devant le chauffeur, en bas du champ de vision)
  const volant = new THREE.Group(); volant.position.set(P.oeil.x, 1.88, .62); volant.rotation.x = -1.05; cab.add(volant);
  volant.add(new THREE.Mesh(new THREE.TorusGeometry(.24, .025, 8, 36), bas(0x16191c)));
  volant.add(new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .04, 16).rotateX(Math.PI / 2), bas(0x16191c)));
  [0, 2.1, -2.1].forEach(a => { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .02), bas(0x16191c)); b.position.set(Math.cos(a - Math.PI / 2) * .12, Math.sin(a - Math.PI / 2) * .12, 0); b.rotation.z = a - Math.PI / 2; volant.add(b); });
  cab.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .5, 8), bas(0x16191c)).translateX(P.oeil.x).translateY(1.7).translateZ(.42).rotateX(.5));

  // cadran avec voyant de clignotant droit
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const cx = cv.getContext('2d');
  const cadranTex = new THREE.CanvasTexture(cv);
  const cadran = new THREE.Mesh(new THREE.PlaneGeometry(.34, .17), new THREE.MeshBasicMaterial({map: cadranTex}));
  cadran.position.set(P.oeil.x, P.basPareBrise - .03, .58); cadran.rotation.x = -.5; cab.add(cadran);
  function dessinerCadran(allume) {
    cx.fillStyle = '#0b0e11'; cx.fillRect(0, 0, 256, 128);
    cx.strokeStyle = '#3a4650'; cx.lineWidth = 4; cx.beginPath(); cx.arc(70, 70, 46, Math.PI * .8, Math.PI * 2.2); cx.stroke();
    cx.strokeStyle = '#d33'; cx.beginPath(); cx.moveTo(70, 70); cx.lineTo(36, 92); cx.stroke(); // aiguille à 0
    cx.fillStyle = '#9aa7ad'; cx.font = '600 20px system-ui,sans-serif'; cx.textAlign = 'center'; cx.fillText('0 km/h', 70, 118);
    cx.fillStyle = allume ? '#3dff6e' : '#14361e';
    cx.beginPath(); cx.moveTo(240, 64); cx.lineTo(196, 30); cx.lineTo(196, 50); cx.lineTo(150, 50); cx.lineTo(150, 78); cx.lineTo(196, 78); cx.lineTo(196, 98); cx.closePath(); cx.fill();
    cadranTex.needsUpdate = true;
  }
  dessinerCadran(false);
  function clignotant(allume) {
    dessinerCadran(allume);
    [clignoExt, clignoCote].forEach(m => m.material.color.setHex(allume ? 0xffa21a : 0x5a3a10));
  }

  // chauffeur (visible seulement depuis l'extérieur, pendant la bascule)
  const chauffeur = new THREE.Group(); chauffeur.visible = false; G.add(chauffeur);
  chauffeur.add(bloc(lam(0x3b5f8a), P.oeil.x - .22, P.oeil.x + .22, 1.6, 2.25, P.oeil.z - .05, P.oeil.z + .2));
  const tete = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), lam(0xd9a98a)); tete.position.copy(P.oeil).add(new THREE.Vector3(0, -.02, .05)); chauffeur.add(tete);

  /* ---------- Rétroviseurs ---------- */
  const oeil = P.oeil, pieces = []; // pieces : boîtiers et bras, masqués pendant le rendu des rétroviseurs
  const miroirs = RETROS.map(r => {
    const pos = new THREE.Vector3(...r.pos), vise = new THREE.Vector3(...r.vise);
    const [w, h] = r.taille;
    const tw = Math.round(tailleTexture * Math.min(1, w / h)), th = Math.round(tailleTexture * Math.min(1, h / w));
    const rt = new THREE.WebGLRenderTarget(tw, th, {samples: 0});
    const cam = new THREE.PerspectiveCamera(r.champ, w / h, .1, 160);
    cam.position.copy(pos); cam.lookAt(vise); G.add(cam); // le camion n'est que translaté : l'orientation reste valable
    // Orientation physique du miroir : sa normale est la bissectrice entre la direction de l'œil et celle de la caméra.
    const dCam = vise.clone().sub(pos).normalize(), dOeil = oeil.clone().sub(pos).normalize();
    const n = dCam.add(dOeil).normalize();
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); // image inversée gauche-droite
    const verre = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: rt.texture}));
    const g = new THREE.Group(); g.position.copy(pos); g.lookAt(pos.clone().add(n)); G.add(g);
    verre.position.z = .04; g.add(verre);
    const boitier = new THREE.Mesh(new THREE.BoxGeometry(w + .05, h + .05, .07), noir); g.add(boitier);
    // bras de fixation
    const s = Math.sign(pos.x), xCab = s * L;
    const bras = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 6), noir);
    // fixé en avant du miroir et à son dos : le bras ne passe pas devant le verre vu du siège
    const a = new THREE.Vector3(xCab, pos.y + (r.id === 'proximite' ? 0 : .1), pos.z - .2), b = pos.clone().addScaledVector(n, -.04);
    bras.position.copy(a).lerp(b, .5); bras.scale.y = a.distanceTo(b); bras.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    G.add(bras); pieces.push(g, bras);
    return {...r, rt, cam, verre, groupe: g, boitier, pieces, aJour: false};
  });

  return {groupe: G, interieur: cab, occultants, miroirs, chauffeur, clignotant};
}

// Rendu d'un rétroviseur dans sa texture. « cacher » : objets à masquer pendant ce rendu (panneaux, zones).
export function rendreMiroir(renderer, scene, m, cacher) {
  const etats = cacher.map(o => o.visible); cacher.forEach(o => o.visible = false);
  m.pieces.forEach(o => o.visible = false);
  const xr = renderer.xr.enabled, cible = renderer.getRenderTarget();
  renderer.xr.enabled = false;
  renderer.setRenderTarget(m.rt); renderer.clear(); renderer.render(scene, m.cam);
  renderer.setRenderTarget(cible); renderer.xr.enabled = xr;
  m.pieces.forEach(o => o.visible = true); cacher.forEach((o, i) => o.visible = etats[i]);
  m.aJour = true;
}
