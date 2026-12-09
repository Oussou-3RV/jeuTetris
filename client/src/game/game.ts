import { addGarbageRows, collides, type Grid } from './grid';
import {
  canMoveDown,
  hardDrop as dropToBottom,
  moveDown,
  moveLeft as movePieceLeft,
  moveRight as movePieceRight,
  rotatePiece,
  type ActivePiece,
} from './movement';
import type { PieceType } from './pieces';
import { dropIntervalMs, levelForLines, pointsForLines } from './scoring';
import { createRandomGenerator, type PieceGenerator } from './spawn';
import { createPlayState, lockCurrentPiece, type PlayState } from './state';

export type GameStatus = 'playing' | 'paused' | 'gameOver';

// Une partie de Tetris. L'interface (Phaser) n'appelle que ces méthodes et lit ces
// propriétés : toutes les règles du jeu restent ici, sans aucun affichage.
export class Game {
  private readonly generator: PieceGenerator;
  private playState: PlayState;
  private totalScore = 0;
  private totalLines = 0;
  private currentStatus: GameStatus = 'playing';

  constructor(generator: PieceGenerator = createRandomGenerator()) {
    this.generator = generator;
    this.playState = createPlayState(generator);
  }

  get grid(): Grid {
    return this.playState.grid;
  }

  get current(): ActivePiece {
    return this.playState.current;
  }

  get next(): PieceType {
    return this.playState.next;
  }

  get score(): number {
    return this.totalScore;
  }

  get lines(): number {
    return this.totalLines;
  }

  get level(): number {
    return levelForLines(this.totalLines);
  }

  get status(): GameStatus {
    return this.currentStatus;
  }

  get dropIntervalMs(): number {
    return dropIntervalMs(this.level);
  }

  moveLeft(): void {
    this.changeCurrentPiece(movePieceLeft);
  }

  moveRight(): void {
    this.changeCurrentPiece(movePieceRight);
  }

  rotate(): void {
    this.changeCurrentPiece(rotatePiece);
  }

  // Appelée par la minuterie du jeu : fait descendre la pièce d'un rang (gravité).
  tick(): void {
    this.stepDown();
  }

  // Le joueur accélère la chute : même effet qu'un tick, déclenché au clavier.
  softDrop(): void {
    this.stepDown();
  }

  // Fait tomber la pièce jusqu'en bas et la fige tout de suite.
  hardDrop(): void {
    if (!this.isPlaying()) return;
    this.changeCurrentPiece(dropToBottom);
    this.lock();
  }

  // Reçoit des lignes grises de l'adversaire. La pièce qui tombe est remontée si elle se retrouve
  // dans la pile ; si elle ne peut plus apparaître ou si la pile sort par le haut, la partie est perdue.
  receiveGarbage(count: number, holeColumn: number): void {
    if (!this.isPlaying()) return;

    const { grid, overflow } = addGarbageRows(this.playState.grid, count, holeColumn);
    let current = this.playState.current;
    while (collides(grid, current.shape, current.row, current.col) && current.row > 0) {
      current = { ...current, row: current.row - 1 };
    }

    const isStuck = collides(grid, current.shape, current.row, current.col);
    this.playState = { ...this.playState, grid, current };
    if (overflow || isStuck) {
      this.playState = { ...this.playState, isGameOver: true };
      this.currentStatus = 'gameOver';
    }
  }

  pause(): void {
    if (this.currentStatus === 'playing') this.currentStatus = 'paused';
  }

  resume(): void {
    if (this.currentStatus === 'paused') this.currentStatus = 'playing';
  }

  togglePause(): void {
    if (this.currentStatus === 'playing') this.pause();
    else this.resume();
  }

  restart(): void {
    this.playState = createPlayState(this.generator);
    this.totalScore = 0;
    this.totalLines = 0;
    this.currentStatus = 'playing';
  }

  private isPlaying(): boolean {
    return this.currentStatus === 'playing';
  }

  private changeCurrentPiece(change: (grid: Grid, piece: ActivePiece) => ActivePiece): void {
    if (!this.isPlaying()) return;
    const { grid, current } = this.playState;
    this.playState = { ...this.playState, current: change(grid, current) };
  }

  private stepDown(): void {
    if (!this.isPlaying()) return;
    const { grid, current } = this.playState;
    if (canMoveDown(grid, current)) {
      this.playState = { ...this.playState, current: moveDown(grid, current) };
    } else {
      this.lock();
    }
  }

  private lock(): void {
    const { state, linesCleared } = lockCurrentPiece(this.playState, this.generator);
    // Les points utilisent le niveau en cours avant d'ajouter ces lignes.
    this.totalScore += pointsForLines(linesCleared, this.level);
    this.totalLines += linesCleared;
    this.playState = state;
    if (state.isGameOver) this.currentStatus = 'gameOver';
  }
}
