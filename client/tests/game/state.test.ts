import { describe, it, expect } from 'vitest';
import { COLUMNS, createGrid, type Grid } from '../../src/game/grid';
import { hardDrop } from '../../src/game/movement';
import { getShape, type PieceType } from '../../src/game/pieces';
import { createPlayState, lockCurrentPiece, type PlayState } from '../../src/game/state';
import { sequence } from './helpers';

describe('createPlayState', () => {
  it('démarre avec une grille vide', () => {
    const state = createPlayState(sequence('T', 'I'));
    expect(state.grid.flat().every((c) => c === null)).toBe(true);
  });

  it('tire la pièce courante puis la prochaine pièce du générateur', () => {
    const state = createPlayState(sequence('T', 'I', 'O'));
    expect(state.current.type).toBe('T');
    expect(state.next).toBe('I');
  });

  it('la partie n\'est pas terminée au départ', () => {
    expect(createPlayState(sequence('T', 'I')).isGameOver).toBe(false);
  });
});

describe('lockCurrentPiece', () => {
  const stateWithOAtBottom = (grid: Grid = createGrid(), next: PieceType = 'T'): PlayState => ({
    grid,
    current: { type: 'O', shape: getShape('O'), row: 18, col: 4 },
    next,
    isGameOver: false,
  });

  it('fige la pièce courante dans la grille', () => {
    const { state } = lockCurrentPiece(stateWithOAtBottom(), sequence('L'));
    expect(state.grid[18][4]).toBe('O');
    expect(state.grid[18][5]).toBe('O');
    expect(state.grid[19][4]).toBe('O');
    expect(state.grid[19][5]).toBe('O');
  });

  it('la prochaine pièce devient la pièce courante, en haut de la grille', () => {
    const { state } = lockCurrentPiece(stateWithOAtBottom(), sequence('L'));
    expect(state.current.type).toBe('T');
    expect(state.current.row).toBe(0);
  });

  it('tire une nouvelle prochaine pièce du générateur', () => {
    const { state } = lockCurrentPiece(stateWithOAtBottom(), sequence('L'));
    expect(state.next).toBe('L');
  });

  it('ne modifie pas l\'état d\'origine', () => {
    const original = stateWithOAtBottom();
    lockCurrentPiece(original, sequence('L'));
    expect(original.grid.flat().every((c) => c === null)).toBe(true);
    expect(original.current.type).toBe('O');
    expect(original.next).toBe('T');
  });

  it('enchaîne les pièces dans l\'ordre du générateur', () => {
    const generateur = sequence('T', 'I', 'O', 'Z');
    let state = createPlayState(generateur);

    state = { ...state, current: hardDrop(state.grid, state.current) };
    state = lockCurrentPiece(state, generateur).state;
    expect(state.current.type).toBe('I');
    expect(state.next).toBe('O');

    state = { ...state, current: hardDrop(state.grid, state.current) };
    state = lockCurrentPiece(state, generateur).state;
    expect(state.current.type).toBe('O');
    expect(state.next).toBe('Z');
  });

  it('ne compte aucune ligne quand aucune n\'est complétée', () => {
    expect(lockCurrentPiece(stateWithOAtBottom(), sequence('L')).linesCleared).toBe(0);
  });

  it('supprime et compte une ligne complétée par la pièce', () => {
    const grille = createGrid();
    for (let c = 0; c < COLUMNS; c++) {
      if (c !== 4 && c !== 5) grille[19][c] = 'I';
    }
    const { state, linesCleared } = lockCurrentPiece(stateWithOAtBottom(grille), sequence('L'));
    expect(linesCleared).toBe(1);
    // la moitié haute du O descend d'un rang
    expect(state.grid[19][4]).toBe('O');
    expect(state.grid[19][5]).toBe('O');
    expect(state.grid[18][4]).toBeNull();
    expect(state.grid.flat().filter((c) => c !== null)).toHaveLength(2);
  });
});

describe('fin de partie', () => {
  const stateWithOAtBottom = (grid: Grid, next: PieceType): PlayState => ({
    grid,
    current: { type: 'O', shape: getShape('O'), row: 18, col: 4 },
    next,
    isGameOver: false,
  });

  it('la partie continue quand la nouvelle pièce peut apparaître', () => {
    const { state } = lockCurrentPiece(stateWithOAtBottom(createGrid(), 'O'), sequence('L'));
    expect(state.isGameOver).toBe(false);
  });

  it('la partie se termine quand la nouvelle pièce ne peut pas apparaître', () => {
    const grille = createGrid();
    grille[0][4] = 'I';
    const { state } = lockCurrentPiece(stateWithOAtBottom(grille, 'O'), sequence('L'));
    expect(state.isGameOver).toBe(true);
  });

  it('une pile haute loin de la zone d\'apparition ne termine pas la partie', () => {
    const grille = createGrid();
    grille[0][0] = 'I';
    const { state } = lockCurrentPiece(stateWithOAtBottom(grille, 'O'), sequence('L'));
    expect(state.isGameOver).toBe(false);
  });
});
