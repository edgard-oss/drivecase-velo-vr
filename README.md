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
- Vélo à 1,2 m devant l'utilisateur. Le brief indique 1 m (§ 5, ligne 1) puis 1,2 m (§ 5, ligne 6) ; 1,2 m garde le vélo entier dans le champ de vision.
- Vélo présenté de trois quarts avant : vu de profil, les deux leviers se superposent.
- Aucune vibration garantie : la page la demande, mais la télécommande du G3 peut ne pas la gérer.
- La gâchette analogique, si elle existe, pilote la course du levier et l'enfoncement du pneu. Sinon, la course est complète dès l'appui.

## Limites connues

- Non testé sur Pico G3 au moment de l'écriture : tests faits en aperçu souris uniquement (navigateur Chromium sans casque).
- Mise en route en VR, télécommande et pavé tactile à vérifier sur le casque.
