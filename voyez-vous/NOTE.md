# Note — démonstration VR « Le voyez-vous ? » sur Pico G3

Trame à compléter après le test sur casque.

## 1. Ce qui marche, ce qui ne marche pas

| Point | Résultat | Remarque |
|---|---|---|
| Entrée en VR, habitacle visible | oui | Test du 04/12/2026 |
| Lueurs (feu, catadioptres, gilet) nettes dans les deux yeux | oui | Sprites à taille angulaire fixe, comme le prototype |
| Phares fixés à la voiture quand on tourne la tête | à remplir | |
| Visée du cycliste au laser et réticule | oui, facile | Tolérance : 2,5° minimum, élargie de près |
| Boutons et interrupteurs des panneaux | à remplir | |
| Fluidité | oui | Pas de compteur affiché dans cette scène |
| Lisibilité des panneaux à 1,5 m | à remplir | |
| Bouton « Quitter » du tableau de bord | à remplir | |

## 2. Confort observé

Premier test (04/12/2026, 1 personne) : confort correct.

| Personne | Signe de malaise | Moment | Remarque |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |

Mesures appliquées : vitesse constante, ligne droite, habitacle fixe, trajet de 10 à 13 s, fondu au noir de 0,3 s au départ et à l'arrêt, bouton « Quitter ».

## 3. Temps passé

- Développement de la page (session Claude, 04/12/2026) : environ une demi-journée, hors test sur casque.
- Test sur casque et corrections : à remplir.

## 4. Estimation pour une version complète

| Lot | Estimation |
|---|---|
| Scénario de profil (croisement) | à estimer |
| Son (moteur) | à estimer |
| Hors ligne, mode kiosque | à estimer |

## 5. Risques identifiés

- **Distance de détection du cycliste sans équipement** : le prototype n'autorisait la détection qu'à moins de 34 m. Dans le casque, on le voyait plus tôt. Seuil recalé sur l'image rendue : 65 m (90 m avec gilet). À revérifier sur casque.

- **Mal des transports** : la scène avance, l'utilisateur est immobile. Mesures en place, efficacité non mesurée.
- **Distances simulées** : elles comparent les équipements entre eux. Ce ne sont pas des mesures réelles. Le panneau d'accueil le dit.
- **Polices** : chargées depuis Google Fonts. Sans réseau, police système de repli.
- **Vibration** : absente sur le Pico G3 (test de la démonstration vélo du 04/12/2026).
