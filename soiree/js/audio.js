// Sons produits en code (Web Audio) : pluie (bruit filtré), musique d'ambiance, vibration, notification.
// Aucun fichier son, aucune licence. Le contexte audio démarre au premier geste (clic ou gâchette).
// La pluie vient de la vitrine et la musique du bar : le son se place dans l'espace selon l'orientation de la tête.

let ctx = null, maitre = null;
const sources = {};
const etat = {pluie: 0, musique: 0};

export function audio() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); construire(); }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { ctx = null; }
  return ctx;
}

function bruit(sec) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function panner(x, y, z) {
  const p = ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 1.5; p.rolloffFactor = .6;
  if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
  p.connect(maitre); return p;
}

function construire() {
  maitre = ctx.createGain(); maitre.gain.value = .9; maitre.connect(ctx.destination);

  // Pluie : deux couches de bruit filtré (fond grave + crépitement sur la vitre), placées sur la vitrine (à gauche).
  const pPluie = panner(-1.6, 1.2, -.6);
  const buf = bruit(3);
  const fond = ctx.createBufferSource(); fond.buffer = buf; fond.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 200;
  const gFond = ctx.createGain(); gFond.gain.value = 0;
  fond.connect(hp); hp.connect(lp); lp.connect(gFond); gFond.connect(pPluie); fond.start();
  const crep = ctx.createBufferSource(); crep.buffer = buf; crep.loop = true; crep.playbackRate.value = .73;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = .7;
  const gCrep = ctx.createGain(); gCrep.gain.value = 0;
  crep.connect(bp); bp.connect(gCrep); gCrep.connect(pPluie); crep.start();
  sources.pluie = {gFond, gCrep, lp};

  // Musique : nappe d'accords étouffée, basse, pulsation douce. Placée derrière le bar (à droite).
  const pMus = panner(3.2, 1.6, -1.5);
  const gMus = ctx.createGain(); gMus.gain.value = 0;
  const filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 900;
  gMus.connect(filtre); filtre.connect(pMus);
  sources.musique = {gMus};
  demarrerMusique(gMus);
}

// Grille d'accords (fréquences en Hz) : la m7, fa maj7, do maj7, sol. 96 battements par minute.
const ACCORDS = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 261.6, 329.6, 392], [196, 246.9, 293.7, 392]];
const BASSES = [110, 87.3, 130.8, 98];
function demarrerMusique(sortie) {
  const temps = 60 / 96; let prochain = ctx.currentTime + .1, pas = 0;
  const note = (f, t, dur, type, vol) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(sortie); o.start(t); o.stop(t + dur + .05);
  };
  const kick = t => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + .18);
    g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.0001, t + .25); o.connect(g); g.connect(sortie); o.start(t); o.stop(t + .3);
  };
  setInterval(() => {
    if (!ctx || ctx.state !== 'running') { prochain = ctx ? ctx.currentTime + .1 : 0; return; }
    if (etat.musique <= .001) { prochain = ctx.currentTime + .1; return; } // musique coupée : rien à programmer
    while (prochain < ctx.currentTime + .3) {
      const mesure = Math.floor(pas / 4) % 4, temps4 = pas % 4;
      if (temps4 === 0) ACCORDS[mesure].forEach(f => note(f, prochain, temps * 3.8, 'triangle', .05));
      if (temps4 === 0 || temps4 === 2) note(BASSES[mesure], prochain, temps * 1.6, 'sine', .22);
      kick(prochain);
      prochain += temps; pas++;
    }
  }, 100);
}

// Niveaux : pluie 0 à 3 (1 = normale), musique 0 à 1. « duree » en secondes.
export function regler({pluie, musique}, duree = 1) {
  if (!ctx) return;
  const t = ctx.currentTime, d = Math.max(.05, duree);
  if (pluie != null) {
    etat.pluie = pluie; const p = sources.pluie;
    p.gFond.gain.cancelScheduledValues(t); p.gFond.gain.setValueAtTime(p.gFond.gain.value, t); p.gFond.gain.linearRampToValueAtTime(.16 * Math.min(pluie, 3), t + d);
    p.gCrep.gain.cancelScheduledValues(t); p.gCrep.gain.setValueAtTime(p.gCrep.gain.value, t); p.gCrep.gain.linearRampToValueAtTime(.05 * Math.min(pluie, 3) ** 1.3, t + d);
    p.lp.frequency.setTargetAtTime(1200 + 500 * pluie, t, d / 3);
  }
  if (musique != null) {
    etat.musique = Math.max(etat.musique, musique); // garde la programmation active pendant la descente
    const g = sources.musique.gMus.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.9 * musique, t + d);
    setTimeout(() => { etat.musique = musique; }, d * 1000 + 50);
  }
}

export function vibration() {
  const a = audio(); if (!a) return; const t = a.currentTime;
  for (let i = 0; i < 2; i++) {
    const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), t0 = t + i * .38;
    o.type = 'square'; o.frequency.value = 150; f.type = 'lowpass'; f.frequency.value = 400;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.12, t0 + .02); g.gain.setValueAtTime(.12, t0 + .24); g.gain.linearRampToValueAtTime(0, t0 + .28);
    o.connect(f); f.connect(g); g.connect(maitre); o.start(t0); o.stop(t0 + .3);
  }
}
export function notification() {
  const a = audio(); if (!a) return; const t = a.currentTime;
  [[1046, 0], [1568, .11]].forEach(([fr, dt]) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = fr;
    g.gain.setValueAtTime(.0001, t + dt); g.gain.exponentialRampToValueAtTime(.18, t + dt + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dt + .28);
    o.connect(g); g.connect(maitre); o.start(t + dt); o.stop(t + dt + .3);
  });
}
export function envoi() {
  const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(600, t); o.frequency.exponentialRampToValueAtTime(1200, t + .12);
  g.gain.setValueAtTime(.1, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g); g.connect(maitre); o.start(t); o.stop(t + .2);
}
export function clic() {
  const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.frequency.value = 1400; g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); o.connect(g); g.connect(maitre); o.start(t); o.stop(t + .06);
}

// Oreilles = tête : position et orientation de la caméra, à chaque image.
export function ecouteur(pos, avant, haut) {
  if (!ctx) return; const L = ctx.listener;
  if (L.positionX) {
    L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z;
    L.forwardX.value = avant.x; L.forwardY.value = avant.y; L.forwardZ.value = avant.z;
    L.upX.value = haut.x; L.upY.value = haut.y; L.upZ.value = haut.z;
  } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(avant.x, avant.y, avant.z, haut.x, haut.y, haut.z); }
}
