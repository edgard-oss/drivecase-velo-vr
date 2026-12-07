# Notes — maquette VR « Prendre la route en soirée » (scènes 1 à 3)

Brief : version 1 du 07/12/2026. Statut : maquette exploratoire, hors projet « pack prévention vélo ».

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | page, bouton « Entrer en VR », panneau d'erreurs, panneau de débogage |
| `scenario.json` | **tous les textes** : scènes, choix, réponses, marqueurs, points, textes d'interface |
| `js/engine.js` | lecture du scénario, enchaînement, conditions, marqueurs, points, plafond de sécurité |
| `js/phone.js` | téléphone : écran canvas, bulles, indicateur de saisie, choix, vibration, options A et B |
| `js/bar.js` | décor : bar, vitrine, rue, pluie, horloge, Alicia, néons |
| `js/audio.js` | pluie, musique, vibration, notification : tout produit en code (Web Audio) |
| `js/input.js` | laser et gâchette en VR, regard en option B, souris en mode ordinateur |
| `js/ui3d.js` | panneaux de texte 3D, fondu au noir |
| `js/main.js` | assemblage, mise en scène, mesure des regards |
| `../vendor/three.module.min.js` | three.js r160, partagé avec les autres démonstrations |

## Paramètres d'adresse

| Paramètre | Effet |
|---|---|
| `?phone=main` | option B : le téléphone suit la télécommande |
| `?taille=1.3` | agrandit le téléphone (0,7 à 2 ; défaut 1) |
| `?debug=1` | images par seconde dans le casque ; regards, choix et durée sur l'écran « À suivre » |
| `?scene=s3_probleme` | démarre à une scène donnée |
| `?vitesse=4` | accélère les délais (test hors casque uniquement) |

Mode ordinateur : glisser la souris pour regarder, clic pour choisir, molette pour zoomer, touche D pour le débogage.

## 1. Ce qui marche, ce qui ne marche pas

Vérifié hors casque (Chromium sans casque, 07/12/2026) :

| Point | Résultat |
|---|---|
| Page sans erreur | oui |
| Parcours complet scène 1 → « À suivre » | oui |
| Convergence de la scène 3 : message affiché après B et C, absent après A | oui (parcours A puis B, C puis A) |
| Marqueurs `sam_identifie` et `sante_bastien` attribués et résumés à la fin | oui |
| Survol d'un choix : changement de couleur | oui |
| Horloge 4:00 → 4:02 → 4:08, chaise retournée en plus, pluie plus forte en scène 3 | oui |
| Fondus de 0,5 s entre les scènes | oui |

À tester sur le Pico G3 (non vérifié) :

| Point | Résultat | Remarque |
|---|---|---|
| Entrée en VR, décor visible | à remplir | |
| Lisibilité du téléphone (option A, taille 1) | à remplir | Si difficile : essayer `?taille=1.3` |
| Visée des choix au laser | à remplir | |
| Option B : téléphone dans la main, choix au regard | à remplir | Voir § 4 |
| Images par seconde (`?debug=1`) | à remplir | Cible : 72. Pluie forte en scène 3 = pire cas |
| Sons : pluie à gauche, musique à droite | à remplir | Son placé dans l'espace selon la tête |
| Vibration de la télécommande | à remplir | Probablement absente (test du 04/12/2026). Jamais nécessaire |
| Polices du navigateur Pico (accents, « … », espaces insécables) | à remplir | Aucun emoji utilisé |
| Durée du parcours (cible : 3 à 4 min) | à remplir | Mise en scène seule : environ 1 min (calcul sur les délais du code). S’y ajoutent la lecture et les choix |

## 2. Choix faits et écarts au brief

- **three.js local, sans CDN.** Le brief demande un import par importmap depuis un CDN. La maquette reprend le fichier `vendor/` des trois démonstrations, déjà testé sur le Pico G3. Raisons : version connue, aucune dépendance réseau, prêt pour le hors ligne.
- **Dossier `soiree/` dans le dépôt des démonstrations vélo.** Le compte de publication reste à trancher (§ 11.2). Pour déplacer la maquette : copier `soiree/` et `vendor/`, puis corriger le chemin `../../vendor/` dans les fichiers `js/`.
- **Option B et laser.** Avec une seule télécommande, le laser part de la main qui tient le téléphone : impossible de viser l'écran. En option B, on choisit donc en **regardant** la réponse (réticule au centre de la vue), puis on appuie sur la gâchette. À valider au test.
- **Horloge numérique.** Une horloge à aiguilles ne montre pas lisiblement 4:00, 4:02 et 4:08.
- **« Un serveur absent » (scène 2)** : interprété comme « aucun serveur dans la salle ». Aucun personnage ajouté.
- **Ajouts mineurs** : en-tête « Moi · heure » au-dessus des messages envoyés ; heure 04:08 sur le premier message de la scène 3 (cohérente avec l'horloge) ; écran de verrouillage « Nouveau message » à la première vibration ; voiture garée et nom de bar fictif (« Le Comptoir ») sur la vitre.
- **Texte d'introduction** : panneau semi-transparent au-dessus de la table, sous l'horloge, pour laisser l'horloge visible.
- **Barème** : tous les points des scènes 1 à 3 valent 0. Le champ `plafond_securite` est géré par le moteur. Il n'est utilisé par aucun choix, donc non testé en situation.
- **Mesure des regards** : temps passé à regarder la vitrine, l'horloge, Alicia, le bar et le téléphone. Affichée avec `?debug=1` sur l'écran « À suivre ». Mesure approximative (cône de 12 à 40° selon la cible). Elle complète l'observation, sans la remplacer.

## 3. Temps passé

- Développement (session Claude du 07/12/2026) : étapes 1 à 6 du brief codées en une passe, environ une demi-journée, hors test sur casque.
- Tests sur casque et corrections : à remplir.

## 4. Risques et points ouverts

- **Lisibilité** : écran de 11,2 cm de large à 45 cm des yeux. Hypothèse : lisible sur le Pico G3. Non vérifiée.
- **Option B** : le choix au regard est une hypothèse. Si le test échoue, piste : changer de réponse avec le pavé tactile, valider avec la gâchette.
- **Contenu santé** : la réponse « il respire normalement. Je reste avec lui » et la scène du vomissement doivent être relues par un professionnel de santé avant tout test externe (§ 11.4 du brief).
- **Navigateur Pico** : une mise à jour peut changer le comportement de WebXR.

## 5. Estimation pour un chapitre complet

Hypothèse à confirmer après le test sur casque : le moteur, le téléphone et le décor sont réutilisables. Un chapitre complet coûte surtout en contenu (`scenario.json`), en décors supplémentaires et en tests. Chiffrage à faire après le premier test.

## 6. Résultats du test utilisateurs (§ 10 du brief)

| Personne | Déjà porté un casque ? | Compris lieu et heure (s) | Textes relus ou non lus | Choix ratés | Regards vers le décor | Malaise | Casque ou téléphone ? |
|---|---|---|---|---|---|---|---|
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |
| 4 | | | | | | | |
| 5 | | | | | | | |
