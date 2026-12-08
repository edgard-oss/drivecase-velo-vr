// Décor unique : intérieur d'un bar à la fermeture, vitrine sur une rue de nuit sous la pluie.
// Rendu stylisé, dessiné en code, léger (matériaux Lambert ou sans éclairage, 3 lumières, aucune ombre).
//
// Repère (mètres) : y vers le haut, sol en y = 0. Le joueur est assis en (0, 1,2, 0) et regarde vers -z.
//   vitrine          x = -1,5 (à gauche du joueur), de z = -5 à z = 3
//   comptoir         à droite, x ≈ 3,2
//   mur du fond      z = -5 (horloge), mur derrière le joueur z = 3, mur de droite x = 4,5
//   rue              x < -1,5 : trottoir, chaussée, trottoir d'en face, façades en x = -14
import * as THREE from '../../vendor/three.module.min.js';

export const BAR = {
  oeil: new THREE.Vector3(0, 1.2, 0),
  vitrineX: -1.5, fond: -5, arriere: 3, droite: 4.5, plafond: 3,
  horloge: new THREE.Vector3(.9, 2.25, -4.93),
  alicia: new THREE.Vector3(0, 1.2, -1.2),
};

const lam = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({color: c}, o));
const bas = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({color: c}, o));
const boite = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const plan = (w, h, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); return m; };
const cyl = (rt, rb, h, seg, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; };
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Halo doux (dégradé radial) pour lampadaires, reflets et néons.
const texHalo = toile(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const halo = (couleur, taille, x, y, z, opacite = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: texHalo, color: couleur, transparent: true, opacity: opacite, blending: THREE.AdditiveBlending, depthWrite: false, fog: false})); s.scale.set(taille, taille, 1); s.position.set(x, y, z); return s; };
// Reflet sur sol mouillé : traînée verticale étirée, posée au sol, additive.
const texTrainee = toile(32, 128, (g) => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.25, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 128); const h = g.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 32, 128); });
function reflet(couleur, larg, long, x, z, opacite = .55) {
  // Le reflet s'étire vers le spectateur (vers +x, la vitrine).
  const m = plan(larg, long, bas(couleur, {map: texTrainee, transparent: true, opacity: opacite, blending: THREE.AdditiveBlending, depthWrite: false}), x + long / 2, .012, z, -Math.PI / 2, 0);
  m.rotation.z = Math.PI / 2; return m;
}

/* ---------------- Chaise et table ---------------- */
const matBois = lam(0x6b4a33), matMetal = lam(0x30343a), matAssise = lam(0x8a2f2f);
function chaise() {
  const g = new THREE.Group();
  g.add(boite(.42, .04, .42, matAssise, 0, .46, 0));
  for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) g.add(boite(.03, .46, .03, matMetal, x, .23, z));
  g.add(boite(.42, .4, .03, matAssise, 0, .7, -.2));
  return g;
}
function table(r = .4) {
  const g = new THREE.Group();
  g.add(cyl(r, r, .04, 20, matBois, 0, .74, 0));
  g.add(cyl(.035, .035, .72, 8, matMetal, 0, .37, 0));
  g.add(cyl(.22, .24, .03, 14, matMetal, 0, .015, 0));
  return g;
}

