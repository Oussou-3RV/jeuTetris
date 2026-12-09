import type { PieceType, Shape } from './pieces';

export const COLUMNS = 10;
export const ROWS = 20;

// Une case est vide, occupée par un bloc de pièce, ou occupée par une ligne grise reçue de l'adversaire.
export const GARBAGE_CELL = 'G';
export type Cell = PieceType | typeof GARBAGE_CELL | null;
export type Grid = Cell[][];

export function createGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLUMNS).fill(null));
}

export function collides(grid: Grid, shape: Shape, row: number, col: number): boolean {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c] === 0) continue;
  
        const gridRow = row + r;
        const gridCol = col + c;
  
        const isOutside =
          gridRow < 0 || gridRow >= ROWS || gridCol < 0 || gridCol >= COLUMNS;
        if (isOutside) return true;
  
        if (grid[gridRow][gridCol] !== null) return true;
      }
    }
    return false;
  }
  
  export function lockPiece(
    grid: Grid,
    shape: Shape,
    type: PieceType,
    row: number,
    col: number,
  ): Grid {
    const copy = grid.map((ligne) => [...ligne]);
  
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c] === 0) continue;
        copy[row + r][col + c] = type;
      }
    }
    return copy;
  }

export type GarbageResult = {
  grid: Grid;
  // Vrai si la poussée a fait sortir des blocs par le haut de la grille.
  overflow: boolean;
};

// Pousse la pile vers le haut de `count` rangées et ajoute en bas `count` rangées grises,
// toutes pleines sauf une case (le « trou »), pour que le joueur puisse quand même les éliminer.
export function addGarbageRows(grid: Grid, count: number, holeColumn: number): GarbageResult {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`Nombre de lignes grises invalide : ${count}`);
  }
  if (!Number.isInteger(holeColumn) || holeColumn < 0 || holeColumn >= COLUMNS) {
    throw new RangeError(`Colonne du trou invalide : ${holeColumn}`);
  }

  const rowsToAdd = Math.min(count, ROWS);
  const overflow = grid.slice(0, rowsToAdd).some((row) => row.some((cell) => cell !== null));

  const kept = grid.slice(rowsToAdd).map((row) => [...row]);
  const garbage: Grid = [];
  for (let i = 0; i < rowsToAdd; i++) {
    const row: Cell[] = Array<Cell>(COLUMNS).fill(GARBAGE_CELL);
    row[holeColumn] = null;
    garbage.push(row);
  }
  return { grid: [...kept, ...garbage], overflow };
}
