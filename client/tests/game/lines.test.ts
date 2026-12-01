import { describe, it, expect } from 'vitest';
import { COLUMNS, ROWS, createGrid, type Grid } from '../../src/game/grid';
import { findFullRows, clearFullLines } from '../../src/game/lines';

const fillRow = (grid: Grid, row: number, hole?: number) => {
  for (let c = 0; c < COLUMNS; c++) {
    if (c !== hole) grid[row][c] = 'I';
  }
};

describe('findFullRows', () => {
  it('ne trouve rien dans une grille vide', () => {
    expect(findFullRows(createGrid())).toEqual([]);
  });

  it('trouve une ligne pleine', () => {
    const grille = createGrid();
    fillRow(grille, 19);
    expect(findFullRows(grille)).toEqual([19]);
  });

  it('ignore une ligne qui a un trou', () => {
    const grille = createGrid();
    fillRow(grille, 19, 4);
    expect(findFullRows(grille)).toEqual([]);
  });

  it('trouve plusieurs lignes non adjacentes', () => {
    const grille = createGrid();
    fillRow(grille, 15);
    fillRow(grille, 19);
    expect(findFullRows(grille)).toEqual([15, 19]);
  });
});

describe('clearFullLines', () => {
  it('ne change rien quand aucune ligne n\'est pleine', () => {
    const grille = createGrid();
    grille[19][0] = 'T';
    const resultat = clearFullLines(grille);
    expect(resultat.grid).toEqual(grille);
    expect(resultat.linesCleared).toBe(0);
  });

  it('supprime une ligne pleine', () => {
    const grille = createGrid();
    fillRow(grille, 19);
    const resultat = clearFullLines(grille);
    expect(resultat.linesCleared).toBe(1);
    expect(resultat.grid.flat().every((c) => c === null)).toBe(true);
  });

  it('garde la taille de la grille', () => {
    const grille = createGrid();
    fillRow(grille, 19);
    const { grid } = clearFullLines(grille);
    expect(grid).toHaveLength(ROWS);
    expect(grid.every((ligne) => ligne.length === COLUMNS)).toBe(true);
  });

  it('fait descendre les blocs du dessus d\'un rang', () => {
    const grille = createGrid();
    grille[18][3] = 'T';
    fillRow(grille, 19);
    const { grid } = clearFullLines(grille);
    expect(grid[19][3]).toBe('T');
    expect(grid[18][3]).toBeNull();
  });

  it.each([1, 2, 3, 4])('supprime %i lignes d\'un coup', (n) => {
    const grille = createGrid();
    grille[ROWS - n - 1][0] = 'L';
    for (let i = 0; i < n; i++) fillRow(grille, ROWS - 1 - i);

    const resultat = clearFullLines(grille);
    expect(resultat.linesCleared).toBe(n);
    expect(resultat.grid[ROWS - 1][0]).toBe('L');
  });

  it('gère des lignes pleines non adjacentes', () => {
    const grille = createGrid();
    grille[16][5] = 'L';
    fillRow(grille, 17);
    grille[18][0] = 'Z';
    fillRow(grille, 19);

    const { grid, linesCleared } = clearFullLines(grille);
    expect(linesCleared).toBe(2);
    expect(grid[19][0]).toBe('Z');
    expect(grid[18][5]).toBe('L');
    expect(grid.flat().filter((c) => c !== null)).toHaveLength(2);
  });

  it('ne supprime pas une ligne avec un trou', () => {
    const grille = createGrid();
    fillRow(grille, 19, 4);
    const resultat = clearFullLines(grille);
    expect(resultat.linesCleared).toBe(0);
    expect(resultat.grid[19][4]).toBeNull();
  });

  it('ne modifie pas la grille d\'origine', () => {
    const grille = createGrid();
    fillRow(grille, 19);
    clearFullLines(grille);
    expect(findFullRows(grille)).toEqual([19]);
  });
});