/* ---------------- Alicia : silhouette low-poly, immobile, manteau sur les épaules ---------------- */
function alicia() {
  const g = new THREE.Group();
  const peau = lam(0xc99a7c, {flatShading: true}), pull = lam(0x5a6c8a, {flatShading: true}), manteau = lam(0x2b2b30, {flatShading: true, side: THREE.DoubleSide}), cheveux = lam(0x2a1a12, {flatShading: true}), jean = lam(0x2c3446, {flatShading: true});
  // assise : bassin, cuisses vers le joueur
  g.add(boite(.36, .14, .3, jean, 0, .52, 0));
  const cuisse = (x) => { const m = boite(.14, .13, .42, jean, x, .52, .2); return m; };
  g.add(cuisse(-.09), cuisse(.09));
  g.add(boite(.12, .44, .12, jean, -.09, .25, .38), boite(.12, .44, .12, jean, .09, .25, .38));
  // buste
  const buste = new THREE.Mesh(new THREE.CylinderGeometry(.15, .17, .52, 7), pull); buste.position.set(0, .86, -.02); g.add(buste);
  // manteau posé sur les épaules : coque ouverte vers l'avant
  const coque = new THREE.Mesh(new THREE.CylinderGeometry(.2, .27, .62, 9, 1, true, Math.PI * .28, Math.PI * 1.44), manteau);
  coque.position.set(0, .84, -.03); coque.rotation.y = Math.PI; g.add(coque);
  g.add(boite(.46, .07, .26, manteau, 0, 1.12, -.03)); // épaules du manteau
  // bras posés vers la table
  const bras = (s) => { const b = boite(.09, .09, .34, pull, s * .17, .86, .16); b.rotation.x = .35; return b; };
  g.add(bras(-1), bras(1));
  g.add(boite(.08, .06, .1, peau, -.14, .78, .34), boite(.08, .06, .1, peau, .14, .78, .34));
  // cou, tête (pas de visage détaillé), cheveux
  g.add(cyl(.045, .05, .08, 6, peau, 0, 1.18, -.02));
  const tete = new THREE.Mesh(new THREE.IcosahedronGeometry(.11, 1), peau); tete.position.set(0, 1.31, 0); tete.scale.set(.92, 1.08, 1); g.add(tete);
  const che = new THREE.Mesh(new THREE.SphereGeometry(.122, 9, 7, 0, Math.PI * 2, 0, Math.PI * .62), cheveux); che.position.set(0, 1.33, -.015); che.rotation.x = -.35; g.add(che);
  g.add(boite(.2, .2, .07, cheveux, 0, 1.22, -.09));
  return g;
}

/* ---------------- Façade d'en face : fenêtres éclairées au hasard ---------------- */
function texFacade() {
  return toile(256, 256, (g) => {
    g.fillStyle = '#15171d'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const on = Math.random() < .28;
      g.fillStyle = on ? (Math.random() < .5 ? '#ffcf7a' : '#f4e3b8') : '#20242c';
      g.fillRect(14 + c * 62, 16 + r * 62, 34, 40);
    }
  });
}

