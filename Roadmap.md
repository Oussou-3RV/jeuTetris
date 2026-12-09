# Roadmap – Projet Tetris

Équipe : Ousmane Balde, Yacine Doudou
Stack : TypeScript, Phaser 3, Vite, Node.js + Express, SQLite (`node:sqlite`), Vitest, Git/GitHub

**Comment utiliser ce fichier** : on coche `[x]` chaque tâche terminée. On avance une étape à la fois, et on ne passe à la suivante que quand le critère « Terminé quand » est rempli. Ce fichier est lui-même versionné dans Git : on le met à jour dans nos commits.

---

## L'idée directrice (à retenir)

On sépare le projet en deux mondes :

1. **La logique du jeu** (grille, pièces, collisions, lignes, score, niveaux) en TypeScript pur, sans Phaser. Elle ne sait pas dessiner.
2. **L'affichage** (Phaser) qui lit l'état de la logique et le dessine.

**Pourquoi ?** Une logique pure se teste facilement avec des tests unitaires (pas besoin de navigateur ni d'écran). C'est là que se trouvent presque toutes les règles de la proposition, donc c'est là qu'on met presque tous nos tests. Phaser devient une « couche mince » par-dessus.

Structure visée du dépôt :

```
tetris/
├─ package.json            (workspaces npm)
├─ roadmap.md
├─ README.md
├─ .github/workflows/ci.yml
├─ client/                 (Vite + Phaser + TypeScript)
│  └─ src/
│     ├─ game/             (logique pure, testée)
│     ├─ scenes/           (Phaser : Menu, Jeu, Pause, FinDePartie, Tableau)
│     └─ api/              (appels au serveur)
└─ server/                 (Express + SQLite)
   └─ src/
```

---

## Étape 0 – Préparer son poste

**Pourquoi** : éviter de perdre du temps plus tard avec des erreurs d'environnement.

- [x] Lire la proposition de projet (PDF) et comprendre les règles
- [x] Installer / vérifier **Node.js** (version LTS actuelle, 24 ou plus) : `node -v`
- [ ] Vérifier que `node:sqlite` existe : `node -e "require('node:sqlite'); console.log('ok')"`
- [x] Installer / vérifier **Git** : `git --version`
- [x] Avoir un éditeur (VS Code) et un compte GitHub
- [x] Configurer Git (nom + courriel) : `git config --global user.name "..."` et `user.email "..."`

**Terminé quand** : les 3 commandes de vérification répondent sans erreur.

---

## Étape 1 – GitHub : le dépôt et la façon de travailler à deux

**Pourquoi** : GitHub est la source de vérité du code. Si on met en place de bonnes habitudes dès le début (branches, pull requests), on évite les conflits et on garde un historique propre, utile pour le cours de génie logiciel.

- [x] Créer le dépôt `tetris` sur GitHub (avec `.gitignore` Node et licence au choix)
- [ ] Ajouter l'autre coéquipier comme collaborateur (Settings > Collaborators)
- [x] Cloner le dépôt sur l'ordinateur
- [ ] Écrire un premier `README.md` (description du projet, comment lancer)
- [x] Décider de nos règles de travail :
  - `main` = toujours stable, on n'y pousse jamais directement
  - une branche par tâche : `feature/grille`, `feature/score`, etc.
  - on fusionne par **Pull Request** relue par l'autre personne
  - messages de commit courts et clairs (ex. `feat: ajoute la détection de collision`)
- [x] Activer la protection de `main` (exiger une PR) – Settings > Branches
- [ ] Créer des **Issues** à partir de ce roadmap (une par étape) et un petit tableau Projects (À faire / En cours / Terminé)

**Terminé quand** : les deux coéquipiers ont cloné le dépôt, et un premier commit passe par une branche + une PR.

---

## Étape 2 – Squelette du projet (TypeScript, Vite, Vitest)

**Pourquoi** : Vite compile le TypeScript et sert le jeu en développement ; Vitest est l'outil de tests qui s'intègre naturellement à Vite (même configuration, très rapide).

- [x] Initialiser `package.json` à la racine avec les **workspaces** (`client` pour l'instant, `server` s'ajoutera à l'étape 6)
- [x] Créer le projet `client` avec Vite (gabarit `vanilla-ts`)
- [x] Installer Phaser 3 dans `client` (Phaser 3.90)
- [x] Installer **Vitest** dans `client` et écrire **un tout premier test bidon** (ex. `1 + 1 = 2`) pour valider la chaîne
- [x] Configurer `tsconfig.json` en mode strict
- [x] Ajouter les scripts : `dev`, `build`, `test`
- [ ] (Optionnel) ESLint + Prettier pour un code uniforme entre nous deux
- [x] Vérifier que `npm run dev` affiche une page et que `npm test` passe

**Terminé quand** : la page de départ s'affiche et le test bidon passe.

---

## Étape 3 – Intégration continue (GitHub Actions)

**Pourquoi** : à chaque push / PR, GitHub lance automatiquement les tests. Personne ne peut fusionner du code qui casse les tests sans que ça se voie.

- [x] Créer `.github/workflows/ci.yml` (installer, build, lancer les tests)
- [x] Vérifier qu'une PR affiche la coche verte ✅ (ou la croix rouge ❌)
- [x] Exiger que la CI passe avant de fusionner (protection de `main`)

**Terminé quand** : une PR déclenche la CI et elle passe au vert.

---

## Étape 4 – La logique du jeu (TDD, le cœur du projet)

**Pourquoi** : c'est le plus gros du travail et le plus important à tester. On utilise le **TDD** : on écrit d'abord un test qui échoue (rouge), puis le code minimal pour le faire passer (vert), puis on nettoie (refactor). Chaque règle de la section 1.1 de la proposition devient un ou plusieurs tests.

Dossier : `client/src/game/` — **aucun import de Phaser ici**.

### 4.1 Les pièces (tétrominos)
- [x] Définir les 7 pièces (I, O, T, S, Z, J, L) et leurs formes
- [x] Fonction de rotation (sens horaire)
- [x] Tests : chaque pièce a 4 carrés, 4 rotations ramènent à la forme de départ, la pièce O ne change pas

### 4.2 La grille (10 × 20)
- [x] Créer une grille vide de 10 colonnes × 20 lignes
- [x] Fonction « est-ce que cette pièce, à cette position, entre en collision ? » (mur gauche/droit, fond, blocs déjà posés)
- [x] Fonction pour **figer** une pièce dans la grille
- [x] Tests : collisions sur chaque bord, collision avec un bloc, grille vide au départ

### 4.3 Déplacements
- [x] Gauche / droite (refusés si collision)
- [x] Rotation (refusée ou ajustée simplement si collision)
- [x] Chute d'un rang (soft drop) et **chute instantanée** (hard drop)
- [x] Tests : un déplacement bloqué ne change rien, le hard drop s'arrête sur le fond ou sur une pile

### 4.4 Verrouillage et apparition des pièces
- [x] Quand la pièce ne peut plus descendre : elle se fige, une nouvelle apparaît en haut
- [x] Génération **aléatoire** des pièces, avec un générateur aléatoire **injectable** (pour pouvoir le contrôler dans les tests)
- [x] La « prochaine pièce » est toujours connue à l'avance
- [x] Tests : la prochaine pièce devient la pièce courante, avec un générateur fixé le résultat est prévisible

### 4.5 Lignes complètes
- [x] Détecter les lignes pleines
- [x] Les supprimer et faire descendre les blocs du dessus
- [x] Tests : 1, 2, 3 et 4 lignes à la fois, lignes non adjacentes, rien ne se passe si aucune ligne n'est pleine

### 4.6 Score et niveaux
- [x] Points : 1 ligne = 100, 2 = 300, 3 = 500, 4 = 800, **multipliés par le niveau**
- [x] Niveau = monte de 1 toutes les 10 lignes éliminées
- [x] Vitesse de chute qui augmente avec le niveau
- [x] Tests : chaque barème, le passage au niveau 2 à 10 lignes, le multiplicateur de niveau

### 4.7 Fin de partie
- [x] Fin quand une nouvelle pièce ne peut pas apparaître (collision à l'apparition)
- [x] Tests : pile qui atteint le haut → fin de partie

### 4.8 La classe `Game` (le chef d'orchestre)
- [x] Regrouper le tout : état du jeu, `tick()` (un pas de temps), commandes du joueur, pause
- [x] Tests d'une partie complète simulée avec un générateur aléatoire fixé

**Terminé quand** : toutes les règles de la section 1.1 sont couvertes par des tests unitaires qui passent, sans avoir ouvert un navigateur.

---

## Étape 5 – L'interface avec Phaser

**Pourquoi** : maintenant que la logique est fiable, on la branche à l'écran. Phaser s'occupe de la boucle de jeu, du clavier, des sons et des scènes.

- [x] Configurer Phaser (taille du canvas, scènes)
- [x] **Scène Menu principal** : saisie d'un pseudo, boutons Jouer / Tableau d'honneur / Quitter (le tableau reste vide jusqu'à l'étape 7)
- [x] **Scène Jeu** : dessiner la grille et la pièce courante à partir de l'état de `Game`
- [x] Brancher le clavier : gauche, droite, rotation, accélérer, chute instantanée, pause
- [x] Boucle de chute liée au niveau (la vitesse change avec le niveau)
- [x] Affichage : prochaine pièce, score, niveau, lignes éliminées
- [x] **Scène Pause** : reprendre / recommencer / retour au menu
- [x] **Scène Fin de partie** : score final, rejouer / menu (le **rang** sera ajouté à l'étape 7, avec le serveur)
- [x] **Sons** : rotation, ligne complétée, fin de partie + bouton muet
- [x] Tests unitaires des petites fonctions utilitaires de l'interface (ex. conversion case de grille → pixels, validation du pseudo)

**Terminé quand** : on peut jouer une partie complète du début à la fin dans le navigateur (sans serveur).

### 5b – Bouton pause cliquable et nouveau design
- [x] Boutons **pause** (puis lecture) et **son** cliquables dans le panneau de jeu, avec la touche écrite dessous (P et M)
- [x] La pause ne cache que la grille : le panneau reste visible pour reprendre avec le bouton
- [x] Nouvelle police (Bricolage Grotesque), blocs en relief, titre du menu fait de blocs qui tombent (une fois par visite, désactivé si le système demande de réduire les animations)
- [x] Boutons carrés : un bouton principal plein, les autres avec contour, trois états (repos, survol, appui)
- [x] Champ de pseudo avec curseur et texte d'exemple, tableau d'honneur avec les 10 places prêtes
- [x] Tests : `shade()`, lettres du titre, géométrie des icônes. Captures d'écran dans `docs/captures/`

---

## Étape 6 – Le serveur (Express + SQLite)

**Pourquoi** : le tableau d'honneur doit être partagé entre tous les joueurs, donc les scores sont stockés côté serveur dans un fichier SQLite.

- [x] Créer le projet `server` (TypeScript + Express)
- [x] Créer la base SQLite et la table `scores` (id, pseudo, score, niveau, lignes, date)
- [x] Route `POST /api/scores` : enregistrer un score
- [x] Route `GET /api/scores` : renvoyer les 10 meilleurs
- [x] **Validation** des entrées (pseudo non vide et de longueur limitée, score entier positif et raisonnable) – on ne fait pas confiance au client
- [x] Gérer le CORS (client Vite et serveur sur deux ports en développement)
- [x] Tests unitaires de la couche base de données (avec une base SQLite **en mémoire**)
- [x] Tests des routes avec **Supertest** (cas normal, entrées invalides, classement trié, limite de 10)

**Terminé quand** : le serveur démarre et tous ses tests passent.

---

## Étape 7 – Brancher le client au serveur

- [x] Module `api/` dans le client : `envoyerScore()` et `obtenirClassement()`
- [x] Scène Fin de partie : envoyer le score et afficher le rang obtenu
- [x] Scène Tableau d'honneur : afficher les 10 meilleurs scores
- [x] Gérer le cas où le serveur est inaccessible (message clair, le jeu reste jouable)
- [x] Tests avec un faux `fetch` (mock) pour le module `api/`
- [x] Configurer le proxy Vite pour éviter les soucis de CORS en développement

**Terminé quand** : un score joué apparaît dans le tableau d'honneur, même après un redémarrage du serveur.

---

## Étape 8 – Finitions et livraison

- [ ] Parcours manuel complet de tous les écrans (liste de vérification) : la liste est prête dans `docs/checklist-verification.md`, **à cocher par vous deux dans un vrai navigateur**
- [x] Vérifier la couverture des tests (`vitest --coverage`) et combler les trous importants
- [x] Corriger les bogues trouvés (une Issue par bogue)
- [x] Mettre à jour le `README.md` (installation, lancement, tests, captures d'écran)
- [x] Nettoyer le code (doublon de test supprimé, logo Vite remplacé par une icône monochrome, fichier inutilisé retiré)
- [ ] Nettoyer les branches fusionnées sur GitHub (à faire de votre côté)
- [ ] Créer une **release / tag** GitHub de la version à remettre
- [ ] (Optionnel) Déploiement en ligne : non fait, la marche à suivre est dans le `README.md`

**Terminé quand** : un nouveau clone du dépôt se lance en suivant seulement le README, et la CI est verte.

---

## Étape 9 – Mode deux joueurs en ligne (note du prof, phase 2)

La note de la phase 2 demande de présenter l'aspect multijoueur. Deux joueurs, chacun sur son ordinateur, jouent en même temps.

- [x] Graine partagée : les deux joueurs reçoivent les mêmes pièces dans le même ordre (`createSeededGenerator`)
- [x] Lignes grises : 2 lignes éliminées = 1 ligne envoyée, 3 = 2, 4 = 4 (`garbageForLines`, `addGarbageRows`, `Game.receiveGarbage`)
- [x] Serveur : WebSocket (`ws`) sur le même serveur Express, parties créées avec un code de 4 lettres (`server/src/rooms.ts`, `websocket.ts`, `protocol.ts`)
- [x] Client : `OnlineClient` (connexion), `VersusMatch` (relie la partie locale à l'adversaire), écrans `LobbyScene` et `OnlineGameScene`
- [x] Bouton « Deux joueurs en ligne » dans le menu
- [x] Si un joueur quitte ou perd la connexion, l'autre gagne
- [x] Tests : protocole, parties, vrai WebSocket côté serveur ; connexion, protocole et match côté client
- [ ] Essai à deux vrais ordinateurs (même Wi-Fi) avant la présentation

**Terminé quand** : deux navigateurs jouent l'un contre l'autre, s'envoient des lignes grises, et la victoire s'affiche.

---

## Questions ouvertes (à régler ensemble)

- Dates de remise des prochaines phases du cours : à confirmer pour ajuster le rythme
- Le bouton **Quitter** dans un jeu web : pour l'instant il ouvre un écran « Merci d'avoir joué » (un site ne peut pas fermer l'onglet). À valider ensemble
- Génération des pièces (pour l'instant purement aléatoire, facile à changer) : purement aléatoire, ou « sac de 7 » (chaque pièce une fois avant de recommencer) ? La proposition dit « ordre aléatoire »
- Courbe de vitesse : choisie à l'étape 4.6 (1000 ms au niveau 1, 80 ms de moins par niveau, minimum 100 ms) — à valider ensemble
- Qui fait quoi entre nous deux (voir tableau ci-dessous)

## Répartition (à remplir)

| Étape | Responsable | Statut |
|-------|-------------|--------|
| 1 – GitHub | | Terminé |
| 2 – Squelette | | Terminé |
| 3 – CI | | Terminé |
| 4 – Logique | | Terminé |
| 5 – Phaser | | Terminé |
| 6 – Serveur | | Terminé |
| 7 – Intégration | | Terminé |
| 8 – Finitions | | Presque terminé (reste : parcours manuel, release) |
| 9 – Deux joueurs en ligne | | Terminé (reste : essai sur deux ordinateurs) |

## Journal d'avancement

- 2026-11-18 : lecture de la proposition, création du roadmap.
- 2026-11-18 à 2026-12-01 : étapes 1 à 4.5 faites (GitHub, squelette, CI, pièces, grille, déplacements, apparition, lignes complètes). Les tests sont ensuite déplacés dans `client/tests/game/`.
- 2026-12-01 : étapes 4.6 à 4.8 faites (score et niveaux, fin de partie, classe `Game`), branche `feature/score-fin-partie-game`. 146 tests passent. Ajout du guide `docs/guide-du-code.md`. **La logique du jeu est terminée** ; prochaine étape : l'interface Phaser (étape 5).
- 2026-12-01 : étape 5 faite (interface Phaser), branche `feature/interface-phaser`. Menu avec pseudo, écran de jeu (grille, pièce fantôme, prochaine pièce, score, niveau, lignes), pause, fin de partie, tableau d'honneur (vide pour l'instant), écran d'au revoir, sons et bouton muet. 210 tests passent. **À faire de ton côté : `npm install` (Phaser est nouveau), puis `npm run dev` pour essayer le jeu.** Prochaine étape : le serveur (étape 6).
- 2026-12-01 : étape 5b faite (branche `feature/pause-design`). Boutons pause et son cliquables, nouveau design monochrome (police Bricolage Grotesque, blocs en relief, titre en blocs, boutons carrés). 228 tests passent. **À faire de ton côté : `npm install` (nouvelle police), puis `npm run dev`.**
- 2026-12-07 : étape 6 faite (serveur Express + SQLite), branche `feature/serveur`. Nouveau dossier `server/` : base SQLite (`node:sqlite`, fichier `server/data/tetris.db`), routes `POST /api/scores` et `GET /api/scores` (top 10), validation stricte, CORS. 68 tests serveur passent (validation, base en mémoire, routes avec Supertest). **À faire de ton côté : `npm install` (nouvelles dépendances du serveur), puis `npm run dev:server` pour le lancer.**
- 2026-12-07 : étapes 7 et 8 faites. Le client envoie le score et affiche le rang, le tableau d'honneur lit le classement du serveur, messages clairs et bouton « Réessayer » si le serveur est éteint (module `client/src/api/`, proxy Vite). Couverture mesurée (`npm run coverage`) : logique du jeu et API à 100 %, client 78 %, serveur 96 %. README, liste de vérification manuelle. 347 tests passent (278 client + 69 serveur), `npm ci`, build et tests vérifiés sur une copie propre. **Reste à faire de votre côté : cocher la liste de vérification dans un vrai navigateur, créer la release.**
- 2026-12-07 : étape 9 faite (branche `feature/deux-joueurs`). Mode deux joueurs en ligne : WebSocket, code de partie à 4 lettres, mêmes pièces pour les deux, lignes grises envoyées à l'adversaire, victoire si l'autre perd ou quitte. 508 tests passent (380 client + 128 serveur) ; test de bout en bout avec un vrai serveur et deux clients. **À faire de ton côté : `npm install` (nouvelle dépendance `ws`), puis essayer à deux (voir README, « Jouer à deux »).**
