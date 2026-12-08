// Moteur du scénario : lit scenario.json, enchaîne les scènes, tient les marqueurs et les points.
// Aucun texte ici : tout vient du scénario. Aucun rendu ici : la mise en scène est fournie par des « adaptateurs ».
//
// Règles (brief § 7) :
// - chaque choix peut ajouter des points (securite, solidarite, anticipation) et des marqueurs ;
// - un choix peut porter « plafond_securite » : la note de sécurité ne dépasse jamais ce plafond ;
// - un message ou une ligne d'introduction peut porter une condition : « si » (marqueur présent) ou « si_pas » (marqueur absent) ;
// - une scène « enchainer » suit la précédente sans fondu ni changement de décor (même conversation) ;
// - une scène « conversation » ouvre un nouveau fil sur le téléphone (ex. conversation de groupe) ;
// - scores et marqueurs restent invisibles pendant l'expérience (panneau de débogage : touche D).

export const AXES = ['securite', 'solidarite', 'anticipation'];

export function creerMoteur(scenario) {
  const scenes = new Map(scenario.scenes.map(s => [s.id, s]));
  const etat = {
    scene: null,
    marqueurs: new Set(),
    points: Object.fromEntries(AXES.map(a => [a, 0])),
    plafonds: [],          // plafonds de sécurité rencontrés
    historique: [],        // [{scene, choix}]
  };
  const ecouteurs = new Set();
  const notifier = () => ecouteurs.forEach(f => f(etat));

  function reinitialiser() {
    etat.scene = null; etat.marqueurs.clear(); etat.plafonds.length = 0; etat.historique.length = 0;
    AXES.forEach(a => etat.points[a] = 0); notifier();
  }

  const conditionOK = m => (!m.si || etat.marqueurs.has(m.si)) && (!m.si_pas || !etat.marqueurs.has(m.si_pas));

  function appliquerChoix(scene, choix) {
    for (const [axe, v] of Object.entries(choix.points || {})) etat.points[axe] = (etat.points[axe] || 0) + (+v || 0);
    (choix.marqueurs || []).forEach(m => etat.marqueurs.add(m));
    if (choix.plafond_securite != null) etat.plafonds.push(+choix.plafond_securite);
    etat.historique.push({scene: scene.id, choix: choix.id});
    notifier();
  }

  // Scores affichables : la sécurité est bornée par le plus petit plafond rencontré.
  function scores() {
    const s = {...etat.points};
    if (etat.plafonds.length) s.securite = Math.min(s.securite, ...etat.plafonds);
    return s;
  }

  // Lecture complète. « mise » fournit la mise en scène (promesses) :
  //   decor(decor, premiere)  intro(lignes)  conversation(conv)  notification(scene)  message(msg, {envoye})
  //   choix(liste) → choix retenu   fondu(fn)   fin(resume)
  let jeton = 0;
  async function jouer(mise, depart) {
    const moi = ++jeton; const vivant = () => moi === jeton;
    let id = depart || scenario.depart, premiere = true;
    while (id && vivant()) {
      const scene = scenes.get(id);
      if (!scene) throw new Error('Scène introuvable dans scenario.json : ' + id);
      const changer = () => { etat.scene = scene.id; notifier(); return mise.decor(scene.decor || {}, premiere); };
      if (premiere) await changer();
      else if (scene.enchainer) { etat.scene = scene.id; notifier(); }
      else await mise.fondu(changer);
      premiere = false;
      if (!vivant()) return;

      if (scene.fin) { await mise.fin(resume()); return; }
      if (scene.intro) {
        const lignes = scene.intro.map(l => typeof l === 'string' ? {texte: l} : l).filter(conditionOK).map(l => l.texte);
        if (lignes.length) await mise.intro(lignes);
      }
      if (!vivant()) return;
      if (scene.conversation) await mise.conversation(scene.conversation);
      if (scene.notification) await mise.notification(scene);
      for (const m of (scene.messages || []).filter(conditionOK)) { if (!vivant()) return; await mise.message(m, {envoye: false}); }

      let suivante = scene.suivante;
      if (scene.choix && scene.choix.length) {
        const c = await mise.choix(scene.choix);
        if (!vivant()) return;
        appliquerChoix(scene, c);
        await mise.message({texte: c.texte}, {envoye: true});
        for (const m of (c.reponses || []).filter(conditionOK)) { if (!vivant()) return; await mise.message(m, {envoye: false}); }
        for (const m of (scene.apres_choix || []).filter(conditionOK)) { if (!vivant()) return; await mise.message(m, {envoye: false}); }
        suivante = c.suivante || suivante;
      }
      if (mise.pause) await mise.pause();
      id = suivante;
    }
  }
  const arreter = () => { jeton++; };

  function resume() {
    const libelles = scenario.marqueurs_libelles || {};
    // Seuls les marqueurs qui ont un libellé sont montrés ; les autres servent aux embranchements.
    return {marqueurs: [...etat.marqueurs].filter(m => libelles[m]).map(m => libelles[m]), scores: scores(), historique: [...etat.historique]};
  }

  return {etat, scenes, jouer, arreter, reinitialiser, scores, resume, conditionOK, surChangement: f => ecouteurs.add(f)};
}
