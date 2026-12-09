# Plan du pitch – 5 minutes (8 décembre, au labo)

Le prof veut : le fonctionnement du jeu, l'aspect multijoueur, le tableau d'honneur. Chacun parle environ 2 min 30.

## Avant de commencer (à préparer avant le passage)
- Serveur lancé (`npm run dev:server`) et jeu lancé (`npm run dev`).
- Deux fenêtres du navigateur ouvertes côte à côte (ou un deuxième ordinateur sur le même Wi-Fi : `http://<IP>:5173`).
- Un pseudo déjà tapé dans chaque fenêtre. Quelques scores déjà dans le tableau d'honneur.
- Plan B si le réseau du labo bloque : deux onglets sur le même ordinateur, ça marche pareil.

## Déroulement

| Temps | Qui | Quoi | Ce qu'on montre |
|---|---|---|---|
| 0:00 – 0:30 | Ousmane | Présentation en une phrase : « Un Tetris dans le navigateur, seul ou à deux en ligne, avec un tableau d'honneur sur un serveur. » Stack : TypeScript, Phaser, Node, SQLite. | Le menu |
| 0:30 – 1:45 | Ousmane | **Le jeu** : pseudo, touches, pièce fantôme, prochaine pièce, score et niveaux, pause. Dire : « Les règles n'utilisent pas Phaser, donc elles se testent seules (508 tests). » | Une partie seule courte, avec une chute rapide et une ligne éliminée |
| 1:45 – 3:30 | Yacine | **Le multijoueur** : un joueur crée une partie, un code de 4 lettres s'affiche, l'autre l'entre. Mêmes pièces des deux côtés (même graine). Lignes grises envoyées à l'adversaire. Petite grille de l'adversaire. | Les deux fenêtres : créer, rejoindre, éliminer 2 lignes, voir les lignes grises arriver |
| 3:30 – 4:00 | Yacine | Fin de partie : Victoire / Défaite. Si un joueur ferme l'onglet, l'autre gagne. | Fermer un onglet |
| 4:00 – 4:45 | Yacine | **Le tableau d'honneur** : le score va au serveur, qui vérifie et enregistre dans SQLite. Le rang s'affiche. Les 10 meilleurs. | Fin de partie avec le rang, puis le tableau |
| 4:45 – 5:00 | Les deux | Conclusion : SOLID, 3 patrons (Stratégie, Observateur, Façade), tests, CI. Le rapport PDF détaille tout. | Rien (ou le dépôt GitHub) |

## Pour aller vite pendant la démo
- Pour perdre vite une partie : touche Espace répétée (chute instantanée).
- Pour envoyer des lignes grises : il faut éliminer 2 lignes d'un coup ou plus. Le plus simple à préparer : jouer un peu avant, à deux, pour avoir des trous alignés. Sinon, dire simplement ce qui se passe et montrer le message reçu.

## Questions possibles du prof
- **Comment les deux joueurs voient-ils les mêmes pièces ?** Le serveur donne la même graine aux deux ; le générateur est reproductible.
- **Qui décide des règles en ligne ?** Chaque navigateur joue sa partie. Le serveur ne fait que transmettre. Limite : un joueur pourrait tricher.
- **Que se passe-t-il si un joueur part ?** Le serveur le détecte et donne la victoire à l'autre.
- **Pourquoi ces patrons ?** Stratégie pour le tirage des pièces, Observateur pour les messages du serveur, Façade pour la classe `Game`.
- **Comment testez-vous le réseau ?** Une fausse connexion côté client, et un vrai WebSocket côté serveur dans les tests.
