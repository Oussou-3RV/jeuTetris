import { describe, it, expect } from 'vitest';
import { TITLE_HEIGHT_IN_CELLS, titleCells, titleWidthInCells } from '../../src/ui/titleBlocks';

describe('titleWidthInCells', () => {
  it('compte 5 cases par lettre et 1 case entre les lettres', () => {
    expect(titleWidthInCells('T')).toBe(5);
    expect(titleWidthInCells('TETRIS')).toBe(35);
  });
});

describe('titleCells', () => {
  const cells = titleCells('TETRIS');

  it('dessine le mot avec 74 blocs', () => {
    expect(cells).toHaveLength(74);
  });

  it('reste dans la zone du mot', () => {
    for (const cell of cells) {
      expect(cell.col).toBeGreaterThanOrEqual(0);
      expect(cell.col).toBeLessThan(titleWidthInCells('TETRIS'));
      expect(cell.row).toBeGreaterThanOrEqual(0);
      expect(cell.row).toBeLessThan(TITLE_HEIGHT_IN_CELLS);
    }
  });

  it('ne met jamais deux blocs sur la même case', () => {
    const keys = new Set(cells.map((cell) => `${cell.col},${cell.row}`));
    expect(keys.size).toBe(cells.length);
  });

  it('numérote les lettres de 0 à 5 et les garde séparées par une colonne vide', () => {
    expect(new Set(cells.map((cell) => cell.letter))).toEqual(new Set([0, 1, 2, 3, 4, 5]));
    const gapColumns = [5, 11, 17, 23, 29];
    expect(cells.some((cell) => gapColumns.includes(cell.col))).toBe(false);
  });

  it('dessine la barre du haut du T sur ses 5 colonnes', () => {
    const topOfFirstT = cells.filter((cell) => cell.letter === 0 && cell.row === 0);
    expect(topOfFirstT.map((cell) => cell.col).sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('refuse une lettre qui n\'est pas dessinée', () => {
    expect(() => titleCells('TX')).toThrow(RangeError);
  });
});
