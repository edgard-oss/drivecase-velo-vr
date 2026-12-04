# Note — démonstration VR « Mon vélo est-il prêt ? » sur Pico G3

Trame à compléter après le test sur casque. Les parties « à remplir » ne sont pas connues à ce jour.

## 1. Ce qui marche, ce qui ne marche pas

| Point | Résultat | Remarque |
|---|---|---|
| Bouton « Entrer en VR » ouvre l'immersion | oui | Test du 04/12/2026 |
| Espace de référence obtenu (`local-floor` ou `local`) | à remplir | Visible dans la console du navigateur |
| La télécommande pointe (laser visible) | oui | |
| La gâchette déclenche les gestes | oui | |
| Gâchette analogique (course progressive) | à remplir | |
| Pavé tactile : rotation du vélo | oui | |
| Vibration | non | La télécommande du G3 ne la gère pas, ou le navigateur ne la transmet pas |
| Images par seconde (compteur du pupitre) | compteur affiché | Valeur relevée : à remplir. Cible : 72 |
| Lisibilité des panneaux | oui | |
| Hauteur du vélo et du pupitre (assis, debout) | non, puis corrigé | Vélo trop bas et trop proche : ajout d'un socle réglé sur la hauteur des yeux, vélo à 1,7 m, pupitre remonté. À retester |

## 2. Temps passé

- Développement de la page (session Claude, 04/12/2026) : environ une demi-journée, hors test sur casque.
- Test sur casque et corrections : à remplir.

## 3. Estimation pour une version complète

Hypothèses à confirmer après le test :

| Lot | Estimation |
|---|---|
| 13 points de contrôle restants (gestes et textes) | à estimer |
| Mode défi complet | à estimer |
| Fonctionnement hors ligne (application installée ou page en cache) | à estimer |
| Mode kiosque et gestion de plusieurs casques | à estimer |

## 4. Risques identifiés

- **Vibration absente** : le retour « ferme » ou « mou » du pneu passe seulement par l'image et le texte.
- **3DoF** : pas de déplacement autour du vélo, pas de main proche de la pièce. Le geste reste un pointage au laser. Le gain sur la tablette peut être faible.
- **Navigateur du Pico G3** : WebXR, gâchette et pavé tactile fonctionnent (test du 04/12/2026). Une mise à jour du navigateur peut changer ce comportement.
- **Hors ligne** : une page web demande une connexion. Une version salon ou intervention devra fonctionner sans réseau.
- **Hébergement** : GitHub Pages sur dépôt privé est payant.

## 5. Résultats du test utilisateurs (§ 9 du brief)

| Personne | Déjà porté un casque ? | Prise en main (s) | Gestes ratés | Textes non compris | Malaise | Préfère casque ou tablette ? |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |
