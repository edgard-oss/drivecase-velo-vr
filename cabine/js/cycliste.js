// Cycliste : modèle de « Le voyez-vous ? » (voyez-vous/index.html), en tenue de jour.
// Le cycliste regarde vers -z. Origine au sol, au milieu du pédalier.
import * as THREE from '../../vendor/three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({color: c}, o || {}));
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 8);
function tube(a, b, r, m, seg) {
  const d = new THREE.Vector3().subVectors(b, a);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg || 8), m);
  t.position.copy(a).addScaledVector(d, .5); t.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return t;
}

// Points du corps utilisés pour tester si le cycliste est visible (repère local).
export const POINTS_VISIBLES = [V(0, 1.66, -.2), V(0, 1.42, -.08), V(0, 1.2, 0), V(0, 1.08, -.45), V(0, .68, -.52), V(0, .68, .52)];

export function creerCycliste({veste = 0x2f6fd6, casque = 0xf2f2f2, cadre = 0x2a2e33} = {}) {
  const g = new THREE.Group();
  const bikeMat = lam(cadre), peau = lam(0xd9a98a), pantalon = lam(0x2c3036), vesteMat = lam(veste), casqueMat = lam(casque), chaussure = lam(0x1d1f22);

  const wheels = [.52, -.52].map(z => {
    const w = new THREE.Group(); w.position.set(0, .34, z); g.add(w);
    const t = new THREE.Mesh(new THREE.TorusGeometry(.33, .025, 8, 28), lam(0x1a1c1f)); t.rotation.y = Math.PI / 2; w.add(t);
    const r = new THREE.Mesh(new THREE.BoxGeometry(.012, .6, .02), bikeMat); w.add(r); // rayon visible : la roue tourne
    return w;
  });
  [[V(0, .3, 0), V(0, .34, .52)], [V(0, .3, 0), V(0, .9, .12)], [V(0, .9, .12), V(0, .34, .52)], [V(0, .3, 0), V(0, .9, -.4)],
   [V(0, .9, .12), V(0, .92, -.4)], [V(0, .92, -.4), V(0, .34, -.52)], [V(0, .92, -.4), V(0, 1.08, -.45)]]
    .forEach(([a, b]) => g.add(tube(a, b, .018, bikeMat)));
  g.add(tube(V(-.25, 1.08, -.45), V(.25, 1.08, -.45), .015, bikeMat));

  const corps = new THREE.Group(); g.add(corps); // masqué quand l'utilisateur prend la place du cycliste
  const torso = new THREE.Mesh(new THREE.BoxGeometry(.4, .58, .24), vesteMat); torso.position.set(0, 1.28, -.02); torso.rotation.x = -.45; corps.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 10), peau); head.position.set(0, 1.64, -.2); corps.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(.135, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), casqueMat); helmet.position.set(0, 1.67, -.19); corps.add(helmet);
  [-1, 1].forEach(s => corps.add(tube(V(s * .17, 1.42, -.12), V(s * .22, 1.1, -.43), .04, vesteMat)));

  function seg(r, m) { const x = new THREE.Mesh(unitCyl, m); x.userData.r = r; g.add(x); return x; }
  function setSeg(m, a, b) { const d = new THREE.Vector3().subVectors(b, a); m.position.copy(a).addScaledVector(d, .5); m.scale.set(m.userData.r, d.length(), m.userData.r); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
  const legs = [-1, 1].map(s => ({s, a: seg(.055, pantalon), b: seg(.045, pantalon)}));
  const cranks = new THREE.Group(); cranks.position.set(0, .3, 0); g.add(cranks);
  const pedals = [-1, 1].map(s => { const p = new THREE.Group(); cranks.add(p); p.add(new THREE.Mesh(new THREE.BoxGeometry(.1, .04, .14), chaussure)); return {p, s}; });

  let crank = .6;
  function pose() {
    pedals.forEach(p => { const a = crank + (p.s > 0 ? 0 : Math.PI); p.p.position.set(p.s * .13, Math.sin(a) * .17, Math.cos(a) * .17); });
    legs.forEach(L => {
      const pp = pedals.find(p => p.s === L.s).p.position;
      const foot = V(L.s * .13, .3 + pp.y, pp.z), hip = V(L.s * .12, 1.02, .06), knee = V(L.s * .14, (hip.y + foot.y) / 2 + .12, (hip.z + foot.z) / 2 - .22);
      setSeg(L.a, hip, knee); setSeg(L.b, knee, foot);
    });
  }
  pose();

  // Volume invisible pour la visée : pas plus haut que le casque (sinon on le « toucherait » au-dessus d'une portière).
  const hitbox = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.72, 1.75), new THREE.MeshBasicMaterial({visible: false}));
  hitbox.position.set(0, .86, 0); g.add(hitbox);

  return {
    groupe: g, corps, hitbox,
    // vitesse en m/s : fait tourner les roues et le pédalier
    avancer(dt, vitesse) {
      if (vitesse <= 0) return;
      wheels.forEach(w => w.rotation.x -= vitesse * dt / .34);
      crank += vitesse * dt * 1.6; cranks.rotation.x = 0; pose();
    },
  };
}
