// Entrées : télécommande en pointeur laser + gâchette (VR), regard + gâchette (option « téléphone dans la main »),
// souris en mode ordinateur (glisser pour regarder autour de soi, clic pour choisir).
//
// Une « cible » est un objet {mesh, survoler(uv) → bool, quitter(), activer() → bool}.
// Le téléphone et les panneaux 3D s'enregistrent dans entrees.cibles.
import * as THREE from '../../vendor/three.module.min.js';

export function creerEntrees({renderer, camera, rig, modeMain, auClic}) {
  const cibles = new Set();
  const raycaster = new THREE.Raycaster();
  const pointeurs = [];
  const xrOn = () => renderer.xr.isPresenting;
  const etat = {yaw: 0, pitch: -.32, regardActif: false};

  const visible = m => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  function lancer(ray) {
    raycaster.ray.copy(ray); raycaster.far = 8;
    const liste = [...cibles].filter(c => visible(c.mesh));
    const h = raycaster.intersectObjects(liste.map(c => c.mesh), false)[0];
    if (!h) return null;
    return {cible: liste.find(c => c.mesh === h.object), uv: h.uv, point: h.point, distance: h.distance};
  }
  function survoler(p, hit) {
    const c = hit && hit.cible.survoler(hit.uv) ? hit.cible : null;
    if (p.survol && p.survol !== c && !pointeurs.some(q => q !== p && q.survol === p.survol)) p.survol.quitter();
    if (hit && !c && hit.cible !== p.survol) hit.cible.quitter();
    p.survol = c;
    return c;
  }
  function activer(p) {
    if (p.survol && p.survol.activer()) { auClic && auClic(); p.survol = null; return true; }
    return false;
  }

  /* ---------- Télécommande(s) ---------- */
  const matLaser = new THREE.MeshBasicMaterial({color: 0x7fb0ff, transparent: true, opacity: .75, depthTest: false, depthWrite: false, fog: false});
  const matPoint = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, fog: false});
  const manettes = [];
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i); rig.add(c);
    const p = {type: 'xr', obj: c, src: null, survol: null, ray: new THREE.Ray()};
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 6, 1, true), matLaser);
    laser.rotation.x = -Math.PI / 2; laser.position.z = -.5; laser.renderOrder = 1020;
    p.laser = new THREE.Group(); p.laser.add(laser); c.add(p.laser);
    p.corps = new THREE.Mesh(new THREE.BoxGeometry(.034, .02, .11), new THREE.MeshLambertMaterial({color: 0x2b3036})); p.corps.position.z = .05; c.add(p.corps);
    p.point = new THREE.Mesh(new THREE.CircleGeometry(.006, 16), matPoint); p.point.renderOrder = 1021; p.point.visible = false; rig.add(p.point);
    c.visible = false;
    c.addEventListener('connected', e => { p.src = e.data; c.visible = !e.data.hand; });
    c.addEventListener('disconnected', () => { p.src = null; c.visible = false; p.point.visible = false; survoler(p, null); });
    c.addEventListener('selectstart', () => {
      if (modeMain()) { activer(regard); return; } // téléphone dans la main : la gâchette valide ce que l'on regarde
      activer(p);
    });
    pointeurs.push(p); manettes.push(p);
  }
  // Manette « principale » : la première connectée (le Pico G3 n'en a qu'une).
  const manettePrincipale = () => manettes.find(p => p.src && p.obj.visible) || null;

  /* ---------- Regard (option B) ---------- */
  const regard = {type: 'regard', survol: null, ray: new THREE.Ray()};
  regard.reticule = new THREE.Mesh(new THREE.RingGeometry(.005, .009, 24), matPoint); regard.reticule.renderOrder = 1021; regard.reticule.visible = false; rig.add(regard.reticule);
  pointeurs.push(regard);

  /* ---------- Souris (mode ordinateur) ---------- */
  const souris = {type: 'souris', survol: null, ray: new THREE.Ray()}; pointeurs.push(souris);
  const ndc = new THREE.Vector2(9, 9), el = renderer.domElement;
  let glisse = null;
  const versNdc = e => ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  el.addEventListener('pointerdown', e => { versNdc(e); glisse = {x: e.clientX, y: e.clientY, yaw: etat.yaw, pitch: etat.pitch, bouge: false}; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    versNdc(e);
    if (!glisse || xrOn()) return;
    const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y;
    if (Math.hypot(dx, dy) > 6) glisse.bouge = true;
    if (glisse.bouge) { etat.yaw = glisse.yaw + dx * .005; etat.pitch = Math.max(-1.3, Math.min(1.2, glisse.pitch + dy * .005)); appliquerCamera(); }
  });
  el.addEventListener('pointerup', e => {
    const g = glisse; glisse = null; versNdc(e);
    if (g && !g.bouge && !xrOn()) { majSouris(); activer(souris); }
  });
  // Molette : zoom (mode ordinateur), utile pour lire le téléphone sur un grand écran.
  el.addEventListener('wheel', e => { if (xrOn()) return; e.preventDefault(); camera.fov = Math.max(30, Math.min(80, camera.fov + Math.sign(e.deltaY) * 4)); camera.updateProjectionMatrix(); }, {passive: false});
  el.addEventListener('pointerleave', () => { if (!glisse) ndc.set(9, 9); });
  addEventListener('keydown', e => {
    if (xrOn()) return;
    const k = e.key;
    if (k === 'ArrowLeft') etat.yaw += .2; else if (k === 'ArrowRight') etat.yaw -= .2;
    else if (k === 'ArrowUp') etat.pitch = Math.min(1.2, etat.pitch + .15); else if (k === 'ArrowDown') etat.pitch = Math.max(-1.3, etat.pitch - .15);
    else return;
    appliquerCamera();
  });
  function appliquerCamera() { if (!xrOn()) camera.rotation.set(etat.pitch, etat.yaw, 0, 'YXZ'); }
  appliquerCamera();
  function majSouris() {
    if (ndc.x > 2) { survoler(souris, null); return; }
    raycaster.setFromCamera(ndc, camera); souris.ray.copy(raycaster.ray);
    survoler(souris, lancer(souris.ray));
  }

  /* ---------- Boucle ---------- */
  const m4 = new THREE.Matrix4(), tete = new THREE.Vector3(), dir = new THREE.Vector3();
  function maj() {
    camera.getWorldPosition(tete);
    if (!xrOn()) {
      manettes.forEach(p => { p.point.visible = false; }); regard.reticule.visible = false;
      majSouris(); el.style.cursor = glisse && glisse.bouge ? 'grabbing' : souris.survol ? 'pointer' : 'grab';
      return;
    }
    survoler(souris, null);
    const main = modeMain();
    for (const p of manettes) {
      if (!p.src || !p.obj.visible) { p.point.visible = false; continue; }
      p.laser.visible = !main;
      if (main) { p.point.visible = false; survoler(p, null); continue; }
      p.obj.updateMatrixWorld(); m4.identity().extractRotation(p.obj.matrixWorld);
      p.ray.origin.setFromMatrixPosition(p.obj.matrixWorld); p.ray.direction.set(0, 0, -1).applyMatrix4(m4);
      const hit = lancer(p.ray); survoler(p, hit);
      if (hit) { p.laser.scale.set(1, 1, hit.distance); p.point.visible = true; rig.worldToLocal(p.point.position.copy(hit.point)); p.point.lookAt(tete); }
      else { p.laser.scale.set(1, 1, 3); p.point.visible = false; }
    }
    // Regard : actif seulement avec le téléphone dans la main.
    if (main) {
      camera.getWorldDirection(dir); regard.ray.origin.copy(tete); regard.ray.direction.copy(dir);
      const hit = lancer(regard.ray); survoler(regard, hit);
      const d = hit ? hit.distance - .005 : 1.5;
      regard.reticule.visible = true; rig.worldToLocal(regard.reticule.position.copy(tete).addScaledVector(dir, d)); regard.reticule.lookAt(tete);
    } else { survoler(regard, null); regard.reticule.visible = false; }
  }

  return {cibles, maj, etat, appliquerCamera, manettePrincipale, manettes, regard};
}
