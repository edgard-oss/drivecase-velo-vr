// Tous les textes affichés dans la scène « Dans la cabine ».
// Modifier ici, pas dans le code de la scène.
// Typographie : les espaces insécables devant ; : ! ? sont ajoutées automatiquement à l'affichage.

export const TEXTES = {
  titrePage: 'Dans la cabine — VR',

  accueil: {
    surtitre: 'Scène 2 · Changer de place',
    titre: 'Dans la cabine',
    lignes: [
      'Vous êtes chauffeur de poids lourd. Le feu est rouge. Vous allez tourner à droite.',
      'Trouvez tous les cyclistes autour de vous.',
    ],
    consigneVR: 'Visez chaque cycliste avec la télécommande, directement ou dans un rétroviseur, et appuyez sur la gâchette.',
    consigneEcran: 'Cliquez sur chaque cycliste, directement ou dans un rétroviseur. Flèches du clavier : tourner la tête.',
    bouton: 'Commencer',
  },

  recherche: {
    compteur: n => `Cyclistes trouvés : ${n}`,
    trouve: 'Trouvé !',
    rate: 'Pas de cycliste ici',
    fini: 'J’ai fini',
  },

  revelation: {
    surtitre: 'Les angles morts',
    resultat: (n, total) => n === total
      ? `Vous avez trouvé les ${total} cyclistes.`
      : `Vous avez trouvé ${n} cycliste${n > 1 ? 's' : ''} sur ${total}.`,
    // c3Vu : le cycliste caché a été repéré pendant qu'il arrivait (dans un rétroviseur).
    explication: c3Vu => c3Vu
      ? 'Vous avez vu le 3e arriver. Arrêté au feu, il est dans une zone que ni vos vitres ni vos rétroviseurs ne montrent.'
      : 'Le 3e était dans une zone que ni vos vitres ni vos rétroviseurs ne montrent.',
    legende: 'En rouge au sol : ce que le chauffeur ne voit pas.',
    bouton: 'Prendre sa place',
  },

  bascule: {
    surtitre: 'Vous êtes le cycliste',
    question: 'D’ici, voyez-vous le visage du chauffeur dans son rétroviseur ?',
    aide: 'Tournez la tête vers la cabine, à gauche.',
    non: 'Non',
    oui: 'Oui',
  },

  retenir: {
    surtitre: 'À retenir',
    titre: 'Si je ne vois pas le chauffeur, il ne me voit pas.',
    lignes: [
      'Un poids lourd a des angles morts devant, à droite et derrière.',
      'À vélo, ne restez jamais à droite d’un camion arrêté au feu.',
      'Placez-vous devant lui, bien visible, ou restez derrière.',
    ],
    // Chiffre fourni par le brief du 04/12/2026. À vérifier avant tout test client.
    chiffre: 'En 2024, 17 cyclistes ont été tués dans une collision avec un poids lourd.',
    source: 'Source : ONISR, bilan 2024.',
    // Emplacement réservé aux textes réglementaires (signalisation des angles morts, sas vélo).
    // À rédiger et vérifier par Drivecase. Laisser vide pour ne rien afficher.
    reglementaire: '',
    recommencer: 'Recommencer',
    nouvelle: 'Nouvelle situation',
    suivante: 'Scène suivante',
  },

  quitter: 'Quitter',
  mesures: 'Mesures',
  retour: 'Retour',

  erreurs: {
    chargement: 'La bibliothèque 3D ne s’est pas chargée. Rechargez la page.',
    pasWebXR: 'Ce navigateur ne gère pas la VR. Aperçu à la souris ; flèches du clavier pour tourner la tête.',
    pasHttps: 'La VR exige une adresse en https.',
    pasCasque: 'Pas de casque détecté. Aperçu à la souris ; flèches du clavier pour tourner la tête.',
    entreeVR: 'Impossible d’entrer en VR : ',
    titre: 'Erreur',
  },
};

// Typographie française : apostrophe courbe, espace fine insécable devant ; ! ?, insécable devant : et dans les guillemets.
export const fr = s => String(s).replace(/'/g, '’').replace(/ ([;!?])/g, ' $1').replace(/ :/g, ' :')
  .replace(/« /g, '« ').replace(/ »/g, ' »').replace(/(\d) (m|s|%)\b/g, '$1 $2');
