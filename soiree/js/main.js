// « Prendre la route en soirée » — maquette VR, scènes 1 à 3.
// Assemble : rendu WebXR, décor du bar, téléphone, entrées, sons, et le moteur qui lit scenario.json.
//
// Paramètres d'adresse :
//   ?phone=main       option B : le téléphone suit la télécommande (sélection au regard + gâchette)
//   ?taille=1.3       agrandit le téléphone (0,7 à 2 ; défaut 1)
//   ?distance=0.65    distance du téléphone aux yeux dans le casque (m ; défaut 0,65)
//   ?apercu=casque    mode ordinateur : place le téléphone comme dans le casque
//   ?angle=20         angle du téléphone sous la ligne du regard dans le casque (degrés ; défaut 20)
//   ?versMain=0.5     orientation de l'écran : 0 = face aux yeux, 1 = face à la télécommande (défaut 0,5)
//   ?debug=1          compteur d'images par seconde dans le casque, regards et scores sur l'écran « À suivre »
//   ?scene=s3_probleme  démarre directement à une scène (test)
//   ?vitesse=4        accélère les délais de mise en scène (test hors casque seulement)
// Touche D (mode ordinateur) : panneau de débogage.
import * as THREE from '../../vendor/three.module.min.js';
import {creerMoteur} from './engine.js';
import {creerBar, BAR} from './bar.js';
import {creerTelephone} from './phone.js';
import {creerEntrees} from './input.js';
import {creerCarte, creerFondu, fr} from './ui3d.js';
import * as son from './audio.js';

const Q = new URLSearchParams(location.search);
const MODE_MAIN = Q.get('phone') === 'main';
const TAILLE = Math.min(2, Math.max(.7, parseFloat(Q.get('taille')) || 1));
// Option A dans le casque : téléphone à 65 cm, 20° sous le regard, agrandi d'autant (même taille apparente qu'à 45 cm),
// écran tourné à mi-chemin entre les yeux et la télécommande. Le bas du téléphone reste au-dessus de la table.
const TEL_DISTANCE = Math.min(1.2, Math.max(.35, parseFloat(Q.get('distance')) || .65));
const APERCU_CASQUE = Q.get('apercu') === 'casque'; // mode ordinateur : téléphone placé comme dans le casque
const TEL_ANGLE = Math.min(60, Math.max(10, parseFloat(Q.get('angle')) || 20));
const TEL_VERS_MAIN = Math.min(1, Math.max(0, Q.has('versMain') ? parseFloat(Q.get('versMain')) : .5));
const DEBUG = Q.get('debug') === '1';
const SCENE_DEPART = Q.get('scene') || null;
const VITESSE = Math.min(10, Math.max(.25, parseFloat(Q.get('vitesse')) || 1)); // test seulement : accélère les délais
const erreur = t => { (window.__erreurs = window.__erreurs || []).push(t); window.__err && window.__err(); };

