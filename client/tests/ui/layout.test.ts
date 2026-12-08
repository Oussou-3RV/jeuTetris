import { describe, it, expect } from 'vitest';
import { COLUMNS, ROWS } from '../../src/game/grid';
import { PIECE_TYPES, getShape } from '../../src/game/pieces';
import {
  CELL_SIZE,
  GAME_HEIGHT,
  GAME_WIDTH,
  GRID_HEIGHT,
  GRID_WIDTH,
  GRID_X,
  GRID_Y,
  PANEL_X,
  PREVIEW_BOX,
  PREVIEW_CELL,
  cellToPixel,
  centeredOrigin,
  shapeBounds,
} from '../../src/ui/layout';

describe('dimensions', () => {
  it('la grille fait 10 colonnes sur 20 lignes', () => {
    expect(GRID_WIDTH).toBe(COLUMNS * CELL_SIZE);
    expect(GRID_HEIGHT).toBe(ROWS * CELL_SIZE);
  });

  it('la grille et le panneau entrent dans le canvas', () => {
    expect(GRID_X + GRID_WIDTH).toBeLessThan(PANEL_X);
    expect(PANEL_X + PREVIEW_BOX).toBeLessThanOrEqual(GAME_WIDTH);
    expect(GRID_Y + GRID_HEIGHT).toBeLessThanOrEqual(GAME_HEIGHT);
  });
});

describe('cellToPixel', () => {
  it('donne le coin de la première case', () => {
    expect(cellToPixel(0, 0)).toEqual({ x: GRID_X, y: GRID_Y });
  });

  it('donne le coin de la dernière case', () => {
    expect(cellToPixel(ROWS - 1, COLUMNS - 1)).toEqual({
      x: GRID_X + (COLUMNS - 1) * CELL_SIZE,
      y: GRID_Y + (ROWS - 1) * CELL_SIZE,
    });
  });
});

describe('shapeBounds', () => {
  it('ignore les cases vides autour de la pièce T', () => {
    expect(shapeBounds(getShape('T'))).toEqual({ minRow: 0, maxRow: 1, minCol: 0, maxCol: 2 });
  });

  it('trouve la ligne de la pièce I', () => {
    expect(shapeBounds(getShape('I'))).toEqual({ minRow: 1, maxRow: 1, minCol: 0, maxCol: 3 });
  });

  it('trouve le carré de la pièce O', () => {
    expect(shapeBounds(getShape('O'))).toEqual({ minRow: 0, maxRow: 1, minCol: 0, maxCol: 1 });
  });
});

describe('centeredOrigin', () => {
  it.each(PIECE_TYPES)('la pièce %s reste dans la boîte d\'aperçu', (type) => {
    const shape = getShape(type);
    const origin = centeredOrigin(shape, 0, 0, PREVIEW_BOX, PREVIEW_CELL);
    const { minRow, maxRow, minCol, maxCol } = shapeBounds(shape);

    expect(origin.x + minCol * PREVIEW_CELL).toBeGreaterThanOrEqual(0);
    expect(origin.y + minRow * PREVIEW_CELL).toBeGreaterThanOrEqual(0);
    expect(origin.x + (maxCol + 1) * PREVIEW_CELL).toBeLessThanOrEqual(PREVIEW_BOX);
    expect(origin.y + (maxRow + 1) * PREVIEW_CELL).toBeLessThanOrEqual(PREVIEW_BOX);
  });

  it('centre la pièce O au milieu de la boîte', () => {
    const origin = centeredOrigin(getShape('O'), 100, 50, 120, 24);
    // la pièce O fait 48 px de large : (120 - 48) / 2 = 36 px de marge
    expect(origin.x).toBe(100 + 36);
    expect(origin.y).toBe(50 + 36);
  });
});
