// Mesures anonymes, une ligne par passage, stockées dans le navigateur du casque (localStorage).
// Aucune donnée personnelle. Export : hors périmètre (prévu plus tard pour toutes les scènes).
const CLE = 'drivecase.cabine.mesures.v1';

function lire() { try { return JSON.parse(localStorage.getItem(CLE) || '[]'); } catch (e) { return []; } }
function ecrire(l) { try { localStorage.setItem(CLE, JSON.stringify(l.slice(-500))); } catch (e) {} }

let courant = null;

export const mesures = {
  // Début de la recherche.
  debut({situation, nouvelle, retros}) {
    courant = {
      date: new Date().toISOString(), situation, nouvelleSituation: !!nouvelle, retrosActifs: retros,
      trouves: {C1: false, C2: false, C3: false}, via: {}, tempsTrouve: {},
      tempsRecherche: null, fin: null, regards: {}, reponseBascule: null, fpsMoyen: null,
    };
    this._fps = []; this._t0 = performance.now();
  },
  trouve(id, via) {
    if (!courant || courant.trouves[id]) return;
    courant.trouves[id] = true; courant.via[id] = via; courant.tempsTrouve[id] = +((performance.now() - this._t0) / 1000).toFixed(1);
  },
  regard(id) { if (courant) courant.regards[id] = true; },
  fps(v) { if (courant && courant.tempsRecherche == null && v > 0) this._fps.push(v); },
  // Fin de la recherche (bouton « J'ai fini » ou temps écoulé). Enregistre le passage.
  finRecherche(fin, idsRetros) {
    if (!courant) return;
    courant.tempsRecherche = +((performance.now() - this._t0) / 1000).toFixed(1); courant.fin = fin;
    idsRetros.forEach(id => { courant.regards[id] = !!courant.regards[id]; });
    if (this._fps.length) courant.fpsMoyen = Math.round(this._fps.reduce((a, b) => a + b, 0) / this._fps.length);
    const l = lire(); l.push(courant); ecrire(l);
  },
  reponse(r) {
    if (!courant) return; courant.reponseBascule = r;
    const l = lire(); if (l.length && l[l.length - 1].date === courant.date) { l[l.length - 1] = courant; ecrire(l); }
  },
  tout: lire,
  effacer() { ecrire([]); },
};

// Tableau récapitulatif (mode ?debug=1) : lignes de texte courtes.
export function recapitulatif(n = 8) {
  const l = lire();
  const oui = (k) => l.filter(k).length;
  const lignes = [
    `${l.length} passage(s) enregistré(s)`,
    `C1 trouvé : ${oui(p => p.trouves.C1)} · C2 : ${oui(p => p.trouves.C2)} · C3 : ${oui(p => p.trouves.C3)}`,
    `Nouvelle situation : ${oui(p => p.nouvelleSituation)}`,
    'date        C1 C2 C3  temps  rG rD gA pr  i/s',
  ];
  const o = b => b ? 'x ' : '. ';
  l.slice(-n).forEach(p => {
    const r = p.regards || {};
    lignes.push(`${p.date.slice(5, 16).replace('T', ' ')}  ${o(p.trouves.C1)} ${o(p.trouves.C2)} ${o(p.trouves.C3)} ${String(p.tempsRecherche).padStart(5)}s  ${o(r.retroG)} ${o(r.retroD)} ${o(r.grandAngle)} ${o(r.proximite)} ${p.fpsMoyen ?? '-'}`);
  });
  return lignes;
}