async function demarrerPage() {
  let scenario;
  try { scenario = await (await fetch('./scenario.json', {cache: 'no-cache'})).json(); }
  catch (e) { erreur('scenario.json illisible : ' + (e.message || e) + (location.protocol === 'file:' ? ' (ouvrir la page par un serveur web, pas en fichier local)' : '')); return; }
  window.__soireeOK = true;
  const T = scenario.interface;
  document.title = scenario.titre;
  document.getElementById('aide').textContent = T.aide_ecran || '';

  /* ================= Rendu ================= */
  const renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local'); // joueur assis, suivi 3DoF : l'origine est la tête
  document.body.prepend(renderer.domElement);
  const xrOn = () => renderer.xr.isPresenting;

  const scene = new THREE.Scene();
  const rig = new THREE.Group(); rig.name = 'rig'; rig.position.copy(BAR.oeil); scene.add(rig);
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .02, 120); rig.add(camera);
  const fondu = creerFondu(camera, .5);

  const bar = creerBar(scene);
  const tel = creerTelephone({texte: T, taille: TAILLE});
  tel.placerDevant(rig, .34);
  const moteur = creerMoteur(scenario);
  const entrees = creerEntrees({renderer, camera, rig, modeMain: () => MODE_MAIN && xrOn() && !!entrees.manettePrincipale(), auClic: son.clic});
  entrees.cibles.add(tel.cible);

  /* ================= Petites animations (horloge de la boucle de rendu) ================= */
  const anims = new Set();
  const animer = (duree, f) => new Promise(res => anims.add({t: 0, duree, f, res}));
  const attendre = s => animer(s, null);
  function majAnims(dt) { dt *= VITESSE; for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.duree); a.f && a.f(k); if (k >= 1) { anims.delete(a); a.res(); } } }

  /* ================= Panneaux ================= */
  let carte = null;
  function montrer(blocs, pos, opt = {}) {
    cacher();
    carte = creerCarte(blocs, Object.assign({parent: rig, pos, w: 1024, larg: .8}, opt));
    entrees.cibles.add(carte.cible); return carte;
  }
  function cacher() { if (!carte) return; entrees.cibles.delete(carte.cible); carte.retirer(); carte = null; }

  const POS_PANNEAU = {yaw: 0, d: 1.1, dy: .1};
  let enCours = false, finie = false;
  function accueil() {
    const consigne = xrOn() ? (MODE_MAIN ? T.accueil_consigne_main : T.accueil_consigne_vr) : T.accueil_consigne_ecran;
    montrer([{t: 'eyebrow', text: T.accueil_surtitre}, {t: 'h1', text: T.accueil_titre}, {t: 'p', text: consigne},
      {t: 'buttons', items: [{label: T.accueil_bouton, primary: true, action: commencer}]}], POS_PANNEAU);
  }

  const quitter = creerCarte([{t: 'buttons', items: [{label: T.quitter, action: () => session && session.end()}]}], {w: 320, larg: .15, parent: rig, pos: {yaw: 38, d: .9, dy: -.42}, fond: false});
  quitter.mesh.visible = false; entrees.cibles.add(quitter.cible);

  /* ================= Mise en scène fournie au moteur ================= */
  let noirFin = 0, horlogeCourante = '04:00';
  const longueur = m => fr(m.texte || '').length;
  const mise = {
    async decor(d, premiere) {
      if (d.horloge) { horlogeCourante = d.horloge; tel.heure(d.horloge); }
      noirFin = d.noir || 0;
      if (premiere && d.transition) {
        // Scène 1 : la musique joue, puis baisse ; les néons se rallument (2 s).
        bar.appliquer({horloge: d.horloge, pluie: d.pluie, chaises_retournees: d.chaises_retournees});
        await attendre(2);
        bar.appliquer({neons: d.neons}, d.transition);
        son.regler({musique: d.musique, pluie: d.pluie}, d.transition);
        await attendre(d.transition + .4);
      } else {
        bar.appliquer(d, 0);
        son.regler({musique: d.musique, pluie: d.pluie}, premiere ? .3 : 1.5);
      }
    },
    async intro(lignes) {
      const blocs = lignes.map(l => ({t: 'intro', text: l, alpha: 0, centre: true}));
      const c = creerCarte(blocs, {parent: rig, pos: {yaw: 0, d: 1.0, dy: -.02}, w: 1100, larg: .74, fond: true, transparence: .6});
      for (const b of blocs) {
        await animer(.6, k => { b.alpha = k; c.dessiner(); });
        await attendre(1.4 + fr(b.text).length * .035);
      }
      await attendre(2.2);
      await animer(.8, k => c.fixerOpacite(1 - k));
      c.retirer();
    },
    async conversation(conv) {
      tel.nouvelleConversation(conv.titre, !!conv.groupe);
    },
    async notification() {
      tel.vibrer(); son.vibration(); vibrerManette();
      if (tel.etat.mode !== 'conversation') { tel.allumer('notif'); await attendre(1.6); tel.allumer('conversation'); await attendre(.4); }
      else await attendre(.9);
    },
    async message(m, {envoye}) {
      if (envoye) {
        tel.ajouter({envoye: true, heure: horlogeCourante, texte: m.texte}); son.envoi();
        await attendre(1); return;
      }
      tel.ecrit(m.de);
      await attendre(Math.min(2, Math.max(1, 1 + longueur(m) / 60)));
      tel.ajouter({envoye: false, de: m.de, heure: m.heure, texte: m.texte}); son.notification();
      await attendre(.7 + Math.min(2.2, longueur(m) * .028));
    },
    choix(liste) { return tel.proposer(liste); },
    async fondu(changer) {
      await fondu.aller(1); await changer(); await attendre(.2); await fondu.aller(noirFin);
    },
    pause() { return attendre(2.2); },
    async fin(resume) {
      enCours = false; finie = true;
      const blocs = [{t: 'h1', text: T.fin_titre}, {t: 'muted', text: T.fin_sous_titre}, {t: 'p', text: T.fin_marqueurs}];
      if (resume.marqueurs.length) resume.marqueurs.forEach(m => blocs.push({t: 'li', text: m}));
      else blocs.push({t: 'muted', text: T.fin_aucun_marqueur});
      if (DEBUG) blocs.push({t: 'mono', text: 'Regards (s) : ' + resumeRegards()}, {t: 'mono', text: 'Choix : ' + resume.historique.map(h => h.scene + '=' + h.choix).join(', ')}, {t: 'mono', text: 'Durée : ' + Math.round(chrono) + ' s'});
      blocs.push({t: 'buttons', items: [{label: T.fin_bouton, primary: true, action: recommencer}]});
      montrer(blocs, POS_PANNEAU, {ordre: 1010});
    },
  };

  const DECOR_INITIAL = {horloge: '04:00', pluie: 1, neons: 0, chaises_retournees: 2};
  function jouer() {
    enCours = true; finie = false; chrono = 0; Object.keys(regards).forEach(k => regards[k] = 0);
    moteur.jouer(mise, SCENE_DEPART).catch(e => erreur('Moteur : ' + (e.message || e)));
  }
  function commencer() {
    cacher(); son.audio(); son.regler({pluie: 1, musique: 1}, .4);
    jouer();
  }
  async function recommencer() {
    cacher(); moteur.arreter();
    await fondu.aller(1);
    moteur.reinitialiser(); tel.reinitialiser(); bar.appliquer(DECOR_INITIAL, 0); noirFin = 0;
    son.regler({pluie: 1, musique: 1}, .4);
    await attendre(.3); await fondu.aller(0);
    jouer();
  }

  /* ================= Vibration de la télécommande (optionnelle, jamais nécessaire) ================= */
  function vibrerManette() {
    try { const p = entrees.manettePrincipale(); const h = p && p.src && p.src.gamepad && p.src.gamepad.hapticActuators && p.src.gamepad.hapticActuators[0]; if (h && h.pulse) { h.pulse(.6, 220); setTimeout(() => h.pulse(.6, 220), 380); } } catch (e) {}
  }

  /* ================= Mesure des regards (pour le test : le décor sert-il à décider ?) ================= */
  const regards = {vitrine: 0, horloge: 0, alicia: 0, bar: 0, telephone: 0};
  let chrono = 0;
  const dirTete = new THREE.Vector3(), posTel = new THREE.Vector3(), posTete = new THREE.Vector3(), v = new THREE.Vector3();
  function majRegards(dt) {
    if (!enCours || fondu.v > .5) return;
    chrono += dt;
    camera.getWorldDirection(dirTete); camera.getWorldPosition(posTete);
    for (const [k, r] of Object.entries(bar.reperes)) if (dirTete.angleTo(r.dir) < r.angle * Math.PI / 180) regards[k] += dt;
    tel.objet.getWorldPosition(posTel);
    if (dirTete.angleTo(v.copy(posTel).sub(posTete)) < 15 * Math.PI / 180) regards.telephone += dt;
  }
  const resumeRegards = () => Object.entries(regards).map(([k, s]) => k + ' ' + s.toFixed(1)).join(' · ');

  /* ================= Panneau de débogage (touche D) et images par seconde ================= */
  const dbg = document.getElementById('debug');
  addEventListener('keydown', e => { if ((e.key === 'd' || e.key === 'D') && !xrOn()) dbg.hidden = !dbg.hidden; });
  let fpsN = 0, fpsT = 0, fps = 0, fpsCarte = null, dbgT = 0;
  function majDebug(dt) {
    fpsN++; fpsT += dt;
    if (fpsT >= 1) {
      fps = fpsN / fpsT; fpsN = 0; fpsT = 0;
      if (DEBUG && xrOn()) { fpsCarte && fpsCarte.retirer(); fpsCarte = creerCarte([{t: 'mono', text: Math.round(fps) + ' i/s'}], {parent: rig, w: 300, larg: .12, pos: {yaw: -38, d: .9, dy: -.42}}); }
      else if (fpsCarte) { fpsCarte.retirer(); fpsCarte = null; }
    }
    dbgT += dt; if (dbg.hidden || dbgT < .25) return; dbgT = 0;
    const s = moteur.scores();
    dbg.querySelector('pre').textContent = [
      'i/s        ' + Math.round(fps),
      'scène      ' + (moteur.etat.scene || '—'),
      'marqueurs  ' + ([...moteur.etat.marqueurs].join(', ') || '—'),
      'points     ' + Object.entries(moteur.etat.points).map(([k, x]) => k + ' ' + x).join(' · '),
      'scores     ' + Object.entries(s).map(([k, x]) => k + ' ' + x).join(' · ') + (moteur.etat.plafonds.length ? ' (plafond ' + Math.min(...moteur.etat.plafonds) + ')' : ''),
      'choix      ' + (moteur.etat.historique.map(h => h.scene + '=' + h.choix).join(', ') || '—'),
      'regards s  ' + resumeRegards(),
      'durée      ' + Math.round(chrono) + ' s',
      'téléphone  ' + (MODE_MAIN ? 'B (main)' : 'A (devant)') + ' · taille ' + TAILLE + ' · casque : ' + TEL_DISTANCE + ' m, ' + TEL_ANGLE + '°, vers la main ' + TEL_VERS_MAIN,
    ].join('\n');
  }

  /* ================= Panneau d'erreurs dans le casque ================= */
  let errCarte = null, errVues = 0;
  function majErreurs() {
    const errs = window.__erreurs || []; if (errs.length === errVues) return; errVues = errs.length;
    errCarte && errCarte.retirer();
    errCarte = creerCarte([{t: 'eyebrow', text: T.erreur_titre + ' (' + errs.length + ')', color: '#ff8a80'}, ...errs.slice(-3).map(e => ({t: 'muted', text: e}))], {parent: rig, w: 900, larg: .6, pos: {yaw: -35, d: 1.2, dy: .2}});
  }

  /* ================= Session VR ================= */
  let session = null;
  const btn = document.getElementById('enter'), msg = document.getElementById('msg');
  async function verifierXR() {
    const non = t => { btn.textContent = T.vr_indisponible; btn.disabled = true; msg.textContent = t; };
    if (!('xr' in navigator)) return non(T.pas_webxr);
    if (!window.isSecureContext) return non(T.pas_https);
    let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) {}
    if (!ok) return non(T.pas_casque);
    btn.disabled = false; btn.textContent = T.entrer_vr; msg.textContent = '';
  }
  btn.addEventListener('click', async () => {
    son.audio();
    if (session) { session.end(); return; }
    try {
      const s = await navigator.xr.requestSession('immersive-vr');
      await renderer.xr.setSession(s);
      session = s; btn.textContent = T.quitter_vr; quitter.mesh.visible = true;
      camera.rotation.set(0, 0, 0);
      if (!enCours && !finie) accueil();
      s.addEventListener('end', () => {
        session = null; quitter.mesh.visible = false; btn.textContent = T.entrer_vr;
        entrees.appliquerCamera(); camera.position.set(0, 0, 0);
        if (!enCours && !finie) accueil();
      });
    } catch (e) { msg.textContent = T.erreur_entree_vr + (e && e.message || e); erreur(T.erreur_entree_vr + (e && e.message || e)); }
  });
  verifierXR();
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  /* ================= Boucle ================= */
  const clock = new THREE.Clock(), haut = new THREE.Vector3();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(.05, clock.getDelta());
    majAnims(dt); fondu.maj(dt); bar.maj(dt);
    // Téléphone : option B si une télécommande est là, sinon option A.
    const manette = MODE_MAIN && xrOn() ? entrees.manettePrincipale() : null;
    if (manette) { tel.placerMain(manette.obj); manette.corps.visible = false; tel.orienterVers(camera); }
    else { if (xrOn() || APERCU_CASQUE) tel.placerDevant(rig, TEL_DISTANCE, TEL_ANGLE, TEL_DISTANCE / .45, TEL_VERS_MAIN); else tel.placerDevant(rig, .34); entrees.manettes.forEach(p => p.corps.visible = true); }
    tel.maj(dt);
    entrees.maj();
    majRegards(dt); majDebug(dt); majErreurs();
    camera.getWorldPosition(posTete); camera.getWorldDirection(dirTete); haut.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
    son.ecouteur(posTete, dirTete, haut);
    renderer.render(scene, camera);
  });

  accueil();
  // Accès console pour les tests : window.__soiree
  window.__soiree = {moteur, tel, bar, regards, camera, entrees, commencer, recommencer, scenario};
}

demarrerPage().catch(e => erreur('Démarrage : ' + (e && e.message || e)));
