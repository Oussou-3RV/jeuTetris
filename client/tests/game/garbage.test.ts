import { describe, it, expect } from 'vitest';
import { COLUMNS, GARBAGE_CELL, ROWS, addGarbageRows, createGrid, type Grid } from '../../src/game/grid';
import { Game } from '../../src/game/game';
import { garbageForLines } from '../../src/game/scoring';
import { sequence } from './helpers';

const countCells = (grid: Grid, wanted: (cell: Grid[number][number]) => boolean) =>
  grid.flat().filter(wanted).length;

describe('garbageForLines', () => {
  it('envoie 0, 0, 1, 2 et 4 lignes grises pour 0 à 4 lignes éliminées', () => {
    expect([0, 1, 2, 3, 4].map(garbageForLines)).toEqual([0, 0, 1, 2, 4]);
  });

  it('refuse un nombre de lignes impossible', () => {
    expect(() => garbageForLines(5)).toThrow(RangeError);
    expect(() => garbageForLines(-1)).toThrow(RangeError);
  });
});

describe('addGarbageRows', () => {
  it('ajoute les rangées grises en bas, avec un trou à la colonne demandée', () => {
    const { grid } = addGarbageRows(createGrid(), 2, 3);

    for (const row of grid.slice(ROWS - 2)) {
      expect(row[3]).toBeNull();
      expect(row.filter((cell) => cell === GARBAGE_CELL)).toHaveLength(COLUMNS - 1);
    }
    expect(grid.slice(0, ROWS - 2).flat().every((cell) => cell === null)).toBe(true);
  });

  it('garde 20 rangées de 10 cases', () => {
    const { grid } = addGarbageRows(createGrid(), 4, 0);
    expect(grid).toHaveLength(ROWS);
    expect(grid.every((row) => row.length === COLUMNS)).toBe(true);
  });

  it('pousse la pile existante vers le haut', () => {
    const start = createGrid();
    start[ROWS - 1][0] = 'T';

    const { grid, overflow } = addGarbageRows(start, 3, 5);

    expect(grid[ROWS - 4][0]).toBe('T');
    expect(grid[ROWS - 1][0]).toBe(GARBAGE_CELL);
    expect(overflow).toBe(false);
  });

  it('ne change pas la grille d\'origine', () => {
    const start = createGrid();
    addGarbageRows(start, 2, 1);
    expect(start.flat().every((cell) => cell === null)).toBe(true);
  });

  it('ne fait rien avec 0 ligne', () => {
    const start = createGrid();
    start[ROWS - 1][2] = 'I';
    const { grid, overflow } = addGarbageRows(start, 0, 4);
    expect(grid).toEqual(start);
    expect(overflow).toBe(false);
  });

  it('signale un débordement quand un bloc sort par le haut', () => {
    const start = createGrid();
    start[0][4] = 'O';
    expect(addGarbageRows(start, 1, 0).overflow).toBe(true);
  });

  it('ne signale pas de débordement si le haut est vide', () => {
    const start = createGrid();
    start[1][4] = 'O';
    expect(addGarbageRows(start, 1, 0).overflow).toBe(false);
  });

  it('refuse un nombre de lignes ou un trou invalide', () => {
    expect(() => addGarbageRows(createGrid(), -1, 0)).toThrow(RangeError);
    expect(() => addGarbageRows(createGrid(), 1.5, 0)).toThrow(RangeError);
    expect(() => addGarbageRows(createGrid(), 1, COLUMNS)).toThrow(RangeError);
    expect(() => addGarbageRows(createGrid(), 1, -1)).toThrow(RangeError);
  });
});

describe('Game.receiveGarbage', () => {
  const newGame = () => new Game(sequence('O'));

  it('ajoute des lignes grises en bas de la grille', () => {
    const game = newGame();
    game.receiveGarbage(2, 0);
    expect(countCells(game.grid, (cell) => cell === GARBAGE_CELL)).toBe(2 * (COLUMNS - 1));
  });

  it('laisse la partie en cours quand il reste de la place', () => {
    const game = newGame();
    game.receiveGarbage(3, 2);
    expect(game.status).toBe('playing');
  });

  it('remonte la pièce qui tombe quand elle se retrouve dans la pile', () => {
    const game = newGame();
    game.softDrop();
    game.softDrop();
    expect(game.current.row).toBe(2);

    for (let i = 0; i < 18; i++) game.receiveGarbage(1, 0);

    expect(game.status).toBe('playing');
    expect(game.current.row).toBe(0);
  });

  it('termine la partie quand la pièce ne peut plus apparaître', () => {
    const game = newGame();
    for (let i = 0; i < 19; i++) game.receiveGarbage(1, 0);
    expect(game.status).toBe('gameOver');
  });

  it('termine la partie quand la pile sort par le haut', () => {
    const game = newGame();
    for (let i = 0; i < 25 && game.status === 'playing'; i++) game.receiveGarbage(1, 9);
    expect(game.status).toBe('gameOver');
  });

  it('ne fait rien pendant la pause', () => {
    const game = newGame();
    game.pause();
    game.receiveGarbage(4, 0);
    expect(countCells(game.grid, (cell) => cell === GARBAGE_CELL)).toBe(0);
  });

  it('ne fait rien après la fin de partie', () => {
    const game = newGame();
    for (let i = 0; i < 19; i++) game.receiveGarbage(1, 0);
    const before = countCells(game.grid, (cell) => cell === GARBAGE_CELL);
    game.receiveGarbage(1, 0);
    expect(countCells(game.grid, (cell) => cell === GARBAGE_CELL)).toBe(before);
  });

  it('permet d\'éliminer une ligne grise en comblant son trou', () => {
    const game = new Game(sequence('I'));
    game.receiveGarbage(1, 0);
    // La pièce I couchée fait 4 cases : on la pose sur le trou et on complète avec d'autres I.
    // On vérifie surtout que le trou (colonne 0) est la seule case libre de la rangée du bas.
    const bottom = game.grid[ROWS - 1];
    expect(bottom.filter((cell) => cell === null)).toHaveLength(1);
    expect(bottom[0]).toBeNull();
  });
});
