// Scène 2 « Dans la cabine » : déroulé, cyclistes, visée (directe et dans les rétroviseurs), révélation, bascule.
import * as THREE from '../../vendor/three.module.min.js';
import {TEXTES} from './textes.js';
import {creerCarrefour} from './decor-carrefour.js';
import {creerPoidsLourd, rendreMiroir, PL} from './poids-lourd.js';
import {creerCycliste, POINTS_VISIBLES} from './cycliste.js';
import {mesures, recapitulatif} from './mesures.js';
import {renderer, scene, rig, camera, ui, uiMonde, show, hideMain, makeCard, dropCard, transition, hooks, beep, xrOn, headW, headDir,
  evenements, demarrer, perf, DEBUG, cameraEcran} from './vr-base.js';

window.__cabOK = true;
const T = TEXTES;

/* ================= Paramètres de test (adresse) ================= */
// ?debug=1      compteur d'images par seconde et tableau des mesures
// ?retros=1..4  nombre de rétroviseurs rendus en direct (ordre : droit, grand-angle, proximité, gauche). Les autres sont figés.
// ?tex=256|384|512  taille des textures de rétroviseur
// ?tourAtour=0  met à jour tous les rétroviseurs à chaque image (par défaut : un seul par image, à tour de rôle)
// ?figer=1      fige les rétroviseurs une fois les cyclistes arrêtés (repli si le rendu est trop lent)
const Q = new URLSearchParams(location.search);
const NB_RETROS = Math.max(0, Math.min(4, parseInt(Q.get('retros') ?? '4', 10) || 0));
const TEX = [256, 384, 512].includes(+Q.get('tex')) ? +Q.get('tex') : 384;
const TOUR_A_TOUR = Q.get('tourAtour') !== '0';
const FIGER = Q.get('figer') === '1';
perf.infos = `· ${NB_RETROS} rétro(s) en direct · ${TEX} px · ${TOUR_A_TOUR ? 'tour à tour' : 'tous'}${FIGER ? ' · figés' : ''}`;

const DUREE_RECHERCHE = 40, DUREE_ARRIVEE = 5;
const POS_CAMION = new THREE.Vector3(0, 0, .6); // avant du camion 60 cm derrière la ligne d'arrêt

/* ================= Décor, camion ================= */
const decor = creerCarrefour(scene);
const pl = creerPoidsLourd(scene, {tailleTexture: TEX});
pl.groupe.position.copy(POS_CAMION);
const OEIL = PL.oeil.clone().add(POS_CAMION);
const occultants = [...pl.occultants, ...decor.occultants];
const ordreRetros = ['retroD', 'grandAngle', 'proximite', 'retroG'];
const miroirs = ordreRetros.map(id => pl.miroirs.find(m => m.id === id));
miroirs.forEach((m, i) => m.direct = i < NB_RETROS);

/* ================= Cyclistes ================= */
// Positions au sol (x, z) dans le repère du carrefour. Variantes tirées par « Nouvelle situation ».
// C3 doit toujours rester dans une zone invisible : vérifié par window.__cab.verif().
const VARIANTES = {
  C1: [[-.9, -2.6], [.3, -3.0], [-.2, -2.2]],                 // dans le sas, devant à gauche : visible par le pare-brise
  C2: [[2.5, 7.5], [2.5, 10.2], [2.55, 5.6]],                 // bande cyclable, le long de la caisse : rétroviseur droit seulement
  C3: [[1.78, .78], [1.8, 1.45], [1.78, 1.1]],                // contre la cabine, devant la roue avant droite ou à la portière : invisible
};
const DEPART = {C1: [-2.6, 6.5], C2: [2.5, 8], C3: [2.3, 8.5]}; // décalage du point de départ (arrivée lente par l'arrière)
const COULEURS = {C1: 0x2f6fd6, C2: 0xd23a2a, C3: 0x2f9a4a};
const cyclistes = ['C1', 'C2', 'C3'].map(id => {
  const c = creerCycliste({veste: COULEURS[id]}); c.id = id; scene.add(c.groupe);
  c.hitbox.userData.cyc = c; c.trouve = false; c.via = null; return c;
});
const hitboxes = cyclistes.map(c => c.hitbox);
let situation = {C1: 0, C2: 0, C3: 0};

