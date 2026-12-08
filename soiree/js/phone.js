// Téléphone virtuel : boîtier 3D + écran rendu sur une texture canvas.
// Écran éteint → bandeau de notification → conversation (bulles, indicateur de saisie, choix en boutons).
// Option A (défaut) : flotte devant le joueur, bas, à 45° sous la ligne du regard.
// Option B (?phone=main) : suit la télécommande, comme tenu dans la main.
import * as THREE from '../../vendor/three.module.min.js';
import {fr, couper, rrect, POLICE} from './ui3d.js';

const W = 600, H = 1240;           // pixels de la texture d'écran
const ECRAN_L = .112;              // largeur d'écran en mètres (≈ 1,5 × un grand téléphone)
const COUL = {
  fond: '#0f1115', barre: '#1a1d23', ink: '#f4f6f9', muted: '#9aa3ae', recu: '#2b2f37', recuInk: '#f4f6f9',
  envoye: '#2f7cf6', envoyeInk: '#ffffff', choix: '#1b2230', choixBord: '#4c8dff', survol: '#2f7cf6', ligne: '#2a2f38',
};
const F = {
  heure: '600 30px ' + POLICE, titre: '700 40px ' + POLICE, nom: '600 28px ' + POLICE,
  bulle: '400 46px ' + POLICE, saisie: 'italic 400 30px ' + POLICE, choix: '500 40px ' + POLICE,
  notifTitre: '700 34px ' + POLICE, notifTexte: '400 34px ' + POLICE, grandeHeure: '200 150px ' + POLICE,
};
const LH = 56, PADB = 24, BULLE_MAX = W * .82, MARGE = 18;
const HAUT = 150;                   // barre d'état + en-tête

