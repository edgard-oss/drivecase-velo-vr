# Démonstrations VR Drivecase (Pico G3)

| Démonstration | Dossier | Adresse GitHub Pages |
|---|---|---|
| Mon vélo est-il prêt ? | racine | `https://edgard-oss.github.io/drivecase-velo-vr/` |
| Le voyez-vous ? | `voyez-vous/` | `https://edgard-oss.github.io/drivecase-velo-vr/voyez-vous/` |
| Dans la cabine | `cabine/` | `https://edgard-oss.github.io/drivecase-velo-vr/cabine/` |
| Prendre la route en soirée (maquette, scènes 1 à 3) | `soiree/` | `https://edgard-oss.github.io/drivecase-velo-vr/soiree/` |

« Prendre la route en soirée » : maquette hors projet vélo (thème alcool et SAM). Conversation SMS lue sur un téléphone virtuel, dans un bar à la fermeture. Tous les textes sont dans `soiree/scenario.json`. Détails et paramètres de test : `soiree/NOTES.md`.

« Le voyez-vous ? » : de nuit, au volant, repérer un cycliste au laser, l'équiper, comparer. Trame de note : `voyez-vous/NOTE.md`.

« Dans la cabine » : au volant d'un poids lourd arrêté au feu, trouver 3 cyclistes à l'œil et dans les rétroviseurs, puis prendre la place du cycliste caché. Détails, paramètres de test et note : `cabine/NOTE.md`.

# Mon vélo est-il prêt ? — démonstration VR (Pico G3)

Démonstration de faisabilité. Un vélo à l'échelle 1, trois gestes de contrôle à la télécommande : serrer un frein, presser un pneu, allumer le feu avant.

## Contenu

- `index.html` : la page complète (scène, gestes, textes).
- `vendor/three.module.min.js` : three.js r160, copié en local. La page ne dépend d'aucun CDN.
- `NOTE.md` : trame de la note d'une page (livrable 3), à compléter après le test sur casque.

## Publier sur GitHub Pages

1. Dans le dépôt GitHub : Settings > Pages.
2. Source : « Deploy from a branch ». Branche : celle qui contient `index.html`. Dossier : `/ (root)`.
3. Attendre 1 à 2 minutes. L'adresse s'affiche en haut de la page Settings > Pages.

Point d'attention : GitHub Pages sur un dépôt **privé** demande un abonnement payant. Sinon, rendre le dépôt public (il ne contient aucune donnée client).

## Utiliser sur le Pico G3

1. Ouvrir l'adresse HTTPS dans le navigateur du casque.
2. Appuyer sur « Entrer en VR ».
3. Pointer une pièce avec la télécommande. Une étiquette indique le geste.
4. Appuyer sur la gâchette :
   - **frein** : le levier pivote. Réglé, il s'arrête à mi-course. Desserré, il touche la poignée ;
   - **pneu** : un pouce appuie. Bon, le pneu se creuse à peine. Sous-gonflé, il s'écrase ;
   - **feu avant** : il s'allume, ou reste éteint s'il est en panne.
5. Un panneau en 3D affiche le résultat au-dessus de la pièce pendant 6 secondes.

Le pupitre, en bas devant l'utilisateur, porte les consignes et 4 boutons :
- flèches « Tourner le vélo » (45° par appui) ; le pavé tactile tourne aussi le vélo ;
- « Nouveau vélo » : tire 1 à 3 défauts au hasard parmi les 3 gestes ;
- « Solution » : affiche les défauts du vélo pendant 8 secondes (pour l'animateur).

Le compteur en bas à droite du pupitre indique les images par seconde (cible : 72).

Sur ordinateur, la page fonctionne en aperçu à la souris (flèches du clavier pour tourner). Utile pour vérifier avant de mettre le casque.

## Choix techniques

- WebXR et three.js r160, sans application native.
- Espace de référence `local-floor` si le casque le fournit. Sinon `local`, avec des yeux supposés à 1,25 m (personne assise).
- Vélo à 1,7 m devant l'utilisateur, sur un socle. La hauteur du socle suit la hauteur des yeux mesurée par le casque (0 à 0,9 m). Le centre du vélo arrive environ 20 cm sous les yeux. Choix issu du test Pico G3 du 04/12/2026 : à 1,2 m et posé au sol, le vélo était trop bas et trop proche.
- Vélo présenté de trois quarts avant : vu de profil, les deux leviers se superposent.
- Vibration : la page la demande, mais aucune vibration n'a été ressentie sur le Pico G3 (test du 04/12/2026).
- La gâchette analogique, si elle existe, pilote la course du levier et l'enfoncement du pneu. Sinon, la course est complète dès l'appui.

## Limites connues

- Testé sur Pico G3 le 04/12/2026 : immersion, laser, gâchette, pavé tactile et lisibilité fonctionnent. Pas de vibration.
- Nouvelle hauteur et nouvelle distance du vélo : à retester sur le casque.