/* ---------------- Pluie : traits qui tombent derrière la vitrine ---------------- */
const NB_GOUTTES = 2400;
function creerPluie() {
  const pos = new Float32Array(NB_GOUTTES * 6), vit = new Float32Array(NB_GOUTTES);
  const zone = {x0: -13, x1: -1.65, y0: 0, y1: 7, z0: -9, z1: 9};
  for (let i = 0; i < NB_GOUTTES; i++) {
    const x = zone.x0 + Math.random() * (zone.x1 - zone.x0), y = Math.random() * zone.y1, z = zone.z0 + Math.random() * (zone.z1 - zone.z0);
    pos.set([x, y, z, x + .02, y + .32, z], i * 6); vit[i] = 7 + Math.random() * 3;
  }
  // Mélange : les premières gouttes (toujours affichées) sont réparties partout.
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({color: 0xaebfd6, transparent: true, opacity: .55, depthWrite: false});
  const lignes = new THREE.LineSegments(geo, mat); lignes.frustumCulled = false;
  let actives = 0;
  return {
    objet: lignes,
    intensite(n) { actives = Math.round(Math.min(1, n / 2.5) * NB_GOUTTES); geo.setDrawRange(0, actives * 2); mat.opacity = .4 + .15 * Math.min(1, n / 2.5); },
    maj(dt, vent) {
      for (let i = 0; i < actives; i++) {
        const k = i * 6, dy = vit[i] * dt;
        pos[k + 1] -= dy; pos[k + 4] -= dy; pos[k] += vent * dt; pos[k + 3] += vent * dt;
        if (pos[k + 1] < 0) { const x = zone.x0 + Math.random() * (zone.x1 - zone.x0), y = zone.y1 + Math.random() * .5; pos[k] = x; pos[k + 1] = y; pos[k + 3] = x + .02 + vent * .03; pos[k + 4] = y + .32; }
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/* ---------------- Gouttes sur la vitre (texture qui défile lentement) ---------------- */
function creerGouttesVitre() {
  const t = toile(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * 512, y = Math.random() * 512, r = 1 + Math.random() * 3.2;
      g.fillStyle = `rgba(200,215,235,${.18 + Math.random() * .25})`; g.beginPath(); g.ellipse(x, y, r * .8, r, 0, 0, 7); g.fill();
      if (Math.random() < .12) { g.strokeStyle = 'rgba(200,215,235,.14)'; g.lineWidth = r * .7; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + (Math.random() - .5) * 6, y - 20 - Math.random() * 60); g.stroke(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1);
  return t;
}

/* ---------------- Horloge numérique murale ---------------- */
function creerHorloge() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const ecrire = (h) => {
    g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, 512, 192);
    g.font = '700 150px ui-monospace,"DejaVu Sans Mono",Menlo,Consolas,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#2a0c0c'; g.fillText('88:88', 256, 102);
    g.shadowColor = '#ff3b2f'; g.shadowBlur = 18; g.fillStyle = '#ff4b3a'; g.fillText(h, 256, 102); g.shadowBlur = 0;
    tex.needsUpdate = true;
  };
  const grp = new THREE.Group();
  grp.add(boite(1.0, .4, .06, lam(0x1a1a1e), 0, 0, -.03));
  const ecran = plan(.92, .345, bas(0xffffff, {map: tex}), 0, 0, .002); grp.add(ecran);
  return {grp, ecrire};
}

export function creerBar(scene) {
  const B = BAR, G = new THREE.Group(); G.name = 'bar'; scene.add(G);
  scene.background = new THREE.Color(0x05070c);

  /* Lumières : 3 au total (ciel/sol, néons du plafond, lueur colorée du bar). */
  const hemi = new THREE.HemisphereLight(0xdfe8f5, 0x3a3228, 1); scene.add(hemi);
  const neonsL = new THREE.DirectionalLight(0xf2f6ff, 1); neonsL.position.set(.5, 3, 1.5); scene.add(neonsL);
  const lueurBar = new THREE.PointLight(0xff3d9a, 6, 9, 1.2); lueurBar.position.set(3.9, 2.1, -2); scene.add(lueurBar);

  /* Sol, murs, plafond */
  const texSol = toile(128, 128, (g) => { g.fillStyle = '#3b2c22'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#33261d'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32, 128, 2); for (let i = 0; i < 4; i++) g.fillRect((i % 2) * 64 + 20, i * 32, 2, 32); });
  texSol.wrapS = texSol.wrapT = THREE.RepeatWrapping; texSol.repeat.set(6, 8);
  const larg = B.droite - B.vitrineX, prof = B.arriere - B.fond, cx = (B.droite + B.vitrineX) / 2, cz = (B.arriere + B.fond) / 2;
  G.add(plan(larg, prof, lam(0xffffff, {map: texSol}), cx, 0, cz, -Math.PI / 2));
  G.add(plan(larg, prof, lam(0x3a3c42), cx, B.plafond, cz, Math.PI / 2));
  const mur = lam(0x6e5e56), murClair = lam(0x8a7a6c);
  G.add(plan(larg, B.plafond, mur, cx, B.plafond / 2, B.fond));                       // fond
  G.add(plan(larg, B.plafond, mur, cx, B.plafond / 2, B.arriere, 0, Math.PI));          // derrière le joueur
  G.add(plan(prof, B.plafond, murClair, B.droite, B.plafond / 2, cz, 0, -Math.PI / 2)); // droite
  // lambris bas
  G.add(boite(larg, .9, .02, lam(0x3a2a20), cx, .45, B.fond + .01));
  G.add(boite(.02, .9, prof, lam(0x3a2a20), B.droite - .01, .45, cz));

  /* Vitrine : allège, montants, vitre, gouttes */
  const cadre = lam(0x1d1f24);
  G.add(boite(.12, .6, prof, cadre, B.vitrineX - .06, .3, cz));
  G.add(boite(.12, .3, prof, cadre, B.vitrineX - .06, B.plafond - .15, cz));
  for (let z = B.fond; z <= B.arriere + .01; z += 2) G.add(boite(.1, B.plafond, .08, cadre, B.vitrineX - .05, B.plafond / 2, z));
  G.add(plan(prof, 2.1, bas(0x7a8fb0, {transparent: true, opacity: .07, depthWrite: false}), B.vitrineX - .02, 1.65, cz, 0, Math.PI / 2));
  const texGouttes = creerGouttesVitre();
  const gouttes = plan(prof, 2.1, bas(0xffffff, {map: texGouttes, transparent: true, opacity: .45, depthWrite: false}), B.vitrineX - .015, 1.65, cz, 0, Math.PI / 2);
  G.add(gouttes);
  // nom du bar collé sur la vitre, vu de l'intérieur (donc à l'envers)
  const texNom = toile(512, 128, (g) => { g.translate(512, 0); g.scale(-1, 1); g.font = 'italic 700 78px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(240,210,150,.85)'; g.fillText('Le Comptoir', 256, 66); });
  G.add(plan(1.4, .35, bas(0xffffff, {map: texNom, transparent: true, depthWrite: false}), B.vitrineX - .01, 2.35, -1.2, 0, Math.PI / 2));

  /* Rue de nuit */
  const rue = new THREE.Group(); G.add(rue);
  const sol = (w, d, c, x, y, z) => rue.add(plan(w, d, bas(c), x, y, z, -Math.PI / 2));
  sol(3, 30, 0x24262b, -3, -.02, 0);           // trottoir côté bar
  sol(7, 30, 0x111318, -8, -.06, 0);           // chaussée mouillée, sombre
  sol(3, 30, 0x24262b, -13, -.02, 0);          // trottoir d'en face
  rue.add(boite(.12, .1, 30, bas(0x3a3d44), -4.55, -.02, 0)); // bordures
  rue.add(boite(.12, .1, 30, bas(0x3a3d44), -11.45, -.02, 0));
  for (let z = -14; z < 15; z += 3) rue.add(plan(.12, 1.6, bas(0x6c6e70), -8, -.05, z, -Math.PI / 2)); // marquage axial
  const facade = texFacade(); facade.wrapS = THREE.RepeatWrapping; facade.repeat.set(6, 1);
  rue.add(plan(30, 12, bas(0xffffff, {map: facade}), -14.5, 6, 0, 0, Math.PI / 2));
  rue.add(plan(30, 3.2, bas(0x1a1c22), -14.45, 1.6, 0, 0, Math.PI / 2)); // rez-de-chaussée fermé
  // enseigne de pharmacie éteinte ? Non : enseigne verte allumée d'une boutique en face, pour la couleur
  rue.add(plan(1.6, .45, bas(0x37d27a), -14.4, 3.1, -3.5, 0, Math.PI / 2));
  rue.add(halo(0x37d27a, 2.4, -14.2, 3.1, -3.5, .6));
  rue.add(reflet(0x37d27a, .7, 4, -12.2, -3.5, .35));
  // lampadaires + halos + reflets sur la chaussée mouillée
  for (const z of [-3.5, 6.5]) {
    rue.add(cyl(.05, .07, 4.6, 6, bas(0x2a2c31), -4.2, 2.3, z));
    rue.add(boite(.9, .06, .1, bas(0x2a2c31), -4.6, 4.6, z));
    rue.add(boite(.3, .08, .18, bas(0xfff1cf), -5, 4.55, z));
    rue.add(halo(0xffd9a0, 3.2, -5, 4.45, z, .9));
    rue.add(halo(0xffc07a, 7, -5, 1, z, .12));
    rue.add(reflet(0xffcc88, 1.1, 7, -10.5, z, .5));
  }
  // voiture garée (silhouette basse)
  const voit = new THREE.Group(); voit.position.set(-5.6, 0, 2);
  const carrosserie = bas(0x1e2a3a);
  voit.add(boite(1.75, .6, 4.1, carrosserie, 0, .5, 0), boite(1.5, .5, 2.1, bas(0x16202c), 0, 1.05, -.2));
  voit.add(boite(1.52, .4, .05, bas(0x2b3a52), 0, 1.05, .86), boite(1.52, .4, .05, bas(0x2b3a52), 0, 1.05, -1.26));
  for (const [x, z] of [[-.85, 1.3], [.85, 1.3], [-.85, -1.3], [.85, -1.3]]) { const r = cyl(.33, .33, .22, 10, bas(0x0b0c0e), x, .33, z); r.rotation.z = Math.PI / 2; voit.add(r); }
  voit.add(boite(.3, .08, .04, bas(0x5a0d0d), -.6, .7, 2.06), boite(.3, .08, .04, bas(0x5a0d0d), .6, .7, 2.06));
  rue.add(voit);
  rue.add(reflet(0xffcc88, .5, 1.6, -6.6, 2, .25));

  const pluie = creerPluie(); G.add(pluie.objet);

  /* Intérieur : comptoir, étagères, bouteilles, lueurs colorées */
  const comptoir = new THREE.Group(); G.add(comptoir);
  comptoir.add(boite(.62, 1.05, 4.6, lam(0x4a3426), 3.15, .525, -2.2));
  comptoir.add(boite(.78, .05, 4.7, lam(0x2a1d16), 3.12, 1.075, -2.2));
  comptoir.add(boite(.06, .06, 4.6, lam(0xa58a52), 2.82, .25, -2.2)); // repose-pieds
  for (const z of [-3.7, -2.7, -1.7, -.7]) { comptoir.add(cyl(.17, .17, .05, 12, matAssise, 2.55, .75, z)); comptoir.add(cyl(.025, .025, .75, 6, matMetal, 2.55, .375, z)); }
  const etagere = lam(0x2b2420);
  comptoir.add(boite(.3, .03, 4.4, etagere, 4.33, 1.45, -2.2), boite(.3, .03, 4.4, etagere, 4.33, 1.95, -2.2));
  // bouteilles : une seule géométrie, instanciées
  const geoBout = new THREE.CylinderGeometry(.035, .04, .3, 6); geoBout.translate(0, .15, 0);
  const couleurs = [0x2f6b3c, 0x7a3b1c, 0xb9c4c9, 0x8a6a2a, 0x3b2a5c, 0x9a1e2e];
  const nb = 44, bout = new THREE.InstancedMesh(geoBout, lam(0xffffff), nb), m4 = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < nb; i++) {
    const rang = i < 22 ? 1.465 : 1.965, z = -4.2 + (i % 22) * .19 + (Math.random() - .5) * .04;
    m4.makeTranslation(4.33 + (Math.random() - .5) * .1, rang, z); bout.setMatrixAt(i, m4); bout.setColorAt(i, col.setHex(couleurs[i % couleurs.length]));
  }
  comptoir.add(bout);
  // rubans lumineux derrière le bar (restent allumés à la fermeture)
  const rubanRose = bas(0xff3d9a), rubanBleu = bas(0x3dc8ff);
  comptoir.add(boite(.02, .03, 4.4, rubanRose, 4.47, 1.43, -2.2), boite(.02, .03, 4.4, rubanBleu, 4.47, 2.35, -2.2));
  comptoir.add(halo(0xff3d9a, 1.6, 4.3, 1.5, -3.3, .35), halo(0xff3d9a, 1.6, 4.3, 1.5, -1.1, .35), halo(0x3dc8ff, 1.4, 4.3, 2.35, -2.2, .3));
  // enseigne lumineuse « OUVERT » éteinte… et une enseigne néon allumée au mur du fond
  const texNeon = toile(512, 160, (g) => { g.font = 'italic 700 96px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#3dc8ff'; g.shadowBlur = 24; g.fillStyle = '#bff0ff'; g.fillText('Bar', 256, 84); });
  comptoir.add(plan(1.2, .38, bas(0xffffff, {map: texNeon, transparent: true, depthWrite: false}), 3.0, 2.3, B.fond + .02));

  /* Tables, chaises (certaines retournées sur les tables) */
  const tableJoueur = table(.42); tableJoueur.position.set(0, 0, -.6); G.add(tableJoueur);
  const verres = new THREE.Group(); G.add(verres);
  const verre = (x, z, h, c) => { const v = cyl(.035, .03, h, 8, lam(c, {transparent: true, opacity: .6}), x, .76 + h / 2, z); verres.add(v); };
  verre(-.18, -.75, .12, 0xd9e6f0); verre(.2, -.8, .16, 0xe0b04a); verre(.3, -.5, .1, 0xd9e6f0); // décalé : ne doit pas masquer le bas du téléphone
  const chaiseAlicia = chaise(); chaiseAlicia.position.set(0, 0, -1.2); G.add(chaiseAlicia);
  const chaiseJoueur = chaise(); chaiseJoueur.position.set(0, 0, .15); chaiseJoueur.rotation.y = Math.PI; G.add(chaiseJoueur);
  const fille = alicia(); fille.position.set(0, 0, -1.22); G.add(fille);

  const autres = [[1.6, -3.4], [-.4, -3.6], [1.7, 1.6], [-.5, 2.1]];
  const chaisesRet = [];
  autres.forEach(([x, z], i) => {
    const t = table(.38); t.position.set(x, 0, z); G.add(t);
    // deux chaises par table : retournée sur la table (assise contre le plateau) ou posée au sol
    for (let k = 0; k < 2; k++) {
      const c = chaise(), s = k ? 1 : -1;
      const debout = {p: new THREE.Vector3(x + s * .55, 0, z), r: s * Math.PI / 2};
      const retournee = {p: new THREE.Vector3(x + s * .16, .76 + .48, z), r: s * Math.PI / 2};
      c.position.copy(debout.p); c.rotation.set(0, debout.r, 0); G.add(c);
      chaisesRet.push({c, debout, retournee});
    }
  });
  // ordre d'apparition des chaises retournées : visibles d'abord, puis une de plus en scène 2
  const ordreRet = [0, 1, 2, 3, 6, 4, 5, 7];
  function chaises(n) {
    chaisesRet.forEach((o, i) => {
      const r = ordreRet.indexOf(i) < n, e = r ? o.retournee : o.debout;
      o.c.position.copy(e.p); o.c.rotation.set(r ? Math.PI : 0, e.r, 0);
    });
  }

  /* Néons du plafond */
  const matTube = bas(0xffffff);
  for (const [x, z] of [[0, -.6], [0, -3.2], [2.4, -1.2], [2.4, -3.8], [0, 1.8], [2.4, 1.6]]) {
    G.add(boite(.1, .05, 1.25, lam(0x2a2c30), x, B.plafond - .03, z));
    G.add(boite(.05, .04, 1.2, matTube, x, B.plafond - .07, z));
  }

  /* Horloge */
  const horloge = creerHorloge(); horloge.grp.position.copy(B.horloge); G.add(horloge.grp);

  /* État et transitions */
  const etat = {neons: 0, neonsCible: 0, neonsVit: 1, pluie: 1, vent: -.4, t: 0};
  const fond = new THREE.Color(), blanc = new THREE.Color(0xffffff), eteint = new THREE.Color(0x3a3f48);
  function lumieres(n) {
    // n = 0 : ambiance de soirée (sombre, colorée). n = 1 : néons rallumés, lumière crue.
    hemi.intensity = .35 + 1.9 * n; hemi.color.setHex(0xdfe8f5); hemi.groundColor.setHex(n > .5 ? 0x4a4038 : 0x2a1a30);
    neonsL.intensity = .05 + 2.2 * n;
    lueurBar.intensity = 9 - 7 * n;
    matTube.color.copy(fond.copy(eteint).lerp(blanc, n));
  }
  lumieres(0); pluie.intensite(1); chaises(2); horloge.ecrire('04:00');

  return {
    groupe: G,
    // decor : {horloge, pluie, neons, chaises_retournees}. duree : secondes de transition pour les néons.
    appliquer(decor, duree = 0) {
      if (decor.horloge) horloge.ecrire(decor.horloge);
      if (decor.pluie != null) { etat.pluie = decor.pluie; pluie.intensite(decor.pluie); etat.vent = -.4 - .5 * Math.max(0, decor.pluie - 1); }
      if (decor.chaises_retournees != null) chaises(decor.chaises_retournees);
      if (decor.neons != null) { etat.neonsCible = decor.neons; etat.neonsVit = duree > 0 ? 1 / duree : 1e9; }
    },
    maj(dt) {
      etat.t += dt;
      if (etat.neons !== etat.neonsCible) {
        const s = Math.sign(etat.neonsCible - etat.neons); etat.neons += s * dt * etat.neonsVit;
        if ((s > 0 && etat.neons > etat.neonsCible) || (s < 0 && etat.neons < etat.neonsCible)) etat.neons = etat.neonsCible;
        // petit scintillement des tubes à l'allumage
        const flick = etat.neons > 0 && etat.neons < .6 && Math.sin(etat.t * 60) > .3 ? .35 : 0;
        lumieres(Math.max(0, etat.neons - flick));
      }
      pluie.maj(dt, etat.vent);
      texGouttes.offset.y -= dt * .015 * etat.pluie;
    },
    // Repères pour mesurer les regards (directions depuis l'œil du joueur).
    reperes: {
      vitrine: {dir: new THREE.Vector3(-1, .05, -.15).normalize(), angle: 40},
      horloge: {dir: B.horloge.clone().sub(B.oeil).normalize(), angle: 12},
      alicia: {dir: new THREE.Vector3(0, 1.3, -1.22).sub(B.oeil).normalize(), angle: 12},
      bar: {dir: new THREE.Vector3(1, .1, -.6).normalize(), angle: 30},
    },
  };
}