/* ================= Repères : cycliste trouvé, halo, zones ================= */
function texAnneau(couleur) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = couleur; g.lineWidth = 12; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); return new THREE.CanvasTexture(c);
}
const marques = new THREE.Group(); scene.add(marques);
const texVert = texAnneau('#5fd59a'), texJaune = texAnneau('#ffd23f');
cyclistes.forEach(c => {
  // anneau vert : visible aussi dans les rétroviseurs (un sprite fait face à chaque caméra)
  c.anneau = new THREE.Sprite(new THREE.SpriteMaterial({map: texVert, depthWrite: false, fog: false})); c.anneau.scale.set(1.7, 1.7, 1); c.anneau.position.y = 1; c.anneau.visible = false; c.groupe.add(c.anneau);
  // halo jaune de la révélation : vu à travers la cabine
  c.halo = new THREE.Sprite(new THREE.SpriteMaterial({map: texJaune, depthTest: false, depthWrite: false, fog: false})); c.halo.renderOrder = 6; c.halo.position.y = 1; c.halo.visible = false; c.groupe.add(c.halo);
});

// Zones invisibles : polygones tracés à la main (hypothèse du brief), en coordonnées (x, z) du carrefour.
const ZONES = [
  [[-1.4, .6], [1.5, .6], [1.6, -.9], [-1.4, -.9]],                          // devant, sous le pare-brise
  [[1.25, -.3], [2.15, -.9], [2.75, .5], [2.75, 2.6], [1.25, 3.0]],          // à droite, contre la cabine
  [[-1.35, 10.6], [1.35, 10.6], [1.6, 14.5], [-1.6, 14.5]],                  // derrière
];
const zones = new THREE.Group(); zones.visible = false; scene.add(zones);
{
  const mat = new THREE.MeshBasicMaterial({color: 0xff2a1a, transparent: true, opacity: .38, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false});
  ZONES.forEach(pts => {
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat); m.rotation.x = -Math.PI / 2; m.position.y = .03; m.renderOrder = 5; zones.add(m);
  });
}
function dansZone(x, z) {
  return ZONES.some(p => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d; } return d; });
}

/* ================= Visibilité ================= */
const ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
// Nombre de points du cycliste visibles depuis « origine » (vue directe), sans obstacle.
function pointsVisibles(c, origine) {
  c.groupe.updateMatrixWorld(true); let n = 0;
  for (const p of POINTS_VISIBLES) {
    tmp.copy(p).applyMatrix4(c.groupe.matrixWorld);
    const d = tmp.distanceTo(origine); tmp2.subVectors(tmp, origine).normalize();
    ray.set(origine, tmp2); ray.far = d - .05;
    if (!ray.intersectObjects(occultants, false).length) n++;
  }
  return n;
}
// Nombre de points visibles dans l'image d'un rétroviseur.
function pointsDansMiroir(c, m) {
  c.groupe.updateMatrixWorld(true); m.cam.updateMatrixWorld(true);
  const o = m.cam.getWorldPosition(new THREE.Vector3()); let n = 0;
  for (const p of POINTS_VISIBLES) {
    tmp.copy(p).applyMatrix4(c.groupe.matrixWorld);
    const ndc = tmp.clone().project(m.cam);
    if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1 || ndc.z > 1) continue;
    ray.set(o, tmp2.subVectors(tmp, o).normalize()); ray.far = tmp.distanceTo(o) - .05;
    if (!ray.intersectObjects(occultants, false).length) n++;
  }
  return n;
}

/* ================= Placement ================= */
function placerCyclistes(t) { // t : temps depuis le début de la recherche (s)
  const k = Math.min(1, t / DUREE_ARRIVEE), s = 1 - (1 - k) * (1 - k); // freinage progressif
  cyclistes.forEach(c => {
    const [xf, zf] = VARIANTES[c.id][situation[c.id]], [dx, dz] = DEPART[c.id];
    const x0 = c.id === 'C1' ? dx : xf, z0 = zf + dz;
    const kx = c.id === 'C1' ? Math.min(1, Math.max(0, (s - .45) / .55)) : 1; // C1 longe le camion puis se rabat dans le sas
    c.groupe.position.set(x0 + (xf - x0) * (c.id === 'C1' ? kx * kx * (3 - 2 * kx) : 1), 0, z0 + (zf - z0) * s);
    c.vitesse = k < 1 ? Math.abs(dz) * 2 * (1 - k) / DUREE_ARRIVEE : 0;
  });
}
function vueCabine() {
  rig.position.copy(OEIL); rig.rotation.set(0, 0, 0);
  pl.interieur.visible = true; pl.chauffeur.visible = false;
  cyclistes.forEach(c => { c.corps.visible = true; c.groupe.visible = true; });
  if (!xrOn()) cameraEcran(0, -.12);
}

