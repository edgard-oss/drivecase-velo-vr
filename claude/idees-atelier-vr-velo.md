# Atelier vélo en réalité virtuelle — pistes de conception (v1, 04/12/2026)

Contexte : deux démonstrations WebXR fonctionnent sur Pico G3 (« Mon vélo est-il prêt ? », « Le voyez-vous ? »), développées via Claude Code et publiées sur GitHub Pages.
Chaque point est marqué **Fait**, **Hypothèse** ou **Recommandation**.

## 1. Règles de conception déduites des deux démonstrations

| Règle | Raison |
|---|---|
| Point de vue fixe ; la mécanique = tourner la tête | **Fait** : le Pico G3 est en 3DoF. Il suit la rotation de la tête, pas les déplacements. |
| L'utilisateur ne roule jamais | Évite le simulateur (Edukride, partenaire potentiel) et le mal des transports. |
| Pas de scène d'accident ; arrêt sur image à la place | Ton pédagogique, non anxiogène. |
| Valeur ajoutée = ce qu'un écran ne fait pas | Échelle réelle, vision à 360°, se mettre à la place d'un autre usager. |
| Scènes de 2 à 3 minutes | Débit en groupe ; confort. |
| Réutiliser les briques existantes | Habitacle, nuit, pointeur laser, panneaux 3D, textes. |

## 2. Pistes

| N° | Piste | Principe | Pourquoi en VR | Réutilisation | Effort (hypothèse) |
|---|---|---|---|---|---|
| A | Dans la cabine | Assis au poste d'un poids lourd à l'arrêt, avant de tourner à droite. Trouver les 3 cyclistes, à l'œil puis dans les rétroviseurs. Révélation des zones invisibles au sol. Bascule finale : vue du cycliste placé dans l'angle mort. | Hauteur de cabine, 360°, échelle. Changement de point de vue. | Habitacle de « Le voyez-vous ? » | Moyen : rétroviseurs = rendus secondaires, performance G3 à vérifier |
| B | La portière | Au volant d'une voiture garée. Un cycliste arrive. Regarder le rétroviseur puis par-dessus l'épaule avant d'ouvrir. Sinon : arrêt sur image et silhouette du cycliste. | La rotation de la tête est mesurable : on sait si l'utilisateur a regardé. | Habitacle | Faible |
| C | Le carrefour en maquette | Carrefour miniature posé sur une table virtuelle. Placer le cycliste (sas vélo, distance aux portières, position pour tourner). Puis passer au niveau du cycliste pour vérifier. | Vue de dessus et vue au sol dans la même scène. | Contenu du Carrefour des pièges | Moyen |
| D | Chasse aux pièges à 360° | Scène fixe d'une rue. Trouver 8 dangers pour un cycliste en temps limité, y compris derrière soi. | Regarder derrière soi, impossible sur une fresque. | Logique Scanrisk (P9880) | Faible avec une photo 360° ; moyen en 3D |
| E | Estimez la vitesse | Automobiliste arrêté au stop. Des cyclistes arrivent : vélo classique, VAE, speed bike. Décider « je passe » ou « j'attends ». Révélation du point d'arrivée. | Perception de la vitesse et de la distance à l'échelle réelle. | Scène de route | Moyen |

### Pistes écartées
- Toute scène où l'utilisateur pédale ou roule : simulateur (recouvrement Edukride) et malaise.
- Le dépassement vécu par le cycliste : suppose un cycliste en mouvement.
- Un quiz de panneaux en VR : aucun apport par rapport à un écran.

## 3. Données et points à sourcer
- **Fait** : 17 cyclistes tués contre un poids lourd en 2024, sur 132 tués contre un antagoniste (ONISR ; voir « claude/options-direction-velo.md »). Appuie la piste A.
- **Hypothèse à sourcer** : les autres usagers sous-estiment la vitesse d'un VAE (piste E). Ne pas l'affirmer sans étude.
- **À vérifier sur Légifrance** : ouverture de portière dangereuse (art. R. 417-7, piste B) ; signalisation d'angle mort des poids lourds (piste A).

