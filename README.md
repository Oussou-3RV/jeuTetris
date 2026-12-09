# Tetris

Jeu Tetris dans le navigateur, avec un tableau d'honneur partagé entre les joueurs.
Projet de session du cours INF-1011 Génie logiciel (UQTR), réalisé par Ousmane Balde et Yacine Doudou.

![Écran de jeu](docs/captures/jeu.png)

## Ce que fait le jeu

- Les 7 pièces classiques, rotation, chute rapide et chute instantanée, pièce fantôme
- Lignes complètes, score (100 / 300 / 500 / 800 points, multipliés par le niveau), niveaux et vitesse qui augmente
- Pseudo à saisir avant de jouer, pause (touche P ou bouton), sons que l'on peut couper
- Tableau d'honneur : les 10 meilleurs scores, gardés par le serveur même après un redémarrage
- Le jeu reste jouable si le serveur est éteint : un message le signale et le score peut être renvoyé

## Ce qu'il faut avoir

- [Node.js](https://nodejs.org) **24** ou plus récent (le serveur utilise `node:sqlite`, qui est dans Node : il n'y a aucune base à installer)
- Git

## Installer et lancer

```bash
git clone <adresse du dépôt>
cd jeuTetris
npm install
```

Il faut deux terminaux : un pour le serveur, un pour le jeu.

```bash
# terminal 1 : le serveur (http://localhost:3001)
npm run dev:server

# terminal 2 : le jeu (http://localhost:5173)
npm run dev
```

Ouvrir ensuite http://localhost:5173. Sans le serveur, le jeu fonctionne quand même, seul le tableau d'honneur est vide.

La base de données est un simple fichier : `server/data/tetris.db`. Pour repartir de zéro, il suffit d'arrêter le serveur et de supprimer ce fichier.

## Jouer à deux (en ligne)

Deux joueurs, chacun sur son ordinateur, jouent en même temps : les deux reçoivent les mêmes pièces. Chaque fois que l'un élimine plusieurs lignes, l'autre reçoit des lignes grises avec un trou. Le premier dont la grille est pleine perd. Si l'un quitte, l'autre gagne.

1. Lancer le serveur et le jeu (voir plus haut) sur un ordinateur.
2. Le joueur 1 clique sur **Deux joueurs en ligne**, puis **Créer une partie** : un code de 4 lettres s'affiche.
3. Le joueur 2 ouvre la même adresse, clique sur **Deux joueurs en ligne**, **Rejoindre une partie**, tape le code et appuie sur Entrée.

Pour deux ordinateurs sur le même réseau Wi-Fi : le joueur 2 ouvre `http://<adresse IP de l'ordinateur qui fait tourner le jeu>:5173` (Vite écoute sur le réseau local). Pour essayer seul, ouvrir deux onglets.

## Les touches

| Touche | Action |
|---|---|
| ← / → (ou A / D) | Déplacer la pièce |
| ↑ (ou W) | Pivoter |
| ↓ (ou S) | Descendre plus vite |
| Espace | Chute instantanée |
| P ou Échap | Pause |
| M | Couper ou remettre le son |

## Les tests

```bash
npm test             # tous les tests (client + serveur), 508 au dernier essai
npm run coverage     # les mêmes, avec le pourcentage de code couvert
npm run build        # vérifie TypeScript et compile
```

La logique du jeu et le serveur sont testés sans navigateur. Le dessin avec Phaser se vérifie à la main avec [la liste de vérification](docs/checklist-verification.md). La CI de GitHub lance le build et les tests à chaque push et chaque pull request.

## Comment le projet est organisé

```
client/    le jeu (TypeScript, Phaser 3, Vite)
  src/game/    les règles du jeu, sans Phaser
  src/ui/      les petits outils de l'interface (couleurs, boutons, sons...)
  src/scenes/  les écrans : menu, jeu, salon, jeu à deux, fin de partie, tableau d'honneur
  src/api/     les appels au serveur (scores)
  src/net/     la connexion WebSocket et la partie à deux
  tests/       les tests du client
server/    le serveur (Express, SQLite)
  src/         validation, base de données, routes, parties à deux (WebSocket)
  tests/       les tests du serveur
docs/      le guide du code et la liste de vérification
```

Pour comprendre le code module par module, lire [docs/guide-du-code.md](docs/guide-du-code.md). Le suivi du travail est dans [Roadmap.md](Roadmap.md).

## L'API du serveur

| Route | Ce qu'elle fait |
|---|---|
| `POST /api/scores` | Reçoit `{ pseudo, score, level, lines }`, vérifie, enregistre et répond `{ rank, score }` |
| `GET /api/scores` | Répond `{ scores: [...] }` : les 10 meilleurs, du premier au dernier |

Réglages possibles avec des variables d'environnement : `PORT` (3001 par défaut), `DB_PATH` (fichier de la base) et `CLIENT_ORIGIN` (adresse du client autorisée par le CORS).

## Mise en ligne (facultatif)

`npm run build` compile le client dans `client/dist` et le serveur dans `server/dist`. Le serveur se lance avec `npm run start -w server`. Si le client est hébergé à une autre adresse que le serveur, définir `VITE_API_URL` (adresse du serveur) avant `npm run build`, et `CLIENT_ORIGIN` (adresse du client) au lancement du serveur.