/* ================= Rétroviseurs : rendu ================= */
const cacher = [ui, uiMonde, zones];
let tourMiroir = 0, toutRendu = false, figes = false;
function majMiroirs() {
  if (!toutRendu) { miroirs.forEach(m => rendreMiroir(renderer, scene, m, cacher)); toutRendu = true; return; }
  if (figes) return;
  const directs = miroirs.filter(m => m.direct);
  if (!directs.length) return;
  if (TOUR_A_TOUR) { rendreMiroir(renderer, scene, directs[tourMiroir++ % directs.length], cacher); }
  else directs.forEach(m => rendreMiroir(renderer, scene, m, cacher));
}
const rafraichirTout = () => { toutRendu = false; figes = false; };

/* ================= Déroulé ================= */
let phase = 'accueil', tRecherche = 0, nouvelle = false, compteurCard = null, flash = null, flashT = 0;
const regards = {}; // temps passé à regarder chaque rétroviseur (cône de 12°, 0,5 s)
const CONE = THREE.MathUtils.degToRad(12), TEMPS_REGARD = .5;
const consigne = () => xrOn() ? T.accueil.consigneVR : T.accueil.consigneEcran;
const nbTrouves = () => cyclistes.filter(c => c.trouve).length;

function accueil() {
  phase = 'accueil'; zones.visible = false;
  dropCard(compteurCard); compteurCard = null;
  cyclistes.forEach(c => { c.trouve = false; c.via = null; c.anneau.visible = c.halo.visible = false; c.groupe.visible = false; });
  vueCabine(); rafraichirTout();
  show([
    {t: 'eyebrow', text: T.accueil.surtitre}, {t: 'h1', text: T.accueil.titre},
    ...T.accueil.lignes.map(text => ({t: 'p', text})),
    {t: 'strong', text: consigne()},
    {t: 'buttons', items: [{label: T.accueil.bouton, primary: true, action: commencer}]},
  ], {dy: -.1, d: 1.5});
}
function dessinerCompteur() {
  dropCard(compteurCard);
  const blocs = [{t: 'strong', text: T.recherche.compteur(nbTrouves())}];
  if (flash) blocs.push({t: flash.ok ? 'ok' : 'muted', text: flash.text});
  blocs.push({t: 'buttons', items: [{label: T.recherche.fini, primary: true, action: () => finRecherche('bouton')}]});
  compteurCard = makeCard(blocs, {w: 640, wM: .36, pos: {yaw: 20, d: 1, dy: -.45}});
}
function commencer() {
  hideMain();
  phase = 'recherche'; tRecherche = 0; flash = null;
  ordreRetros.forEach(id => regards[id] = 0);
  cyclistes.forEach(c => c.groupe.visible = true);
  placerCyclistes(0); rafraichirTout();
  mesures.debut({situation: {...situation}, nouvelle, retros: NB_RETROS});
  dessinerCompteur();
}
function finRecherche(fin) {
  if (phase !== 'recherche') return;
  phase = 'revelation'; placerCyclistes(DUREE_ARRIVEE);
  mesures.finRecherche(fin, ordreRetros);
  dropCard(compteurCard); compteurCard = null;
  zones.visible = true;
  cyclistes.forEach(c => { c.halo.visible = !c.trouve; });
  const c3 = cyclistes[2];
  show([
    {t: 'eyebrow', text: T.revelation.surtitre},
    {t: 'h2', text: T.revelation.resultat(nbTrouves(), 3)},
    {t: 'p', text: T.revelation.explication(c3.trouve)},
    {t: 'muted', text: T.revelation.legende},
    {t: 'buttons', items: [{label: T.revelation.bouton, primary: true, action: bascule}]},
  ], {dy: .05, d: 1.6});
}
function bascule() {
  hideMain();
  transition(() => {
    phase = 'bascule';
    const c3 = cyclistes[2];
    c3.corps.visible = false; c3.halo.visible = false; c3.anneau.visible = false;
    cyclistes.forEach(c => { c.halo.visible = false; c.anneau.visible = false; });
    pl.interieur.visible = false; pl.chauffeur.visible = true;
    c3.groupe.updateMatrixWorld(true);
    rig.position.copy(new THREE.Vector3(0, 1.6, -.2).applyMatrix4(c3.groupe.matrixWorld)); rig.rotation.set(0, 0, 0);
    if (!xrOn()) cameraEcran(1.25, .45); // aperçu écran : tête tournée vers la cabine
    rafraichirTout();
    show([
      {t: 'eyebrow', text: T.bascule.surtitre}, {t: 'h2', text: T.bascule.question}, {t: 'muted', text: T.bascule.aide},
      {t: 'buttons', items: [{label: T.bascule.non, primary: true, action: () => retenir('non')}, {label: T.bascule.oui, action: () => retenir('oui')}]},
    ], {yaw: 0, d: 1.6, dy: -.15});
  });
}
function retenir(rep) {
  if (rep) mesures.reponse(rep);
  phase = 'retenir';
  const R = T.retenir;
  const items = [{label: R.recommencer, primary: true, action: () => recommencer(false)}, {label: R.nouvelle, action: () => recommencer(true)}, {label: R.suivante, disabled: true}];
  if (DEBUG) items.push({label: T.mesures, action: voirMesures});
  show([
    {t: 'eyebrow', text: R.surtitre}, {t: 'h2', text: R.titre},
    ...R.lignes.map(text => ({t: 'li', text})),
    {t: 'strong', text: R.chiffre}, {t: 'small', text: R.source},
    ...(R.reglementaire ? [{t: 'muted', text: R.reglementaire}] : []),
    {t: 'buttons', items},
  ], {dy: -.15, d: 1.6});
  majDebugHtml();
}
function voirMesures() {
  show([{t: 'eyebrow', text: T.mesures}, ...recapitulatif().map(text => ({t: 'mono', text})),
    {t: 'buttons', items: [{label: T.retour, primary: true, action: () => retenir(null)}]}], {dy: -.1, d: 1.6}, {w: 1100, wM: 1.05});
}
function recommencer(nouv) {
  hideMain(); nouvelle = nouv;
  if (nouv) ['C1', 'C2', 'C3'].forEach(id => { const n = VARIANTES[id].length; situation[id] = (situation[id] + 1 + Math.floor(Math.random() * (n - 1))) % n; });
  transition(accueil);
}