## 4. Format d'atelier retenu : « Changer de place » (concept v1, 04/12/2026)

Remplace la première version de ce paragraphe.

### 4.1. Décisions d'Edgard (04/12)
- Concept « Changer de place » retenu : plusieurs scènes enchaînent les points de vue.
- Modèle économique du casque et vente de contenu : déjà validés. Hors sujet ici.
- Retours internes sur les 2 démonstrations : tous favorables.
- Reprise du projet par la cheffe de produit au départ d'Edgard.

### 4.2. Promesse
Fil rouge : **« Qui voit qui ? »**
L'utilisateur occupe tour à tour la place de chaque usager. Il découvre ce que l'autre ne peut pas voir. Il termine à la place du cycliste et applique ce qu'il a appris.

### 4.3. Règles communes à toutes les scènes
- Point de vue fixe. L'utilisateur tourne la tête, il ne se déplace pas (Pico G3 en 3DoF).
- L'utilisateur ne conduit pas et ne pédale pas. Les véhicules sont à l'arrêt, ou l'utilisateur observe. Condition du non-recouvrement avec Edukride.
- Aucun choc. Arrêt sur image et silhouette à la place.
- Même déroulé dans chaque scène :
  1. **Consigne** (15 s).
  2. **Essai 1 — le réflexe.** L'utilisateur agit comme d'habitude.
  3. **Révélation.** Ce qu'il n'a pas vu apparaît.
  4. **Essai 2 — la règle.** Il recommence en appliquant la règle.
  5. **À retenir.** Une règle, une source.
- Durée : 2 à 3 minutes par scène.
- Chaque scène enregistre ses mesures (voir § 4.6).

### 4.4. Les 4 scènes

| N° | Place | Scène | Ce que l'utilisateur fait | Révélation | À retenir | État |
|---|---|---|---|---|---|---|
| 1 | Automobiliste | « Le voyez-vous ? » | De nuit, il vise le cycliste dès qu'il le voit. Il l'équipe, puis recommence. | Distance de détection avec et sans équipement. | Équipements obligatoires de visibilité. | Démonstration VR faite |
| 2 | Chauffeur de poids lourd | « Dans la cabine » | Arrêté au feu, prêt à tourner à droite. Il cherche 3 cyclistes, à l'œil puis dans les rétroviseurs. | Zones invisibles colorées au sol. Un cycliste reste caché. | Le chauffeur ne voit pas tout, même avec ses rétroviseurs. | À développer |
| 3 | Automobiliste garé | « La portière » | Il doit sortir de la voiture. Un cycliste arrive par l'arrière. | Arrêt sur image : la portière s'ouvre devant le cycliste. | Rétroviseur, puis coup d'œil par-dessus l'épaule, avant d'ouvrir. | À développer |
| 4 | Cycliste | « À vous de vous placer » | Arrêté au feu rouge, à vélo, près d'un poids lourd. Il choisit sa place au laser : à droite du camion, derrière, devant dans le sas vélo. | Vue depuis la cabine : le chauffeur le voit-il ? | Si je ne vois pas le chauffeur, il ne me voit pas. Je me place devant ou derrière. | À développer |

- **Logique de l'ordre** : les scènes 1 à 3 montrent ce que l'autre ne voit pas. La scène 4 demande de l'appliquer à sa propre place. La scène 4 réutilise la scène 2 : même carrefour, même camion.
- **Module complémentaire** : « Mon vélo est-il prêt ? » (démonstration VR faite). Hors du fil rouge, utile en préparation ou sur un stand.
- **Fait** : 17 cyclistes tués contre un poids lourd en 2024, sur 132 cyclistes tués contre un antagoniste (ONISR ; voir « claude/options-direction-velo.md »). Appuie les scènes 2 et 4.
- **À sourcer** : un chiffre officiel sur les collisions par ouverture de portière (scène 3). Sans source, ne pas en citer.
- **À vérifier sur Légifrance** : art. R. 417-7 du Code de la route (ouverture de portière) ; obligation de signalisation des angles morts des poids lourds ; règles du sas vélo.

