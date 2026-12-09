import { COLUMNS, GARBAGE_CELL, ROWS, type Cell, type Grid } from './grid';
import type { ActivePiece } from './movement';
import { PIECE_TYPES } from './pieces';

// Une grille envoyée à l'adversaire : 20 textes de 10 caractères.
// « . » = case vide, une lettre de pièce (I, O, T, S, Z, J, L) ou « G » pour une ligne grise.
export const EMPTY_CHAR = '.';

const VALID_CHARS: readonly string[] = [EMPTY_CHAR, GARBAGE_CELL, ...PIECE_TYPES];

function charFor(cell: Cell): string {
  return cell ?? EMPTY_CHAR;
}

// Fige l'état visible de la grille, pièce qui tombe comprise.
export function encodeSnapshot(grid: Grid, current?: ActivePiece): string[] {
  const rows = grid.map((row) => row.map(charFor));

  current?.shape.forEach((line, r) => {
    line.forEach((value, c) => {
      const row = rows[current.row + r];
      if (value === 0 || row === undefined || current.col + c < 0 || current.col + c >= COLUMNS) return;
      row[current.col + c] = current.type;
    });
  });

  return rows.map((row) => row.join(''));
}

function cellFor(char: string): Cell | undefined {
  if (char === EMPTY_CHAR) return null;
  if (char === GARBAGE_CELL) return GARBAGE_CELL;
  return PIECE_TYPES.find((type) => type === char);
}

// Relit une grille reçue du réseau. Renvoie undefined si le format n'est pas respecté :
// on ne fait pas confiance à ce qui vient de l'extérieur.
export function decodeSnapshot(rows: unknown): Grid | undefined {
  if (!Array.isArray(rows) || rows.length !== ROWS) return undefined;

  const grid: Grid = [];
  for (const row of rows) {
    if (typeof row !== 'string' || row.length !== COLUMNS) return undefined;
    const cells: Cell[] = [];
    for (const char of row) {
      if (!VALID_CHARS.includes(char)) return undefined;
      const cell = cellFor(char);
      if (cell === undefined) return undefined;
      cells.push(cell);
    }
    grid.push(cells);
  }
  return grid;
}