/* ================= Visée ================= */
const verres = () => miroirs.map(m => m.verre);
const ndc = new THREE.Vector2();
const DECALAGES = [[0, 0], [.04, 0], [-.04, 0], [0, .04], [0, -.04], [.08, 0], [-.08, 0], [0, .08], [0, -.08]];
// Renvoie le cycliste visé dans un rétroviseur (uv du point visé sur le verre), avec un peu de tolérance.
function viseDansMiroir(m, uv) {
  m.cam.updateMatrixWorld(true);
  for (const [dx, dy] of DECALAGES) {
    ndc.set(uv.x * 2 - 1 + dx, uv.y * 2 - 1 + dy);
    ray.setFromCamera(ndc, m.cam); ray.far = 120;
    const h = ray.intersectObjects([...hitboxes, ...occultants], false)[0];
    if (h && h.object.userData.cyc) return h.object.userData.cyc;
  }
  return null;
}
// Vue directe : le rayon touche le cycliste (ou passe à moins de 3°) et le cycliste est visible depuis les yeux.
function viseDirect(r) {
  ray.ray.copy(r); ray.far = 100;
  let best = null, bestA = THREE.MathUtils.degToRad(3);
  const h = ray.intersectObjects(hitboxes, false)[0];
  if (h) best = h.object.userData.cyc;
  else cyclistes.forEach(c => { const a = r.direction.angleTo(tmp.set(0, .9, 0).add(c.groupe.position).sub(r.origin)); if (a < bestA) { bestA = a; best = c; } });
  if (best && pointsVisibles(best, headW) >= 1) return best;
  return null;
}
hooks.aim = r => {
  ray.ray.copy(r); ray.far = 60;
  return ray.intersectObjects([...verres(), ...occultants], false)[0] || null;
};
hooks.press = p => {
  if (phase !== 'recherche') return false;
  ray.ray.copy(p.ray); ray.far = 60;
  const h = ray.intersectObjects([...verres(), ...hitboxes], false)[0];
  let c = null, via = 'direct';
  if (h && h.object.parent && miroirs.some(m => m.verre === h.object)) { const m = miroirs.find(m => m.verre === h.object); c = viseDansMiroir(m, h.uv); via = m.id; }
  else c = viseDirect(p.ray);
  if (c && !c.trouve) {
    c.trouve = true; c.via = via; c.anneau.visible = true; mesures.trouve(c.id, via);
    beep(880, .15); flash = {ok: true, text: T.recherche.trouve}; flashT = 1.2; dessinerCompteur();
    return true;
  }
  if (c && c.trouve) return false;
  beep(220, .12); flash = {ok: false, text: T.recherche.rate}; flashT = 1; dessinerCompteur();
  return false;
};

