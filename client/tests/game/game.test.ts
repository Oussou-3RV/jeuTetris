import { describe, it, expect } from 'vitest';
import { COLUMNS } from '../../src/game/grid';
import { Game } from '../../src/game/game';
import { getShape, rotate, type PieceType } from '../../src/game/pieces';
import { sequence } from './helpers';

const newGame = (...types: PieceType[]) => new Game(sequence(...types));

const countBlocks = (game: Game) => game.grid.flat().filter((c) => c !== null).length;

// Déplace la pièce courante vers la colonne voulue, puis la laisse tomber.
const dropAt = (game: Game, col: number) => {
  for (let i = 0; i < COLUMNS && game.current.col > col; i++) game.moveLeft();
  for (let i = 0; i < COLUMNS && game.current.col < col; i++) game.moveRight();
  game.hardDrop();
};

// Cinq pièces O côte à côte remplissent exactement 2 lignes du bas.
const clearTwoLines = (game: Game) => {
  for (const col of [0, 2, 4, 6, 8]) dropAt(game, col);
};

describe('départ de partie', () => {
  it('démarre avec les valeurs initiales', () => {
    const game = newGame('T', 'I', 'O');
    expect(game.current.type).toBe('T');
    expect(game.next).toBe('I');
    expect(game.score).toBe(0);
    expect(game.level).toBe(1);
    expect(game.lines).toBe(0);
    expect(game.status).toBe('playing');
    expect(game.dropIntervalMs).toBe(1000);
    expect(countBlocks(game)).toBe(0);
  });
});

describe('commandes du joueur', () => {
  it('déplace la pièce à gauche et à droite', () => {
    const game = newGame('T');
    game.moveLeft();
    expect(game.current.col).toBe(2);
    game.moveRight();
    game.moveRight();
    expect(game.current.col).toBe(4);
  });

  it('fait pivoter la pièce', () => {
    const game = newGame('T');
    game.rotate();
    expect(game.current.shape).toEqual(rotate(getShape('T')));
  });

  it('descend la pièce d\'un rang à chaque tick', () => {
    const game = newGame('T');
    game.tick();
    expect(game.current.row).toBe(1);
  });

  it('descend la pièce d\'un rang avec softDrop', () => {
    const game = newGame('T');
    game.softDrop();
    expect(game.current.row).toBe(1);
  });

  it('fige la pièce quand elle ne peut plus descendre', () => {
    const game = newGame('O');
    for (let i = 0; i < 18; i++) game.tick();
    expect(game.current.row).toBe(18);
    expect(countBlocks(game)).toBe(0);

    game.tick();
    expect(countBlocks(game)).toBe(4);
    expect(game.current.row).toBe(0);
  });

  it('hardDrop fait tomber la pièce et la fige tout de suite', () => {
    const game = newGame('O', 'T');
    game.hardDrop();
    expect(game.grid[18][4]).toBe('O');
    expect(game.grid[19][5]).toBe('O');
    expect(countBlocks(game)).toBe(4);
    expect(game.current.type).toBe('T');
    expect(game.current.row).toBe(0);
    expect(game.score).toBe(0);
  });
});

describe('score et niveaux', () => {
  it('2 lignes au niveau 1 rapportent 300 points', () => {
    const game = newGame('O');
    clearTwoLines(game);
    expect(game.score).toBe(300);
    expect(game.lines).toBe(2);
    expect(game.level).toBe(1);
    expect(countBlocks(game)).toBe(0);
  });

  it('passe au niveau 2 après 10 lignes et accélère la chute', () => {
    const game = newGame('O');
    for (let i = 0; i < 5; i++) clearTwoLines(game);
    expect(game.lines).toBe(10);
    expect(game.score).toBe(1500);
    expect(game.level).toBe(2);
    expect(game.dropIntervalMs).toBe(920);
  });

  it('multiplie les points par le nouveau niveau', () => {
    const game = newGame('O');
    for (let i = 0; i < 5; i++) clearTwoLines(game);
    clearTwoLines(game);
    expect(game.score).toBe(1500 + 600);
    expect(game.lines).toBe(12);
  });
});

describe('fin de partie', () => {
  it('se termine quand la pile atteint le haut de la grille', () => {
    const game = newGame('O');
    for (let i = 0; i < 9; i++) game.hardDrop();
    expect(game.status).toBe('playing');

    game.hardDrop();
    expect(game.status).toBe('gameOver');
  });

  it('ignore les commandes une fois la partie terminée', () => {
    let tirages = 0;
    const game = new Game(() => {
      tirages++;
      return 'O';
    });
    for (let i = 0; i < 10; i++) game.hardDrop();
    expect(game.status).toBe('gameOver');

    const avant = tirages;
    game.hardDrop();
    game.tick();
    game.pause();
    game.resume();
    expect(tirages).toBe(avant);
    expect(game.status).toBe('gameOver');
  });

  it('restart relance une partie neuve', () => {
    const game = newGame('O');
    for (let i = 0; i < 10; i++) game.hardDrop();
    expect(game.status).toBe('gameOver');

    game.restart();
    expect(game.status).toBe('playing');
    expect(game.score).toBe(0);
    expect(game.lines).toBe(0);
    expect(game.level).toBe(1);
    expect(countBlocks(game)).toBe(0);
  });

  it('restart remet aussi le score à zéro en cours de partie', () => {
    const game = newGame('O');
    clearTwoLines(game);
    expect(game.score).toBe(300);
    game.restart();
    expect(game.score).toBe(0);
    expect(game.lines).toBe(0);
  });
});

describe('pause', () => {
  it('bloque les commandes pendant la pause', () => {
    const game = newGame('T');
    game.pause();
    expect(game.status).toBe('paused');

    game.tick();
    game.moveLeft();
    game.rotate();
    game.hardDrop();
    expect(game.current.row).toBe(0);
    expect(game.current.col).toBe(3);
    expect(game.current.shape).toEqual(getShape('T'));
    expect(countBlocks(game)).toBe(0);
  });

  it('reprend la partie après resume', () => {
    const game = newGame('T');
    game.pause();
    game.resume();
    expect(game.status).toBe('playing');
    game.tick();
    expect(game.current.row).toBe(1);
  });

  it('togglePause alterne entre pause et jeu', () => {
    const game = newGame('T');
    game.togglePause();
    expect(game.status).toBe('paused');
    game.togglePause();
    expect(game.status).toBe('playing');
  });
});
