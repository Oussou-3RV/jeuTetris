// Ce que la scène de jeu transmet à l'écran de fin de partie.
export type GameResult = {
  pseudo: string;
  score: number;
  level: number;
  lines: number;
};
