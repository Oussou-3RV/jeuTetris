import { collides, createGrid, lockPiece, type Grid } from './grid';
import { clearFullLines } from './lines';
import type { ActivePiece } from './movement';
import type { PieceType } from './pieces';
import { spawnPiece, type PieceGenerator } from './spawn';

export type PlayState = {
  grid: Grid;
  current: ActivePiece;
  next: PieceType;
  isGameOver: boolean;
};

export type LockResult = {
  state: PlayState;
  linesCleared: number;
};

export function createPlayState(generator: PieceGenerator): PlayState {
  return {
    grid: createGrid(),
    current: spawnPiece(generator()),
    next: generator(),
    isGameOver: false,
  };
}

// Fige la pièce courante, supprime les lignes complètes, puis fait apparaître la
// prochaine pièce. Si elle n'a pas la place d'apparaître, la partie est terminée.
export function lockCurrentPiece(state: PlayState, generator: PieceGenerator): LockResult {
  const { current } = state;
  const lockedGrid = lockPiece(state.grid, current.shape, current.type, current.row, current.col);
  const { grid, linesCleared } = clearFullLines(lockedGrid);

  const spawned = spawnPiece(state.next);
  const isGameOver = collides(grid, spawned.shape, spawned.row, spawned.col);

  return {
    state: { grid, current: spawned, next: generator(), isGameOver },
    linesCleared,
  };
}