### 4.5. Formats d'animation

#### Groupe d'environ 20 personnes (45 à 60 min)
| Temps | Étape | Matériel |
|---|---|---|
| 5 min | Accueil. Quiz « avant » (6 questions). | Quiz papier ou en ligne |
| 4 × 10 min | Par scène : le groupe vote sa prédiction (« Combien de cyclistes le chauffeur voit-il ? »). Un volontaire joue. Le groupe suit sur l'écran. L'animateur débriefe. | 1 casque, diffusion sur écran, cartes de vote A/B/C |
| 5 min | Quiz « après » (les mêmes 6 questions). Remise des fiches savoirs. | Quiz, fiches |

- Le groupe ne doit pas souffler la réponse au joueur. Il vote **avant** de regarder.
- **Hypothèse** : la diffusion du casque vers un écran fonctionne. Pico annonce un module de diffusion (« Streaming ») dans sa suite professionnelle. Non testé sur nos démonstrations.

#### Stand grand public
- 1 scène par passage, 2 à 3 minutes. Recommandation : scène 4, la plus complète (elle intègre la révélation de la scène 2).
- Le public qui attend regarde l'écran.

#### Contenu du pack (logique P9860)
- Contenu VR (4 scènes + module « Mon vélo est-il prêt ? »).
- Script animateur, scène par scène : questions de vote, débrief, erreurs fréquentes.
- Quiz avant et après (6 questions). Il sert aussi à mesurer l'apprentissage (§ 4.6).
- Fiches savoirs : visibilité, angle mort, portière, placement au feu.
- Cartes de vote.

### 4.6. Mesure de la valeur pédagogique