/* ================= Boucle ================= */
let tClignotant = 0, clignoOn = false;
const posMiroir = new THREE.Vector3();
demarrer(dt => {
  tClignotant += dt; if (tClignotant > .4) { tClignotant = 0; clignoOn = !clignoOn; pl.clignotant(clignoOn); }
  if (phase === 'recherche') {
    tRecherche += dt;
    placerCyclistes(tRecherche);
    cyclistes.forEach(c => c.avancer(dt, c.vitesse));
    if (FIGER && tRecherche > DUREE_ARRIVEE + .5 && !figes) { miroirs.forEach(m => rendreMiroir(renderer, scene, m, cacher)); figes = true; }
    // regards vers les rétroviseurs
    miroirs.forEach(m => {
      m.verre.getWorldPosition(posMiroir);
      if (headDir.angleTo(posMiroir.sub(headW)) < CONE) { regards[m.id] += dt; if (regards[m.id] >= TEMPS_REGARD) mesures.regard(m.id); }
      else regards[m.id] = 0;
    });
    mesures.fps(perf.fps);
    if (flash && (flashT -= dt) <= 0) { flash = null; dessinerCompteur(); }
    if (tRecherche >= DUREE_RECHERCHE) finRecherche('temps');
  }
  const pulse = 1.5 + Math.sin(performance.now() / 220) * .2;
  cyclistes.forEach(c => { if (c.halo.visible) c.halo.scale.set(pulse, pulse, 1); });
  majMiroirs();
});

evenements.entree = () => { if (phase === 'accueil') accueil(); };
evenements.sortie = () => { if (phase === 'accueil') accueil(); else if (phase === 'bascule' || phase === 'retenir') cameraEcran(1.25, .45); };

/* ================= Tableau des mesures sur écran (?debug=1) ================= */
function majDebugHtml() {
  const d = document.getElementById('debug'); if (!DEBUG || !d) return;
  d.hidden = false; d.querySelector('pre').textContent = recapitulatif(20).join('\n');
}
majDebugHtml();
accueil();

/* ================= Accès pour les tests automatiques ================= */
window.__cab = {
  THREE, scene, camera, rig, renderer, miroirs, cyclistes, VARIANTES, ZONES,
  etat: () => ({phase, tRecherche, trouves: cyclistes.map(c => c.trouve), situation: {...situation}, fps: perf.fps}),
  commencer, finRecherche, bascule, retenir, recommencer,
  // Vérifie, pour chaque variante, ce que voit le chauffeur : points visibles en direct et dans chaque rétroviseur, zone rouge.
  verif() {
    const sauve = {...situation}, out = [];
    cyclistes.forEach(c => c.groupe.visible = true);
    ['C1', 'C2', 'C3'].forEach((id, i) => VARIANTES[id].forEach((v, k) => {
      situation[id] = k; placerCyclistes(DUREE_ARRIVEE);
      const c = cyclistes[i], r = {id, k, pos: v, direct: pointsVisibles(c, OEIL), zone: dansZone(v[0], v[1])};
      miroirs.forEach(m => r[m.id] = pointsDansMiroir(c, m));
      out.push(r);
    }));
    // les miroirs eux-mêmes doivent être visibles depuis les yeux
    const miroirsVus = miroirs.map(m => { const p = m.verre.getWorldPosition(new THREE.Vector3()); ray.set(OEIL, p.clone().sub(OEIL).normalize()); ray.far = p.distanceTo(OEIL) - .05; return {id: m.id, vu: !ray.intersectObjects(occultants, false).length}; });
    situation = sauve; placerCyclistes(DUREE_ARRIVEE);
    return {cyclistes: out, miroirs: miroirsVus};
  },
  // Simule une visée depuis les yeux vers un point du monde (tests).
  viser(x, y, z) { const p = {ray: new THREE.Ray(headW.clone(), new THREE.Vector3(x, y, z).sub(headW).normalize())}; return hooks.press(p); },
  viserMiroir(id, u, v) { const m = miroirs.find(m => m.id === id); const c = viseDansMiroir(m, {x: u, y: v}); return c && c.id; },
};