export function creerTelephone({texte, taille = 1, contact = 'Charles'}) {
  const contactInitial = contact;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;

  /* Boîtier */
  const L = ECRAN_L * taille, Hm = L * H / W;
  const groupe = new THREE.Group(); groupe.name = 'telephone';
  const boitier = new THREE.Mesh(new THREE.BoxGeometry(L + .008 * taille, Hm + .016 * taille, .009 * taille), new THREE.MeshLambertMaterial({color: 0x15171b}));
  boitier.position.z = -.0048 * taille; groupe.add(boitier);

  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(L, Hm), new THREE.MeshBasicMaterial({map: tex, toneMapped: false, fog: false}));
  groupe.add(ecran);
  const tremble = new THREE.Group(); tremble.add(groupe); // la vibration agit sur ce groupe

  /* État */
  const e = {
    mode: 'eteint',          // eteint | notif | conversation
    heure: '04:00', contact, groupe: false,
    fils: [],                // {envoye, de, heure, texte}
    saisie: null,            // nom de la personne qui écrit, ou null
    choix: null,             // [{id, texte}]
    survol: -1, rects: [], resoudre: null,
    vib: 0, t: 0, sale: true, notifTexte: '',
  };

  /* ---------- Dessin ---------- */
  function barreEtat(clair = false) {
    g.fillStyle = clair ? 'rgba(0,0,0,0)' : COUL.barre; g.fillRect(0, 0, W, 54);
    g.fillStyle = COUL.ink; g.font = F.heure; g.textBaseline = 'middle'; g.fillText(e.heure.replace(/^0/, ''), 30, 30);
    // réseau et batterie dessinés (pas d'emoji)
    for (let i = 0; i < 4; i++) { g.fillRect(W - 150 + i * 12, 40 - i * 6, 8, 6 + i * 6); }
    g.strokeStyle = COUL.ink; g.lineWidth = 3; rrect(g, W - 86, 18, 50, 24, 6); g.stroke(); g.fillRect(W - 34, 25, 4, 10); g.fillRect(W - 82, 22, 26, 16);
    g.textBaseline = 'alphabetic';
  }
  function dessinerEteint() { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
  function dessinerNotif() {
    const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, '#1b2440'); r.addColorStop(1, '#0b0e18');
    g.fillStyle = r; g.fillRect(0, 0, W, H); barreEtat(true);
    g.fillStyle = COUL.ink; g.font = F.grandeHeure; g.textAlign = 'center'; g.fillText(e.heure.replace(/^0/, ''), W / 2, 330); g.textAlign = 'left';
    // bandeau de notification
    const y = 430; g.fillStyle = 'rgba(255,255,255,.14)'; rrect(g, 28, y, W - 56, 190, 30); g.fill();
    g.fillStyle = '#34c759'; rrect(g, 52, y + 28, 54, 54, 14); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(79, y + 53, 17, 14, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(68, y + 62); g.lineTo(64, y + 72); g.lineTo(76, y + 65); g.fill();
    g.font = F.notifTitre; g.fillStyle = COUL.ink; g.fillText(fr(e.contact), 124, y + 66);
    g.font = F.nom; g.fillStyle = COUL.muted; g.textAlign = 'right'; g.fillText(fr(texte.ecran_verrouille), W - 52, y + 66); g.textAlign = 'left';
    g.font = F.notifTexte; g.fillStyle = COUL.ink;
    couper(g, e.notifTexte, W - 120).slice(0, 2).forEach((l, i) => g.fillText(l, 52, y + 124 + i * 44));
  }

  // Hauteur d'un élément du fil (bulle + éventuel en-tête de groupe).
  function mesurer(m, i) {
    g.font = F.bulle;
    const lignes = couper(g, m.texte, BULLE_MAX - 2 * PADB);
    const precedent = e.fils[i - 1];
    const entete = !precedent || precedent.envoye !== m.envoye || precedent.de !== m.de || (m.heure && m.heure !== precedent.heure);
    const largeur = Math.min(BULLE_MAX, Math.max(...lignes.map(l => g.measureText(l).width)) + 2 * PADB);
    return {lignes, entete, largeur, h: (entete ? 52 : 0) + lignes.length * LH + 2 * 16 + 10};
  }
  function mesurerChoix() {
    if (!e.choix) return {h: 0, items: []};
    g.font = F.choix; const items = []; let h = 26;
    for (const c of e.choix) { const lignes = couper(g, c.texte, W - 2 * MARGE - 56); const hh = lignes.length * 50 + 34; items.push({lignes, h: hh}); h += hh + 14; }
    return {h: h + 12, items};
  }
  function dessinerConversation() {
    g.fillStyle = COUL.fond; g.fillRect(0, 0, W, H);
    const mc = mesurerChoix(), basFil = H - mc.h - 10;
    // fil : du bas vers le haut, les plus anciens sortent par le haut
    const items = e.fils.map((m, i) => ({m, ...mesurer(m, i)}));
    let y = basFil;
    if (e.saisie) y -= 96;
    for (let i = items.length - 1; i >= 0 && y > HAUT; i--) {
      const it = items[i]; y -= it.h; let yy = y;
      if (it.entete) {
        g.font = F.nom; g.fillStyle = COUL.muted; g.textAlign = it.m.envoye ? 'right' : 'left';
        const etiquette = (it.m.envoye ? texte.moi : it.m.de) + (it.m.heure ? ' · ' + it.m.heure : '');
        g.fillText(fr(etiquette), it.m.envoye ? W - MARGE - 6 : MARGE + 6, yy + 36); g.textAlign = 'left'; yy += 52;
      }
      const x = it.m.envoye ? W - MARGE - it.largeur : MARGE, hb = it.lignes.length * LH + 32;
      g.fillStyle = it.m.envoye ? COUL.envoye : COUL.recu; rrect(g, x, yy, it.largeur, hb, 30); g.fill();
      g.font = F.bulle; g.fillStyle = it.m.envoye ? COUL.envoyeInk : COUL.recuInk;
      it.lignes.forEach((l, k) => g.fillText(l, x + PADB, yy + 16 + LH * (k + .78)));
    }
    // indicateur « … est en train d'écrire »
    if (e.saisie) {
      const ys = basFil - 92;
      g.fillStyle = COUL.recu; rrect(g, MARGE, ys + 6, 120, 58, 29); g.fill();
      for (let k = 0; k < 3; k++) { const a = .35 + .65 * Math.max(0, Math.sin(e.t * 6 - k * .9)); g.fillStyle = `rgba(230,234,240,${a})`; g.beginPath(); g.arc(MARGE + 34 + k * 26, ys + 35, 8, 0, 7); g.fill(); }
      g.font = F.saisie; g.fillStyle = COUL.muted; g.fillText(fr(texte.en_train_d_ecrire.replace('{de}', e.saisie)), MARGE + 140, ys + 46);
    }
    // en-tête (par-dessus le fil qui défile)
    g.fillStyle = COUL.barre; g.fillRect(0, 0, W, HAUT); barreEtat();
    if (e.groupe) { // avatar de groupe : trois pastilles
      [[56, 96, '#5b6b85'], [80, 96, '#8a5b85'], [68, 116, '#5b857a']].forEach(([x, y, c]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.strokeStyle = COUL.barre; g.lineWidth = 3; g.stroke(); });
    } else {
      g.fillStyle = '#5b6b85'; g.beginPath(); g.arc(68, 104, 30, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '700 32px ' + POLICE; g.textAlign = 'center'; g.fillText(e.contact[0] || '?', 68, 116); g.textAlign = 'left';
    }
    g.fillStyle = COUL.ink; g.font = F.titre; g.fillText(fr(e.contact), 114, 118);
    g.fillStyle = COUL.ligne; g.fillRect(0, HAUT - 2, W, 2);
    // choix
    e.rects = [];
    if (e.choix) {
      let yc = H - mc.h;
      g.fillStyle = '#161a21'; g.fillRect(0, yc, W, mc.h); g.fillStyle = COUL.ligne; g.fillRect(0, yc, W, 2);
      yc += 26;
      mc.items.forEach((it, i) => {
        const r = {x: MARGE, y: yc, w: W - 2 * MARGE, h: it.h}; e.rects.push(r);
        const hov = e.survol === i;
        g.fillStyle = hov ? COUL.survol : COUL.choix; rrect(g, r.x, r.y, r.w, r.h, 26); g.fill();
        g.lineWidth = hov ? 5 : 3; g.strokeStyle = hov ? '#ffffff' : COUL.choixBord; g.stroke();
        g.fillStyle = '#fff'; g.font = F.choix;
        it.lignes.forEach((l, k) => g.fillText(l, r.x + 28, r.y + 17 + 50 * (k + .78)));
        yc += it.h + 14;
      });
    }
  }
  function dessiner() {
    if (e.mode === 'eteint') dessinerEteint(); else if (e.mode === 'notif') dessinerNotif(); else dessinerConversation();
    tex.needsUpdate = true; e.sale = false;
  }
  dessiner();

  /* ---------- Cible pour input.js ---------- */
  const cible = {
    mesh: ecran,
    survoler(uv) {
      if (!e.choix) return false;
      const px = uv.x * W, py = (1 - uv.y) * H;
      let i = e.rects.findIndex(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
      // Tolérance : entre deux boutons ou juste à côté (24 px), on prend le bouton le plus proche.
      if (i < 0) {
        let best = 24;
        e.rects.forEach((r, k) => { const dx = Math.max(r.x - px, 0, px - r.x - r.w), dy = Math.max(r.y - py, 0, py - r.y - r.h), dd = Math.hypot(dx, dy); if (dd < best) { best = dd; i = k; } });
      }
      if (i !== e.survol) { e.survol = i; e.sale = true; }
      return i >= 0;
    },
    quitter() { if (e.survol !== -1) { e.survol = -1; e.sale = true; } },
    activer() {
      if (!e.choix || e.survol < 0) return false;
      const c = e.choix[e.survol], r = e.resoudre;
      e.choix = null; e.survol = -1; e.resoudre = null; e.sale = true; r && r(c); return true;
    },
  };

  /* ---------- Placement ---------- */
  const tete = new THREE.Vector3(); let enMain = false;
  // Option A : téléphone fixe devant le joueur.
  // d : distance aux yeux (m) ; angle : degrés sous la ligne du regard ; echelle : agrandissement ;
  // versMain (0 à 1) : l'écran se tourne en partie vers la télécommande (0 = face aux yeux, 1 = face à la main).
  // Plus loin, plus grand et un peu tourné vers la main : même taille apparente, mais le laser arrive plus de face.
  const MAIN_ESTIMEE = new THREE.Vector3(0, -.45, -.3); // position moyenne d'une télécommande 3DoF, par rapport aux yeux
  const viseeLocale = new THREE.Vector3(), viseeMonde = new THREE.Vector3();
  function placerDevant(rig, d = .45, angle = 45, echelle = 1, versMain = 0) {
    if (tremble.parent !== rig) rig.add(tremble);
    tremble.scale.setScalar(echelle);
    const a = angle * Math.PI / 180;
    tremble.position.set(0, -Math.sin(a) * d, -Math.cos(a) * d);
    viseeLocale.copy(MAIN_ESTIMEE).multiplyScalar(versMain);
    rig.updateMatrixWorld(); tremble.up.set(0, 1, 0); tremble.lookAt(rig.localToWorld(viseeMonde.copy(viseeLocale)));
    enMain = false;
  }
  function placerMain(manette) {
    if (tremble.parent !== manette) manette.add(tremble);
    tremble.scale.setScalar(1); tremble.position.set(0, .07, -.06); enMain = true;
  }

  return {
    objet: tremble, cible, etat: e,
    placerDevant, placerMain,
    // en mode « main », oriente l'écran vers les yeux à chaque image (sans roulis)
    orienterVers(camera) {
      if (!enMain) return;
      camera.getWorldPosition(tete);
      tremble.up.set(0, 1, 0); tremble.lookAt(tete);
    },
    heure(h) { if (h && h !== e.heure) { e.heure = h; e.sale = true; } },
    allumer(mode, notifTexte) { e.mode = mode; if (notifTexte != null) e.notifTexte = notifTexte; e.sale = true; },
    vibrer() { e.vib = .75; },
    ecrit(de) { e.saisie = de; e.sale = true; },
    ajouter(m) { e.fils.push(m); e.saisie = null; e.sale = true; },
    proposer(liste) { return new Promise(res => { e.choix = liste; e.survol = -1; e.resoudre = res; e.sale = true; }); },
    // Nouveau fil (ex. conversation de groupe) : l'écran repasse par la notification.
    nouvelleConversation(titre, groupe) { Object.assign(e, {contact: titre, groupe, fils: [], saisie: null, choix: null, survol: -1, mode: 'notif', sale: true}); },
    reinitialiser() { Object.assign(e, {mode: 'eteint', contact: contactInitial, groupe: false, fils: [], saisie: null, choix: null, survol: -1, resoudre: null, sale: true}); },
    maj(dt) {
      e.t += dt;
      if (e.saisie) e.sale = e.sale || Math.floor(e.t * 15) !== Math.floor((e.t - dt) * 15); // anime les points ~15 i/s
      if (e.sale) dessiner();
      if (e.vib > 0) {
        e.vib -= dt; const on = (e.vib % .38) > .1; // deux impulsions
        groupe.position.set(on ? (Math.random() - .5) * .004 : 0, on ? (Math.random() - .5) * .003 : 0, 0);
        groupe.rotation.z = on ? (Math.random() - .5) * .05 : 0;
      } else if (groupe.position.x !== 0) { groupe.position.set(0, 0, 0); groupe.rotation.z = 0; }
    },
  };
}
