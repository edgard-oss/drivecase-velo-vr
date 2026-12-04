# Note — démonstration VR « Dans la cabine » sur Pico G3

Scène 2 de l'atelier « Changer de place ». Trame de la note d'une page (livrable 3), à compléter après le test sur casque.

## Fichiers

Tout vient du dépôt, aucun CDN (prêt pour le hors ligne).

| Fichier | Rôle |
|---|---|
| `cabine/index.html` | page, bouton « Entrer en VR », panneau d'erreurs |
| `cabine/js/decor-carrefour.js` | carrefour, feu, sas vélo, bande cyclable, trottoirs. **Réutilisable par la scène 4** |
| `cabine/js/poids-lourd.js` | camion, cabine, 4 rétroviseurs rendus en texture. Réutilisable par la scène 4 |
| `cabine/js/cycliste.js` | modèle de cycliste de `voyez-vous/`, en tenue de jour |
| `cabine/js/scene-cabine.js` | déroulé, visée, révélation, bascule |
| `cabine/js/textes.js` | **tous les textes affichés** (dont l'emplacement des textes réglementaires) |
| `cabine/js/mesures.js` | mesures anonymes dans le navigateur |
| `cabine/js/vr-base.js` | socle repris des deux démonstrations : WebXR, panneaux, laser, fondu, « Quitter », erreurs, images par seconde |
| `vendor/three.module.min.js` | three.js r160, partagé avec les autres démonstrations |

## Paramètres de test (à ajouter à l'adresse)

| Paramètre | Effet |
|---|---|
| `?debug=1` | compteur d'images par seconde dans le casque, bouton « Mesures » sur le panneau final |
| `?retros=1` | 1 seul rétroviseur rendu en direct (le droit). Les autres affichent une image figée. Valeurs 0 à 4 (défaut : 4) |
| `?tex=256` | taille des textures de rétroviseur : 256, 384 (défaut) ou 512 |
| `?tourAtour=0` | met à jour tous les rétroviseurs à chaque image (par défaut : un par image, à tour de rôle) |
| `?figer=1` | repli : fige les rétroviseurs une fois les cyclistes arrêtés (après 5 s) |

Les paramètres se combinent : `?debug=1&retros=1&tourAtour=0`.

## Protocole de mesure des images par seconde (point d'arrêt du brief)

Lire le compteur pendant la recherche, en regardant les rétroviseurs de droite. Noter la valeur stable après 10 s.

| Essai | Adresse | Images par seconde |
|---|---|---|
| 0. Sans rétroviseur en direct | `?debug=1&retros=0` | à remplir |
| 1. Un rétroviseur, mis à jour à chaque image | `?debug=1&retros=1&tourAtour=0` | à remplir |
| 2. Quatre rétroviseurs, à tour de rôle (défaut) | `?debug=1` | à remplir |
| 3. Quatre rétroviseurs, tous à chaque image | `?debug=1&tourAtour=0` | à remplir |

Si l'essai 1 passe sous 72 : arrêter et signaler (point d'arrêt du brief). Pistes : `tex=256`, `figer=1`.
La moyenne des images par seconde de chaque passage est aussi enregistrée dans les mesures (colonne « i/s »).

## 1. Ce qui marche, ce qui ne marche pas

| Point | Résultat | Remarque |
|---|---|---|
| Entrée en VR, cabine visible | à remplir | |
| Effet de hauteur (yeux à 2,4 m) | à remplir | |
| Rétroviseurs lisibles | à remplir | Miroirs agrandis d'environ 30 % pour la lisibilité |
| Visée d'un cycliste dans un rétroviseur | à remplir | Tolérance : quelques pixels autour du point visé |
| Révélation (zones rouges, halo) | à remplir | |
| Bascule (fondu, place du cycliste) | à remplir | |
| Lisibilité des panneaux | à remplir | |
| Bouton « Quitter » | à remplir | Toujours visible, en bas à gauche |

Vérifié hors casque (navigateur de test, 04/12/2026) :
- page sans erreur, déroulé complet de l'accueil au panneau final ;
- calcul de visibilité pour chaque variante de position (fonction `__cab.verif()` dans la console) :
  - C1 : visible en direct, dans aucun rétroviseur ;
  - C2 : invisible en direct, visible dans le rétroviseur droit et/ou le grand-angle ;
  - C3 : invisible en direct et dans les 4 rétroviseurs, toujours dans une zone rouge.

## 2. Confort observé

| Personne | Déjà porté un casque ? | Signe de malaise | Moment | Remarque |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

Mesures appliquées : aucun déplacement sauf la bascule (fondu au noir de 0,3 s), camion immobile, habitacle fixe, cyclistes lents (arrêt en 5 s), bouton « Quitter ».

## 3. Temps passé

- Développement (session Claude, 04/12/2026) : environ une demi-journée, hors test sur casque.
- Test sur casque et corrections : à remplir.

## 4. Choix et hypothèses

- Camion porteur de 10 m, largeur 2,5 m, yeux à 2,4 m, bas des vitres latérales à 2,0 m (hypothèses).
- 4 surfaces de rétroviseur : gauche, droit, grand-angle droit, proximité au-dessus de la porte passager. Pas de rétroviseur avant : c'est ce qui laisse la zone devant la roue avant droite sans couverture. Réglages crédibles, pas réglementaires.
- Chaque rétroviseur est une caméra rendue dans une texture, image inversée gauche-droite. La caméra est fixe : l'image ne suit pas les mouvements de tête (sans effet en 3DoF).
- Visée dans un rétroviseur : le point visé sur le miroir donne un rayon depuis la caméra du miroir (méthode du brief).
- Zones rouges tracées à la main. Elles s'affichent à travers la cabine (sinon la zone de droite, cachée par la portière, resterait invisible).
- C3 arrive le long du camion pendant les 5 premières secondes : on peut le voir passer dans le grand-angle avant qu'il disparaisse. S'il est visé à ce moment, il compte comme trouvé, et le texte de la révélation s'adapte.
- Polices système (pas de Google Fonts) pour le hors ligne.
- Texte réglementaire : emplacement vide dans `textes.js` (`retenir.reglementaire`), à rédiger par Drivecase.

## 5. Risques identifiés

- **Performance des rétroviseurs** : non mesurée sur le G3. Voir le protocole ci-dessus.
- **Chiffre ONISR** (« 17 cyclistes tués en 2024 ») : repris du brief, non vérifié. À vérifier avant tout test client.
- **Hauteur réelle de la tête** : en 3DoF, la hauteur des yeux est imposée (2,4 m). Une personne grande ou petite voit la même chose.
- **Vibration** : absente sur le Pico G3 (test du 04/12/2026 sur « Mon vélo est-il prêt ? »).
