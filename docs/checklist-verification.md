# Liste de vérification manuelle

Ce que les tests automatiques ne voient pas : le dessin à l'écran. À parcourir avant de remettre le projet.
Lancer le serveur (`npm run dev:server`) et le jeu (`npm run dev`), puis cocher chaque ligne.

Ce qui est déjà vérifié par des tests : les règles du jeu, le score, le serveur, les appels au serveur, les messages. Un parcours automatique des écrans (menu, partie, pause, fin de partie, tableau d'honneur, au revoir) a aussi été fait sans navigateur. Cette liste sert à confirmer l'**aspect** et le **ressenti** dans un vrai navigateur.

## Menu
- [ ] Le titre en blocs tombe lettre par lettre à la première visite, puis reste en place
- [ ] Le curseur clignote dans le champ de pseudo, le texte d'exemple disparaît dès qu'on tape
- [ ] « Jouer » est estompé tant que le pseudo est vide ; Entrée sans pseudo affiche un message
- [ ] Les caractères interdits (point, @, etc.) ne s'écrivent pas ; 12 caractères maximum
- [ ] Les boutons changent au survol (couleurs inversées) et à l'appui (gris)
- [ ] « Son activé / coupé » change bien le texte du bouton
- [ ] « Quitter » affiche l'écran d'au revoir, qui ramène au menu

## Partie
- [ ] Flèches gauche et droite : la pièce bouge, et s'arrête contre les murs
- [ ] Flèche haut : la pièce pivote, sans traverser un mur ni une pile
- [ ] Flèche bas : la pièce descend plus vite ; Espace : elle tombe d'un coup
- [ ] La pièce fantôme (contour) montre où la pièce va tomber
- [ ] L'aperçu « Suivante » correspond bien à la pièce qui arrive
- [ ] Une ligne complète disparaît, le score monte (100 points pour une ligne au niveau 1)
- [ ] Après 10 lignes, le niveau passe à 2 et la chute accélère
- [ ] Le panneau affiche le bon pseudo

## Pause et son
- [ ] Le bouton pause (et la touche P) met en pause : le voile cache la grille, la pièce ne bouge plus
- [ ] Le bouton devient « lecture » en pause ; cliquer dessus reprend la partie
- [ ] « Recommencer » lance une nouvelle partie ; « Menu principal » ramène au menu
- [ ] Le bouton son (et la touche M) change l'icône et coupe ou remet les sons
- [ ] Les sons : pivoter, ligne complétée, fin de partie

## Fin de partie et tableau d'honneur (serveur allumé)
- [ ] La pile qui atteint le haut termine la partie, après une courte pause
- [ ] L'écran de fin affiche le score, les lignes, le niveau et « Enregistrement du score... »
- [ ] Puis le rang : « Nouveau meilleur score ! » ou « Vous êtes 3e au tableau d'honneur »
- [ ] Une partie à 0 point affiche « Aucun point : rien à enregistrer. »
- [ ] Entrée rejoue, Échap revient au menu
- [ ] Le tableau d'honneur montre les scores dans l'ordre, avec les bons pseudos
- [ ] Après avoir arrêté puis relancé le serveur, les scores sont toujours là

## Serveur éteint
- [ ] En fin de partie : « Serveur inaccessible. Votre score n'a pas été enregistré. » et un bouton « Réessayer »
- [ ] Rallumer le serveur puis « Réessayer » enregistre le score
- [ ] Le tableau d'honneur affiche « Serveur inaccessible... » et un bouton « Réessayer »
- [ ] On peut toujours jouer une partie complète

## Deux joueurs en ligne (deux onglets, puis deux ordinateurs)
- [ ] Le bouton « Deux joueurs en ligne » demande un pseudo valide, comme « Jouer »
- [ ] « Créer une partie » affiche un code de 4 lettres
- [ ] « Rejoindre une partie » : les lettres tapées apparaissent dans les cases, Entrée rejoint
- [ ] Un code faux affiche « Partie introuvable » et un bouton « Retour »
- [ ] Les deux joueurs voient les mêmes pièces dans le même ordre
- [ ] La petite grille de l'adversaire suit ce qu'il fait
- [ ] Éliminer 2 lignes ou plus envoie des lignes grises à l'adversaire (avec un trou)
- [ ] Quand une grille est pleine : « Victoire » d'un côté, « Défaite » de l'autre
- [ ] Fermer l'onglet d'un joueur donne la victoire à l'autre
- [ ] Serveur éteint : « Serveur inaccessible » au moment de créer ou rejoindre
- [ ] Sur deux ordinateurs du même Wi-Fi : le deuxième ouvre `http://<IP du premier>:5173`

## Fenêtre
- [ ] Le jeu reste entier et centré quand on redimensionne la fenêtre
- [ ] Le texte est net (la police Bricolage Grotesque est bien chargée)
- [ ] L'icône de l'onglet est le petit T en blocs, en noir et blanc

## Bogues trouvés
Noter ici chaque problème (une Issue GitHub par bogue) :

-
