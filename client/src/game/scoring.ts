export const LINES_PER_LEVEL = 10;

// Points pour 0, 1, 2, 3 et 4 lignes éliminées d'un coup (avant le niveau).
const POINTS_BY_LINES_CLEARED: readonly number[] = [0, 100, 300, 500, 800];

const BASE_INTERVAL_MS = 1000;
const INTERVAL_STEP_MS = 80;
const MIN_INTERVAL_MS = 100;

export function pointsForLines(linesCleared: number, level: number): number {
  const basePoints = POINTS_BY_LINES_CLEARED[linesCleared];
  if (basePoints === undefined) {
    throw new RangeError(`Nombre de lignes invalide : ${linesCleared}`);
  }
  return basePoints * level;
}

export function levelForLines(totalLines: number): number {
  return 1 + Math.floor(totalLines / LINES_PER_LEVEL);
}

// Délai entre deux descentes automatiques : plus le niveau est haut, plus c'est court.
export function dropIntervalMs(level: number): number {
  return Math.max(MIN_INTERVAL_MS, BASE_INTERVAL_MS - (level - 1) * INTERVAL_STEP_MS);
}

// Lignes grises envoyées à l'adversaire pour 0, 1, 2, 3 et 4 lignes éliminées d'un coup.
const GARBAGE_BY_LINES_CLEARED: readonly number[] = [0, 0, 1, 2, 4];

export function garbageForLines(linesCleared: number): number {
  const garbage = GARBAGE_BY_LINES_CLEARED[linesCleared];
  if (garbage === undefined) {
    throw new RangeError(`Nombre de lignes invalide : ${linesCleared}`);
  }
  return garbage;
}
