import { describe, it, expect } from 'vitest';
import { COLUMNS, GARBAGE_CELL, ROWS, createGrid } from '../../src/game/grid';
import { spawnPiece } from '../../src/game/spawn';
import { decodeSnapshot, encodeSnapshot } from '../../src/game/snapshot';

describe('encodeSnapshot', () => {
  it('donne 20 textes de 10 caractères', () => {
    const rows = encodeSnapshot(createGrid());
    expect(rows).toHaveLength(ROWS);
    expect(rows.every((row) => row.length === COLUMNS)).toBe(true);
  });

  it('écrit « . » pour une case vide', () => {
    expect(encodeSnapshot(createGrid()).every((row) => row === '.'.repeat(COLUMNS))).toBe(true);
  });

  it('écrit la lettre de la pièce et « G » pour une ligne grise', () => {
    const grid = createGrid();
    grid[ROWS - 1][0] = 'T';
    grid[ROWS - 1][1] = GARBAGE_CELL;
    expect(encodeSnapshot(grid)[ROWS - 1]).toBe('TG........');
  });

  it('dessine aussi la pièce qui tombe', () => {
    const rows = encodeSnapshot(createGrid(), spawnPiece('O'));
    expect(rows[0]).toBe('....OO....');
    expect(rows[1]).toBe('....OO....');
  });

  it('ignore les cases hors de la grille d\'une pièce', () => {
    const piece = { ...spawnPiece('I'), row: -1, col: 8 };
    expect(() => encodeSnapshot(createGrid(), piece)).not.toThrow();
  });
});

describe('decodeSnapshot', () => {
  it('relit ce que encodeSnapshot a écrit', () => {
    const grid = createGrid();
    grid[5][3] = 'S';
    grid[ROWS - 1][9] = GARBAGE_CELL;
    expect(decodeSnapshot(encodeSnapshot(grid))).toEqual(grid);
  });

  it.each([
    ['pas un tableau', 'abc'],
    ['pas de valeur', undefined],
    ['trop peu de rangées', Array(ROWS - 1).fill('.'.repeat(COLUMNS))],
    ['trop de rangées', Array(ROWS + 1).fill('.'.repeat(COLUMNS))],
    ['une rangée trop courte', [...Array(ROWS - 1).fill('.'.repeat(COLUMNS)), '...']],
    ['une rangée qui n\'est pas du texte', [...Array(ROWS - 1).fill('.'.repeat(COLUMNS)), 42]],
    ['un caractère inconnu', [...Array(ROWS - 1).fill('.'.repeat(COLUMNS)), '.....X....']],
    ['une balise', [...Array(ROWS - 1).fill('.'.repeat(COLUMNS)), '<script>.']],
  ])('refuse un format incorrect : %s', (_name, rows) => {
    expect(decodeSnapshot(rows)).toBeUndefined();
  });
});
