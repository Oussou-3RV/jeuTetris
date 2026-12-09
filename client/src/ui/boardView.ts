import type Phaser from 'phaser';
import { COLUMNS, ROWS, type Grid } from '../game/grid';
import { hardDrop as dropToBottom, type ActivePiece } from '../game/movement';
import type { Shape } from '../game/pieces';
import { drawBlock } from './blocks';
import { PALETTE, cellColor } from './colors';

type Graphics = Phaser.GameObjects.Graphics;

// Fond de la grille, avec son quadrillage (facultatif pour une petite grille) et son cadre.
export function drawGridBackground(
  g: Graphics,
  x: number,
  y: number,
  cell: number,
  withLines = true,
): void {
  const width = COLUMNS * cell;
  const height = ROWS * cell;
  g.fillStyle(PALETTE.panel, 1);
  g.fillRect(x, y, width, height);

  if (withLines) {
    g.lineStyle(1, PALETTE.gridLine, 1);
    for (let col = 1; col < COLUMNS; col++) g.lineBetween(x + col * cell, y, x + col * cell, y + height);
    for (let row = 1; row < ROWS; row++) g.lineBetween(x, y + row * cell, x + width, y + row * cell);
  }

  g.lineStyle(2, PALETTE.border, 1);
  g.strokeRect(x - 1, y - 1, width + 2, height + 2);
}

// Les blocs déjà posés (pièces figées et lignes grises).
export function drawStack(g: Graphics, grid: Grid, x: number, y: number, cell: number): void {
  grid.forEach((line, row) => {
    line.forEach((value, col) => {
      if (value === null) return;
      drawBlock(g, x + col * cell, y + row * cell, cell, cellColor(value));
    });
  });
}

// Dessine une forme dont le coin supérieur gauche de la matrice est en (originX, originY).
export function drawShape(
  g: Graphics,
  shape: Shape,
  originX: number,
  originY: number,
  cell: number,
  color: number,
): void {
  shape.forEach((line, r) => {
    line.forEach((value, c) => {
      if (value === 0) return;
      drawBlock(g, originX + c * cell, originY + r * cell, cell, color);
    });
  });
}

// Contour qui montre où la pièce tomberait.
export function drawGhost(
  g: Graphics,
  grid: Grid,
  current: ActivePiece,
  x: number,
  y: number,
  cell: number,
): void {
  const landing = dropToBottom(grid, current);
  if (landing.row === current.row) return;

  g.lineStyle(1, PALETTE.ghost, 1);
  landing.shape.forEach((line, r) => {
    line.forEach((value, c) => {
      if (value === 0) return;
      const margin = Math.max(2, Math.floor(cell / 10));
      g.strokeRect(
        x + (landing.col + c) * cell + margin,
        y + (landing.row + r) * cell + margin,
        cell - 2 * margin,
        cell - 2 * margin,
      );
    });
  });
}
