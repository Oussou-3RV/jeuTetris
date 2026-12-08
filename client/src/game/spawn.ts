import { COLUMNS } from './grid';
import type { ActivePiece } from './movement';
import { PIECE_TYPES, getShape, type PieceType } from './pieces';

export type PieceGenerator = () => PieceType;

export function createRandomGenerator(random: () => number = Math.random): PieceGenerator {
  return () => PIECE_TYPES[Math.floor(random() * PIECE_TYPES.length)];
}

// Hasard reproductible (algorithme mulberry32) : la même graine donne toujours la même suite de nombres.
// Les deux joueurs d'une partie en ligne reçoivent la même graine, donc les mêmes pièces dans le même ordre.
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeededGenerator(seed: number): PieceGenerator {
  return createRandomGenerator(createSeededRandom(seed));
}

export function spawnPiece(type: PieceType): ActivePiece {
  const shape = getShape(type);
  const col = Math.floor((COLUMNS - shape[0].length) / 2);
  return { type, shape, row: 0, col };
}