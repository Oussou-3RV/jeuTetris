import type { PieceType } from '../../src/game/pieces';
import type { PieceGenerator } from '../../src/game/spawn';

// Générateur de pièces prévisible : répète la suite donnée, dans l'ordre.
export const sequence = (...types: PieceType[]): PieceGenerator => {
  let i = 0;
  return () => types[i++ % types.length];
};
