# Guide du code – Tetris

Ce guide explique comment le projet est construit, fichier par fichier, et pourquoi on a fait ces choix. Il est mis à jour à chaque étape. Pour l'avancement, voir `Roadmap.md`.

## 1. L'idée générale

Le projet est séparé en deux mondes :

- **La logique du jeu** (`client/src/game/`) : les règles de Tetris en TypeScript pur. Elle ne dessine rien et ne connaît pas Phaser.
- **L'affichage** (Phaser, dans `client/src/scenes/` et `client/src/ui/`) : il lit l'état de la logique et le dessine.

**Pourquoi ?** La logique pure se teste sans navigateur. Presque toutes les règles de la proposition de projet sont donc couvertes par des tests unitaires. L'affichage reste une couche mince par-dessus.

Deux habitudes reviennent partout dans le code :

- **Rien n'est modifié sur place.** Une fonction qui « déplace » une pièce retourne une nouvelle pièce. Ça évite les bogues où un changement en cache un autre, et ça rend les tests simples.
- **L'aléatoire est injecté.** Le hasard vient d'un « générateur » qu'on passe en paramètre. En vrai jeu il est aléatoire, dans les tests on lui donne une suite fixe.

## 2. Carte des fichiers

| Fichier | Rôle |
|---|---|
| `src/game/pieces.ts` | Les 7 pièces (matrices de 0 et de 1) et la rotation |
| `src/game/grid.ts` | La grille 10 × 20, la détection de collision, le verrouillage d'une pièce |
| `src/game/movement.ts` | Gauche, droite, rotation, descente, chute instantanée |
| `src/game/spawn.ts` | Le générateur de pièces et l'apparition en haut de la grille |
| `src/game/lines.ts` | Trouver et supprimer les lignes complètes |
| `src/game/state.ts` | L'état d'une partie et le passage à la pièce suivante |
| `src/game/scoring.ts` | Points, niveaux et vitesse de chute |
| `src/game/game.ts` | La classe `Game` : le chef d'orchestre que l'interface utilisera |
| `src/main.ts` | Démarre Phaser et déclare les écrans |
| `server/` | Le serveur Express + SQLite (voir la section 3c) |
| `src/scenes/*.ts` | Les écrans : menu, jeu, fin de partie, tableau d'honneur, au revoir |
| `src/ui/*.ts` | Les petits morceaux de l'interface (touches, pseudo, mise en page, couleurs, blocs, icônes, sons, boutons) |
| `tests/game/*.test.ts` | Les tests de la logique, un fichier par module |
| `tests/ui/*.test.ts` | Les tests des utilitaires de l'interface |
| `tests/game/helpers.ts` | Un générateur de pièces prévisible pour les tests |

## 3. Les modules un par un

### pieces.ts
- Une pièce est une **matrice** (`number[][]`) : `1` = carré plein, `0` = vide. Les pièces `T`, `S`, `Z`, `J`, `L` sont en 3×3, `I` en 4×4 et `O` en 2×2.
- `getShape(type)` retourne une **copie** de la forme, pour que personne ne modifie la définition d'origine.
- `rotate(shape)` tourne de 90° vers la droite avec la formule `nouvelle[ligne][colonne] = ancienne[n - 1 - colonne][ligne]`.

