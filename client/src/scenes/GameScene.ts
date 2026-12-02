import Phaser from 'phaser';
import { Game } from '../game/game';
import { COLUMNS, ROWS } from '../game/grid';
import { hardDrop as dropToBottom } from '../game/movement';
import { getShape, type Shape } from '../game/pieces';
import { createButton } from '../ui/button';
import { PALETTE, PIECE_COLORS } from '../ui/colors';
import { actionForKey, isRepeatable, type GameAction } from '../ui/controls';
import type { GameResult } from '../ui/gameResult';
import { listenToKeys } from '../ui/keyboard';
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
} from '../ui/layout';
import { SCENES } from '../ui/sceneKeys';
import { sound } from '../ui/sound';
import { textStyle } from '../ui/theme';

// Après un long arrêt (onglet caché), on évite de faire tomber la pièce de plusieurs rangs d'un coup.
const MAX_FRAME_MS = 250;
const GAME_OVER_DELAY_MS = 900;
const PREVIEW_Y = 64;

export class GameScene extends Phaser.Scene {
  // Attention : `game` est déjà pris par Phaser, d'où le nom `tetris`.
  private tetris!: Game;
  private pseudo = '';
  private fallTimer = 0;
  private board!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private linesText!: Phaser.GameObjects.Text;
  private soundText!: Phaser.GameObjects.Text;
  private pauseObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super(SCENES.game);
  }

  create(): void {
    this.tetris = new Game();
    this.pseudo = (this.registry.get('pseudo') as string | undefined) ?? 'Joueur';
    this.fallTimer = 0;
    this.pauseObjects = [];

    this.board = this.add.graphics();
    this.createPanel();
    listenToKeys(this, (event) => this.onKeyDown(event));
  }

  update(_time: number, delta: number): void {
    if (this.tetris.status === 'playing') {
      this.fallTimer += Math.min(delta, MAX_FRAME_MS);
      while (this.fallTimer >= this.tetris.dropIntervalMs && this.tetris.status === 'playing') {
        this.fallTimer -= this.tetris.dropIntervalMs;
        this.run(() => this.tetris.tick());
      }
    }
    this.render();
  }

  // ---------- Clavier et actions ----------

  private onKeyDown(event: KeyboardEvent): void {
    const action = actionForKey(event.key);
    if (action === undefined) return;

    event.preventDefault();
    if (event.repeat && !isRepeatable(action)) return;
    this.handleAction(action);
  }

  private handleAction(action: GameAction): void {
    switch (action) {
      case 'mute':
        sound.toggleMute();
        this.refreshSoundLabel();
        return;
      case 'pause':
        this.togglePause();
        return;
      case 'left':
        this.run(() => this.tetris.moveLeft());
        return;
      case 'right':
        this.run(() => this.tetris.moveRight());
        return;
      case 'rotate': {
        const before = this.tetris.current.shape;
        this.run(() => this.tetris.rotate());
        if (this.tetris.current.shape !== before) sound.rotate();
        return;
      }
      case 'softDrop':
        this.run(() => this.tetris.softDrop());
        this.fallTimer = 0;
        return;
      case 'hardDrop':
        this.run(() => this.tetris.hardDrop());
        this.fallTimer = 0;
        return;
    }
  }

  // Exécute une action sur la partie, puis joue les sons et réagit à la fin de partie.
  private run(action: () => void): void {
    const linesBefore = this.tetris.lines;
    const wasOver = this.tetris.status === 'gameOver';

    action();

    const cleared = this.tetris.lines - linesBefore;
    if (cleared > 0) sound.linesCleared(cleared);
    if (!wasOver && this.tetris.status === 'gameOver') this.onGameOver();
  }

  private onGameOver(): void {
    sound.gameOver();
    const result: GameResult = {
      pseudo: this.pseudo,
      score: this.tetris.score,
      level: this.tetris.level,
      lines: this.tetris.lines,
    };
    // Petite pause pour voir la grille pleine avant l'écran de fin.
    this.time.delayedCall(GAME_OVER_DELAY_MS, () => this.scene.start(SCENES.gameOver, result));
  }

  // ---------- Pause ----------

  private togglePause(): void {
    if (this.tetris.status === 'gameOver') return;
    this.tetris.togglePause();
    if (this.tetris.status === 'paused') this.showPauseOverlay();
    else this.hidePauseOverlay();
  }

  private resumeGame(): void {
    this.tetris.resume();
    this.fallTimer = 0;
    this.hidePauseOverlay();
  }

  private showPauseOverlay(): void {
    const centerX = GAME_WIDTH / 2;
    const shade = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, PALETTE.overlay, 0.85)
      .setOrigin(0);
    const title = this.add.text(centerX, 200, 'PAUSE', textStyle(56)).setOrigin(0.5);
    const resume = createButton(this, centerX, 320, 'Reprendre', () => this.resumeGame());
    const restart = createButton(this, centerX, 390, 'Recommencer', () => this.scene.restart());
    const menu = createButton(this, centerX, 460, 'Menu principal', () =>
      this.scene.start(SCENES.menu),
    );
    this.pauseObjects = [shade, title, resume, restart, menu];
  }

  private hidePauseOverlay(): void {
    this.pauseObjects.forEach((object) => object.destroy());
    this.pauseObjects = [];
  }

  // ---------- Panneau de droite ----------

  private createPanel(): void {
    const label = (y: number, text: string) =>
      this.add.text(PANEL_X, y, text, textStyle(14, PALETTE.mutedText));

    label(40, 'SUIVANTE');
    label(220, 'SCORE');
    this.scoreText = this.add.text(PANEL_X, 242, '0', textStyle(30));
    label(300, 'NIVEAU');
    this.levelText = this.add.text(PANEL_X, 322, '1', textStyle(30));
    label(380, 'LIGNES');
    this.linesText = this.add.text(PANEL_X, 402, '0', textStyle(30));

    this.add.text(PANEL_X, 452, `Joueur : ${this.pseudo}`, textStyle(14, PALETTE.mutedText));

    const help = ['← → : bouger', '↑ : pivoter', '↓ : descendre', 'Espace : chute', 'P : pause'];
    help.forEach((line, index) => {
      this.add.text(PANEL_X, 500 + index * 22, line, textStyle(14, PALETTE.mutedText));
    });
    this.soundText = this.add.text(PANEL_X, 500 + help.length * 22, '', textStyle(14, PALETTE.mutedText));
    this.refreshSoundLabel();
  }

  private refreshSoundLabel(): void {
    this.soundText.setText(sound.isMuted ? 'M : son (coupé)' : 'M : son (activé)');
  }

  // ---------- Dessin ----------

  private render(): void {
    const g = this.board;
    g.clear();

    this.drawGrid();
    this.drawStack();
    if (this.tetris.status !== 'gameOver') {
      this.drawGhost();
      const { x, y } = cellToPixel(this.tetris.current.row, this.tetris.current.col);
      this.drawShape(this.tetris.current.shape, x, y, CELL_SIZE, PIECE_COLORS[this.tetris.current.type]);
    }
    this.drawPreview();

    this.scoreText.setText(String(this.tetris.score));
    this.levelText.setText(String(this.tetris.level));
    this.linesText.setText(String(this.tetris.lines));
  }

  private drawGrid(): void {
    const g = this.board;
    g.fillStyle(PALETTE.panel, 1);
    g.fillRect(GRID_X, GRID_Y, GRID_WIDTH, GRID_HEIGHT);

    g.lineStyle(1, PALETTE.gridLine, 1);
    for (let col = 1; col < COLUMNS; col++) {
      g.lineBetween(GRID_X + col * CELL_SIZE, GRID_Y, GRID_X + col * CELL_SIZE, GRID_Y + GRID_HEIGHT);
    }
    for (let row = 1; row < ROWS; row++) {
      g.lineBetween(GRID_X, GRID_Y + row * CELL_SIZE, GRID_X + GRID_WIDTH, GRID_Y + row * CELL_SIZE);
    }

    g.lineStyle(2, PALETTE.border, 1);
    g.strokeRect(GRID_X - 1, GRID_Y - 1, GRID_WIDTH + 2, GRID_HEIGHT + 2);
  }

  private drawStack(): void {
    this.tetris.grid.forEach((line, row) => {
      line.forEach((cell, col) => {
        if (cell === null) return;
        const { x, y } = cellToPixel(row, col);
        this.drawCell(x, y, CELL_SIZE, PIECE_COLORS[cell]);
      });
    });
  }

  // Contour qui montre où la pièce tomberait.
  private drawGhost(): void {
    const { grid, current } = this.tetris;
    const landing = dropToBottom(grid, current);
    if (landing.row === current.row) return;

    this.board.lineStyle(1, PALETTE.ghost, 1);
    landing.shape.forEach((line, r) => {
      line.forEach((cell, c) => {
        if (cell === 0) return;
        const { x, y } = cellToPixel(landing.row + r, landing.col + c);
        this.board.strokeRect(x + 3, y + 3, CELL_SIZE - 6, CELL_SIZE - 6);
      });
    });
  }

  private drawPreview(): void {
    const g = this.board;
    g.fillStyle(PALETTE.panel, 1);
    g.fillRect(PANEL_X, PREVIEW_Y, PREVIEW_BOX, PREVIEW_BOX);
    g.lineStyle(2, PALETTE.border, 1);
    g.strokeRect(PANEL_X, PREVIEW_Y, PREVIEW_BOX, PREVIEW_BOX);

    const type = this.tetris.next;
    const shape = getShape(type);
    const origin = centeredOrigin(shape, PANEL_X, PREVIEW_Y, PREVIEW_BOX, PREVIEW_CELL);
    this.drawShape(shape, origin.x, origin.y, PREVIEW_CELL, PIECE_COLORS[type]);
  }

  private drawShape(shape: Shape, originX: number, originY: number, cell: number, color: number): void {
    shape.forEach((line, r) => {
      line.forEach((value, c) => {
        if (value === 0) return;
        this.drawCell(originX + c * cell, originY + r * cell, cell, color);
      });
    });
  }

  private drawCell(x: number, y: number, size: number, color: number): void {
    this.board.fillStyle(color, 1);
    this.board.fillRect(x + 1, y + 1, size - 2, size - 2);
  }
}