Cadre : les 4 niveaux de Kirkpatrick (modèle courant d'évaluation des formations).

| Niveau | Question | Mesure | Statut |
|---|---|---|---|
| 1. Réaction | Ont-ils aimé ? | 3 questions de satisfaction | Favorable en interne. Biais : collègues, sujet connu. |
| 2. Apprentissage | Savent-ils plus ? | Quiz avant et après, mêmes 6 questions | À faire |
| 3. Comportement (dans la scène) | Font-ils mieux au 2e essai ? | Mesures automatiques ci-dessous | À développer |
| 3 bis. Rétention | S'en souviennent-ils ? | 3 questions à J+30, chez un client pilote | Optionnel |

Mesures automatiques par scène (anonymes, stockées dans le casque, exportables) :
- Scène 1 : distance de détection, essai 1 et essai 2.
- Scène 2 : nombre de cyclistes trouvés ; regard vers chaque rétroviseur (oui/non).
- Scène 3 : regard par-dessus l'épaule avant l'ouverture (oui/non), essai 1 et essai 2. Le 3DoF suffit : la rotation de la tête est suivie.
- Scène 4 : place choisie au 1er choix.

**Recommandation** : fixer les seuils de réussite **avant** le test. Exemple (hypothèse) : 70 % des testeurs choisissent une place sûre dans la scène 4 ; le score au quiz progresse d'au moins 2 questions sur 6.

**Limites** :
- Avec 5 à 20 testeurs, on obtient des indications, pas une preuve statistique.
- La scène mesure un comportement dans le casque, pas sur la route.
- Pour savoir si la VR fait mieux que l'écran, il faut comparer : une moitié des testeurs sur casque, l'autre sur écran.

**Argument commercial** : le quiz avant et après donne au client un indicateur d'action. Utile pour un DUERP ou un bilan de campagne. Hypothèse à valider avec les commerciaux.

### 4.7. Fonctionnement sans réseau

| Option | Principe | Effort | Risque |
|---|---|---|---|
| 1. Application web installée (PWA) | La page s'installe sur le casque et garde ses fichiers en cache. | Faible | Cache incomplet si la liste des fichiers est mal faite. Non testé sur G3. |
| 2. Petit serveur local | Un ordinateur ou un routeur sert la page en Wi-Fi local. | Moyen | WebXR exige une connexion sécurisée (HTTPS) : certificat à gérer. Matériel en plus. |
| 3. Application native | Réécriture en application installée (fichier APK). | Fort | Plus de développement web : fin du cycle rapide avec Claude Code. |

- **Fait** : Pico prend en charge les applications web installables (PWA). Le portail WebXR heyVR est publié sur le magasin Pico sous cette forme.
- **Fait** : un développeur signale qu'une application WebXR en PWA sur Pico 4 ne gardait pas tous ses fichiers en cache. Solution : lister chaque fichier à précharger.
- **Recommandation** : tester l'option 1 sur une démonstration existante (estimation : 1 jour). Garder l'option 2 en repli.

### 4.8. Plan de développement
| Ordre | Tâche | Effort (hypothèse) |
|---|---|---|
| 0 | Test hors ligne (PWA) sur « Mon vélo est-il prêt ? » | 1 j |
| 1 | Scène 2 « Dans la cabine » | 3 à 4 j (rétroviseurs : performance à vérifier) |
| 2 | Scène 4 « À vous de vous placer » (réutilise le décor de la scène 2) | 2 j |
| 3 | Scène 3 « La portière » | 2 à 3 j |
| 4 | Enchaînement des scènes, menu animateur, mesures, export | 2 j |
| 5 | Test : 5 à 10 personnes extérieures, quiz avant/après | 1 j |

### 4.9. Passation à la cheffe de produit
- Avant le 9/12 : lui donner l'accès au compte GitHub et au dépôt.
- Lui remettre ce document, les 2 briefs VR et l'adresse des démonstrations.
- Méthode : un brief par scène, collé dans Claude Code ; test dans le casque ; correction.

### 4.10. Questions ouvertes
1. Le quiz avant/après : papier ou sur le téléphone des participants ?
2. Combien de casques par pack ? Un seul limite le format groupe à des volontaires.
3. Qui valide le contenu réglementaire (Légifrance) avant le test client ?

## 5. Angles morts
1. Les démonstrations prouvent la faisabilité technique sur 1 casque. Elles ne prouvent ni la valeur pédagogique, ni le confort, ni l'intention d'achat. Le test à 5 personnes prévu dans les briefs reste le juge.
2. Débit : 20 personnes × 3 minutes = 60 minutes de casque, hors mise en place. Le format groupe dépend de la projection.
3. Prix : casque inclus ou non. La réponse change le prix et la cible (1 000 à 1 500 € HT). À chiffrer sur devis.
4. Hors ligne : une page web exige du réseau sur place. Hors périmètre des démonstrations, bloquant pour un produit.
5. Continuité : départ d'Edgard le 9/12. Qui maintient le code et le dépôt GitHub ?
6. Cadrage : le projet exclut le développement industriel et vise fin janvier. Un atelier VR est un autre produit, avec un autre calendrier. Décision du 29/10 : exploration sans budget.
7. Edukride : les pistes A, B et E placent l'utilisateur dans un véhicule. Elles restent acceptables tant qu'il ne conduit pas.

## 6. Recommandation
1. Faire passer le test à 5 personnes sur les deux démonstrations avant tout nouveau développement.
2. Prototyper ensuite la piste A : plus forte sur les collisions, idéale en 3DoF, réutilise l'habitacle.
3. Ajouter la piste B : effort faible, élargit la cible entreprise à tous les salariés automobilistes.
4. Faire trancher par la direction : atelier VR = produit séparé ou module du pack.
