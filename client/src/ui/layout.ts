import { COLUMNS, ROWS } from '../game/grid';
import type { Shape } from '../game/pieces';

export const CELL_SIZE = 30;

// La grille est dessinée à gauche, le panneau d'information à droite.
export const GRID_X = 40;
export const GRID_Y = 40;
export const GRID_WIDTH = COLUMNS * CELL_SIZE;
export const GRID_HEIGHT = ROWS * CELL_SIZE;

export const PANEL_X = 380;

export const GAME_WIDTH = 560;
export const GAME_HEIGHT = GRID_Y + GRID_HEIGHT + GRID_Y;

// Zone de l'aperçu de la prochaine pièce.
export const PREVIEW_CELL = 24;
export const PREVIEW_BOX = 120;

export type Point = { x: number; y: number };

// Coin supérieur gauche (en pixels) de la case [row][col] de la grille.
export function cellToPixel(row: number, col: number): Point {
  return { x: GRID_X + col * CELL_SIZE, y: GRID_Y + row * CELL_SIZE };
}

export type ShapeBounds = {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
};

// Rectangle occupé par les carrés pleins d'une forme (les 0 vides autour sont ignorés).
export function shapeBounds(shape: Shape): ShapeBounds {
  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;

  shape.forEach((line, row) => {
    line.forEach((cell, col) => {
      if (cell === 0) return;
      minRow = Math.min(minRow, row);
      maxRow = Math.max(maxRow, row);
      minCol = Math.min(minCol, col);
      maxCol = Math.max(maxCol, col);
    });
  });

  return { minRow, maxRow, minCol, maxCol };
}

// Position (en pixels) du coin supérieur gauche de la matrice, pour que la forme
// soit centrée dans une boîte carrée de côté `boxSize` dont le coin est en (boxX, boxY).
export function centeredOrigin(
  shape: Shape,
  boxX: number,
  boxY: number,
  boxSize: number,
  cellSize: number,
): Point {
  const { minRow, maxRow, minCol, maxCol } = shapeBounds(shape);
  const width = (maxCol - minCol + 1) * cellSize;
  const height = (maxRow - minRow + 1) * cellSize;
  return {
    x: boxX + (boxSize - width) / 2 - minCol * cellSize,
    y: boxY + (boxSize - height) / 2 - minRow * cellSize,
  };
}