### grid.ts
- Une case contient `null` (vide) ou le **type** de la pièce qui l'occupe (on garde le type pour pouvoir colorer les blocs plus tard).
- La position d'une pièce `(row, col)` est celle du **coin supérieur gauche de sa matrice**. Une case de matrice à `[r][c]` qui vaut 1 occupe `[row + r][col + c]` dans la grille.
- `collides(grid, shape, row, col)` répond « cette pièce peut-elle être là ? ». Sortir de la grille (par n'importe quel côté) ou toucher un bloc posé est une collision. Seules les cases à 1 comptent.
- `lockPiece(...)` écrit la pièce dans une **copie** de la grille.

### movement.ts
- Une `ActivePiece` = `{ type, shape, row, col }`.
- Une fonction interne `tryMove` construit la pièce déplacée et ne la retourne que s'il n'y a pas de collision. Sinon elle retourne la pièce d'origine. `moveLeft`, `moveRight` et `moveDown` s'appuient dessus.
- `rotatePiece` fait pareil avec la rotation. Si la rotation touche quelque chose, elle est refusée (pas de « wall kick »).
- `hardDrop` descend rang par rang tant que `canMoveDown` est vrai.

### spawn.ts
- Un `PieceGenerator` est simplement une fonction `() => PieceType`.
- `createRandomGenerator(random = Math.random)` choisit un type au hasard. Si on change d'avis pour un « sac de 7 », on remplace seulement cette fonction.
- `spawnPiece(type)` place la pièce à la ligne 0, **centrée** : `col = floor((10 - largeur) / 2)`.

### lines.ts
- `findFullRows(grid)` retourne les numéros des lignes pleines.
- `clearFullLines(grid)` garde les lignes non pleines (dans le même ordre) et ajoute des lignes vides **en haut**. Les blocs descendent ainsi automatiquement du bon nombre de rangs, même quand les lignes supprimées ne sont pas voisines. Elle retourne aussi `linesCleared`, pour le score.

### state.ts
- `PlayState` = `{ grid, current, next, isGameOver }`.
- `lockCurrentPiece(state, generator)` fait, dans l'ordre : **figer** la pièce, **supprimer** les lignes complètes, **faire apparaître** la pièce suivante, puis tirer une nouvelle « prochaine pièce ». Si la pièce qui apparaît touche déjà un bloc, `isGameOver` devient vrai : c'est la règle de fin de partie de la proposition.

### scoring.ts
- `pointsForLines(n, niveau)` : 0, 100, 300, 500 ou 800 points pour 0 à 4 lignes, **multipliés par le niveau**. Un nombre de lignes impossible (par exemple 5) lève une erreur.
- `levelForLines(total)` : `1 + floor(total / 10)`.
- `dropIntervalMs(niveau)` : 1000 ms au niveau 1, **80 ms de moins par niveau**, jamais sous 100 ms. C'est un choix à valider ensemble (la proposition ne donne pas de courbe).
- Les points d'un coup utilisent le niveau **avant** d'ajouter les lignes de ce coup.

### game.ts
La classe `Game` regroupe tout. L'interface n'aura qu'à appeler ses méthodes et lire ses propriétés.

- **À lire** : `grid`, `current`, `next`, `score`, `lines`, `level`, `status` (`'playing'`, `'paused'` ou `'gameOver'`) et `dropIntervalMs`.
- **Commandes** : `moveLeft()`, `moveRight()`, `rotate()`, `softDrop()`, `hardDrop()`, `pause()`, `resume()`, `togglePause()`, `restart()`.
- **`tick()`** : à appeler à chaque intervalle `dropIntervalMs`. Elle descend la pièce d'un rang, ou la fige si elle ne peut plus descendre.
- Les commandes sont **ignorées** en pause et après la fin de partie.
- `hardDrop()` fige la pièce tout de suite. La proposition ne donne pas de points pour les descentes, donc il n'y en a pas.

## 3b. L'interface (Phaser)

**Principe :** l'interface ne contient aucune règle du jeu. Elle appelle les méthodes de `Game` et dessine ce que `Game` lui donne. Le code de l'interface qui n'a pas besoin de Phaser est mis à part dans `src/ui/` pour pouvoir être testé.

### Les écrans (`src/scenes/`)
- **MenuScene** : le titre est fait de blocs qui tombent lettre par lettre (à la première visite seulement). On tape son pseudo dans un champ dessiné dans le canvas (1 à 12 caractères, curseur qui clignote), puis Entrée ou le bouton Jouer. Le pseudo est gardé en mémoire (`registry`) pour les parties suivantes.
- **GameScene** : crée un `Game`, lit le clavier, appelle `tick()` à chaque `dropIntervalMs` et redessine tout à chaque image. La grille, la pièce fantôme (contour de l'endroit où la pièce tomberait) et l'aperçu de la prochaine pièce sont dessinés avec un objet `Graphics`. Le panneau de droite contient le score, le niveau, les lignes et deux boutons cliquables : **pause** (qui devient « lecture » quand le jeu est en pause) et **son**. La pause est un voile posé sur la grille seulement, avec trois boutons (Reprendre, Recommencer, Menu), créé quand on met en pause et détruit à la reprise.
- **GameOverScene** : affiche le score final, le niveau et les lignes, avec Rejouer (Entrée) et Menu (Échap). Elle envoie aussitôt le score au serveur (`envoyerScore`) et affiche le **rang** obtenu. Si le serveur ne répond pas, elle l'écrit clairement et propose « Réessayer » ; le jeu reste jouable. Une partie à 0 point n'est pas envoyée.
- **LeaderboardScene** : les 10 places sont dessinées dès l'ouverture, puis remplies avec le classement du serveur (`obtenirClassement`). Pendant le chargement, une note s'affiche ; si le serveur est éteint, un message et un bouton « Réessayer » apparaissent.
- **GoodbyeScene** : un site web ne peut pas fermer lui-même l'onglet, donc « Quitter » affiche un au revoir avec un bouton de retour au menu.

### Les utilitaires (`src/ui/`)
| Fichier | Rôle |
|---|---|
| `layout.ts` | Tailles et positions (cases de 30 px, position de la grille, du panneau, de l'aperçu), conversion case → pixels, centrage d'une pièce |
| `colors.ts` | Palette monochrome. Chaque pièce a sa nuance de gris. `shade()` éclaircit ou assombrit une couleur |
| `blocks.ts` | `drawBlock()` : un bloc en relief (bords clairs en haut et à gauche, sombres en bas et à droite) |
| `titleBlocks.ts` | Les lettres du titre « TETRIS » en grilles de 5 × 5 cases |
| `icons.ts`, `iconButton.ts` | Les icônes pause, lecture, son, et le bouton carré qui les contient |
| `button.ts` | Le bouton texte : principal (plein) ou secondaire (contour), avec états repos, survol et appui |
| `messages.ts` | Les textes montrés au joueur : « Vous êtes 3e au tableau d'honneur », et les messages d'erreur du serveur |
| `motion.ts` | Détecte si le système demande de réduire les animations |
| `pseudo.ts` | Règles du pseudo : caractères permis, longueur maximale, ajout et suppression d'une lettre |
| `controls.ts` | Quelle touche fait quelle action, et quelles touches se répètent quand on les garde enfoncées |
| `sound.ts` | Les sons (rotation, lignes, fin de partie) et le bouton muet |
| `keyboard.ts`, `theme.ts`, `sceneKeys.ts`, `gameResult.ts` | Petits outils partagés par les écrans (`theme.ts` contient la police et `textStyle()`) |

### Les touches
| Touche | Action |
|---|---|
| Flèche gauche / droite (ou A / D) | Déplacer |
| Flèche haut (ou W) | Pivoter |
| Flèche bas (ou S) | Descendre plus vite |
| Espace | Chute instantanée |
| P ou Échap | Pause |
| M | Couper ou remettre le son |

### Choix à connaître
- **Monochrome :** noir, blanc et gris, comme tu l'avais demandé pour la présentation. Le relief des blocs et les états des boutons (survol : couleurs inversées, appui : gris) remplacent la couleur.
- **Police :** Bricolage Grotesque, installée avec `@fontsource-variable/bricolage-grotesque` (un seul fichier pour tous les poids). Phaser dessine le texte une seule fois, donc `main.ts` attend que la police soit chargée avant de démarrer (2 secondes au maximum, ensuite police de secours).
- **Pause :** le voile ne couvre que la grille, pour que le bouton lecture du panneau reste cliquable et que la pile soit cachée pendant la pause.
- **Sons sans fichiers :** les sons sont fabriqués par le navigateur (Web Audio), donc rien à télécharger.
- **Boucle de chute :** dans `update()`, on additionne le temps écoulé. Chaque fois que ça dépasse `dropIntervalMs`, on appelle `tick()`. Le temps d'une image est plafonné à 250 ms pour ne pas faire tomber la pièce de plusieurs rangs si l'onglet est resté caché.
- **Une touche enfoncée :** gauche, droite et descendre se répètent. Pivoter, chute instantanée et pause ne se répètent pas.
- **Le nom `tetris` :** dans `GameScene`, la partie s'appelle `this.tetris` parce que `this.game` est déjà utilisé par Phaser.

### Les appels au serveur (`src/api/`)
| Fichier | Rôle |
|---|---|
| `scores.ts` | `envoyerScore(résultat)` renvoie le rang. `obtenirClassement()` renvoie la liste. Les deux acceptent un faux `fetch` pour les tests |
| `config.ts` | Adresse du serveur (vide en développement, ou `VITE_API_URL`) et délai maximum de 5 secondes |

- **Trois sortes d'erreurs** (`ApiError`, champ `kind`) : `unreachable` (pas de réponse ou trop lent), `rejected` (le serveur refuse, avec sa raison) et `invalid` (réponse incompréhensible).
- **On ne fait pas confiance à la réponse** : le format est vérifié avant d'être utilisé, comme le serveur le fait pour ce qu'il reçoit.
- **Proxy Vite** (`client/vite.config.ts`) : en développement, les appels `/api` du client (port 5173) sont renvoyés vers le serveur (port 3001). Le navigateur ne voit qu'une adresse, donc pas de souci de CORS.
- **Tester les écrans sans navigateur** : un faux `fetch` est donné aux fonctions de `api/`. Les scènes elles-mêmes se vérifient à la main (`docs/checklist-verification.md`).

## 3c. Le serveur (`server/`)

**Principe :** le serveur ne connaît pas les règles du jeu. Il reçoit un score, le vérifie, le range dans une base SQLite et renvoie le classement. Il ne dépend pas de Phaser ni du client.

| Fichier | Rôle |
|---|---|
| `src/validation.ts` | Vérifie un score reçu : pseudo (1 à 12 caractères permis), score entier entre 0 et 9 999 999, lignes entre 0 et 9 999, niveau égal à `1 + lignes / 10`. On ne fait pas confiance au client |
| `src/database.ts` | Ouvre la base SQLite (`node:sqlite`, déjà dans Node, rien à installer), crée la table `scores`, ajoute un score, lit le top 10, calcule un rang |
| `src/app.ts` | Les routes Express et le CORS. `createApp(db)` reçoit la base en paramètre, ce qui permet de tester avec une base en mémoire |
| `src/index.ts` | Démarre le serveur (port 3001, base dans `server/data/tetris.db`) |
| `tests/*.test.ts` | Validation, base de données (en mémoire et dans un fichier temporaire), routes avec Supertest |

### L'API
| Route | Ce qu'elle fait |
|---|---|
| `POST /api/scores` | Reçoit `{ pseudo, score, level, lines }`. Répond `201 { rank, score }`, ou `400 { error }` si une règle n'est pas respectée |
| `GET /api/scores` | Répond `{ scores: [...] }` : les 10 meilleurs, avec `rank`, `pseudo`, `score`, `level`, `lines`, `playedAt` |

### Choix à connaître
- **Classement :** du plus grand score au plus petit. À score égal, celui qui est arrivé **en premier** passe devant. Le rang renvoyé après un `POST` suit exactement la même règle que `GET`.
- **Requêtes préparées :** les valeurs passent par des `?` et jamais collées dans le texte SQL, ce qui évite les injections SQL (testé avec un pseudo piégé).
- **Réglages par variables d'environnement :** `PORT`, `DB_PATH` (fichier de la base) et `CLIENT_ORIGIN` (adresses autorisées par le CORS, séparées par des virgules).
- **Node 24 :** `node:sqlite` est marqué expérimental, d'où un petit avertissement dans la console. Le projet utilise Node 24, comme la CI.

## 3d. Le mode deux joueurs en ligne

**Principe :** chaque joueur fait tourner **sa propre partie** (`Game`) dans son navigateur. Le serveur ne connaît pas les règles : il met les deux joueurs en relation et transmet les messages de l'un à l'autre. Les deux joueurs reçoivent la même **graine** au départ, donc le même tirage de pièces.

```
Joueur A (navigateur)  ←— WebSocket —→  Serveur (relais)  ←— WebSocket —→  Joueur B (navigateur)
   Game + VersusMatch                       RoomManager                       Game + VersusMatch
```

### Côté serveur
| Fichier | Rôle |
|---|---|
| `server/src/protocol.ts` | Les messages possibles et leur vérification (`parseClientMessage`). Un message mal formé est refusé : on ne fait pas confiance au réseau |
| `server/src/rooms.ts` | `RoomManager` : crée une partie avec un code de 4 lettres, fait entrer le deuxième joueur, dit à qui transmettre chaque message. Il ne connaît pas les sockets : il reçoit un message et renvoie la liste des messages à envoyer, donc il se teste sans réseau |
| `server/src/websocket.ts` | Branche `RoomManager` sur les vraies connexions (`ws`), sur le chemin `/ws` du serveur HTTP. Limite la taille des messages |

### Côté client
| Fichier | Rôle |
|---|---|
| `client/src/net/protocol.ts` | Les mêmes messages, et `parseServerMessage` qui vérifie ce que le serveur envoie |
| `client/src/net/connection.ts` | `OnlineClient` : ouvre la connexion, garde les messages envoyés avant l'ouverture, prévient les abonnés (`subscribe`). Le vrai WebSocket est fourni par `browserSocket` ; les tests donnent un faux |
| `client/src/net/versus.ts` | `VersusMatch` : relie un `Game` à l'adversaire. Après chaque action, il envoie l'état de la grille, les lignes grises à envoyer, ou la fin de partie. Il reçoit les lignes grises et la grille de l'adversaire |
| `client/src/scenes/LobbyScene.ts` | Le salon : créer une partie (on reçoit le code) ou entrer un code |
| `client/src/scenes/OnlineGameScene.ts` | L'écran de jeu à deux : sa grille, la petite grille de l'adversaire, Victoire ou Défaite |
| `client/src/ui/boardView.ts` | Le dessin d'une grille, partagé entre `GameScene` et `OnlineGameScene` |

### Les règles ajoutées dans `game/`
- `createSeededGenerator(seed)` (`spawn.ts`) : même graine, même suite de pièces.
- `garbageForLines(n)` (`scoring.ts`) : 2 lignes éliminées envoient 1 ligne grise, 3 en envoient 2, 4 en envoient 4.
- `addGarbageRows(grid, count, hole)` (`grid.ts`) et `Game.receiveGarbage(count, hole)` : la pile monte, la pièce en cours est remontée si besoin, la partie est perdue si la grille déborde.
- `encodeSnapshot` / `decodeSnapshot` (`snapshot.ts`) : la grille envoyée à l'adversaire (20 textes de 10 caractères).

### Les messages
| Message | Sens | Quand |
|---|---|---|
| `create` / `created` | joueur → serveur / retour | création d'une partie, le serveur renvoie le code |
| `join` | joueur → serveur | on entre le code |
| `start` | serveur → les deux | la graine, le numéro de joueur, le pseudo de l'adversaire |
| `state` / `opponentState` | joueur → serveur → adversaire | grille, score et lignes après chaque action |
| `attack` / `garbage` | joueur → serveur → adversaire | lignes grises à envoyer, avec la colonne du trou |
| `gameOver` / `result` | joueur → serveur / serveur → les deux | fin de partie : le serveur dit qui a gagné |

### Choix à connaître
- **Pourquoi une partie par joueur ?** Chaque navigateur applique les règles lui-même, donc le jeu reste fluide même si le réseau est lent. Le serveur ne fait que transmettre.
- **Départ d'un joueur :** si la connexion se coupe, le serveur donne la victoire à l'autre.
- **Triche :** le serveur vérifie la forme des messages, mais pas les règles du jeu : un joueur qui modifie son navigateur pourrait tricher. C'est acceptable pour un projet de cours.
- **Sans `Phaser` :** `VersusMatch` et `OnlineClient` ne dessinent rien, d'où leurs tests sans navigateur (`client/tests/net/`).

## 4. Comment une partie se déroule

1. `new Game()` crée la grille, tire la pièce courante et la prochaine.
2. Une minuterie appelle `tick()` toutes les `dropIntervalMs` millisecondes. Le joueur peut aussi appeler les commandes.
3. Quand une pièce ne peut plus descendre : elle est figée, les lignes complètes sont supprimées, le score et le niveau sont mis à jour, la prochaine pièce apparaît.
4. Si la nouvelle pièce ne peut pas apparaître, le statut passe à `'gameOver'`.

## 5. Règles de la proposition, où elles sont et comment on les teste

| Règle (section 1.1 de la proposition) | Où dans le code | Tests |
|---|---|---|
| Grille 10 × 20 | `grid.ts` (`COLUMNS`, `ROWS`) | `grid.test.ts` |
| 7 pièces de 4 carrés | `pieces.ts` | `pieces.test.ts` |
| Pièces aléatoires, prochaine pièce affichée | `spawn.ts`, `state.ts`, `game.ts` (`next`) | `spawn.test.ts`, `state.test.ts` |
| Déplacer, pivoter, accélérer, chute instantanée | `movement.ts`, `game.ts` | `movement.test.ts`, `game.test.ts` |
| Verrouillage (la pièce se fige) | `state.ts` | `state.test.ts`, `game.test.ts` |
| Lignes complètes supprimées | `lines.ts` | `lines.test.ts` |
| Points 100 / 300 / 500 / 800 × niveau | `scoring.ts` | `scoring.test.ts`, `game.test.ts` |
| Niveau +1 toutes les 10 lignes, chute plus rapide | `scoring.ts` | `scoring.test.ts`, `game.test.ts` |
| Fin de partie | `state.ts` | `state.test.ts`, `game.test.ts` |
| Pause, recommencer | `game.ts` | `game.test.ts` |
| Scores gardés sur un serveur, vérifiés avant d'être enregistrés | `server/src/validation.ts`, `database.ts`, `app.ts` | `validation.test.ts`, `database.test.ts`, `app.test.ts` |
| Deux joueurs, mêmes pièces, lignes grises, victoire | `spawn.ts`, `scoring.ts`, `grid.ts`, `net/versus.ts`, `server/src/rooms.ts` | `seed.test.ts`, `garbage.test.ts`, `versus.test.ts`, `rooms.test.ts`, `websocket.test.ts` |
| Tableau d'honneur : 10 meilleurs scores, rang en fin de partie | `client/src/api/scores.ts`, `LeaderboardScene`, `GameOverScene` | `tests/api/scores.test.ts`, `messages.test.ts` |

### Les écrans de la proposition (section 1.2)

| Écran | Où dans le code | État |
|---|---|---|
| Menu principal (pseudo, Jouer, Tableau d'honneur, Quitter) | `MenuScene` | Fait |
| Écran de jeu (grille, prochaine pièce, score, niveau, lignes) | `GameScene` | Fait |
| Pause (reprendre, recommencer, menu) | `GameScene` (voile de pause et bouton pause cliquable) | Fait |
| Fin de partie (score final, rang, rejouer, menu) | `GameOverScene` | Fait |
| Tableau d'honneur (10 meilleurs scores) | `LeaderboardScene` | Fait |
| Deux joueurs en ligne (salon, partie, résultat) | `LobbyScene`, `OnlineGameScene` | Fait |

## 6. Commandes utiles

Depuis la racine du projet :

```bash
npm test                      # lance tous les tests une fois
npm run test:watch -w client  # relance les tests à chaque sauvegarde
npm run coverage              # tests + pourcentage de code couvert
npm run build                 # vérifie TypeScript et compile
npm run dev                   # lance le jeu dans le navigateur
npm run dev:server            # lance le serveur (dans un deuxième terminal)
```

## 7. Historique des étapes

| Étape | Branche | Ce qui a été ajouté |
|---|---|---|
| 2 | `feature/squelette` | Vite, TypeScript, Vitest |
| 3 | `feature/ci` | GitHub Actions (build + tests) |
| 4.1 | `feature/pieces` | `pieces.ts` |
| 4.2 | `feature/grille` | `grid.ts` |
| 4.3 | `feature/deplacements` | `movement.ts` |
| 4.4 | `feature/apparition` | `spawn.ts`, `state.ts` |
| 4.5 | `feature/lignes` | `lines.ts`, `.gitignore` |
| (nettoyage) | `refactor/tests-separes` | Tests déplacés dans `client/tests/game/` |
| 4.6 à 4.8 | `feature/score-fin-partie-game` | `scoring.ts`, fin de partie dans `state.ts`, `game.ts` |
| 5 | `feature/interface-phaser` | Phaser, les 5 écrans, `src/ui/`, sons, tests de l'interface |
| 5b | `feature/pause-design` | Boutons pause et son cliquables, nouveau design (police, blocs en relief, titre en blocs, boutons carrés), `blocks.ts`, `titleBlocks.ts`, `icons.ts`, `iconButton.ts`, `motion.ts`, captures dans `docs/captures/` |
| 6 | `feature/serveur` | Dossier `server/` : `validation.ts`, `database.ts`, `app.ts`, `index.ts`, 68 tests |
| 7 | `feature/serveur` | `client/src/api/`, rang en fin de partie, tableau d'honneur branché, proxy Vite, tests avec faux `fetch` |
| 8 | `feature/serveur` | README, liste de vérification, couverture (`npm run coverage`), nettoyage, icône monochrome |
