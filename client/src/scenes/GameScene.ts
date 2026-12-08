import Phaser from 'phaser';
import { Game } from '../game/game';
import { getShape } from '../game/pieces';
import { drawGhost, drawGridBackground, drawShape, drawStack } from '../ui/boardView';
import { createButton } from '../ui/button';
import { PALETTE, PIECE_COLORS } from '../ui/colors';
import { actionForKey, isRepeatable, type GameAction } from '../ui/controls';
import type { GameResult } from '../ui/gameResult';
import { paintPause, paintPlay, paintSoundOff, paintSoundOn } from '../ui/icons';
import { ICON_BUTTON_SIZE, IconButton } from '../ui/iconButton';
import { listenToKeys } from '../ui/keyboard';
import {
  CELL_SIZE,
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
const OVERLAY_CENTER_X = GRID_X + GRID_WIDTH / 2;
const OVERLAY_BUTTON_WIDTH = 240;
const ICON_ROW_Y = 494;
const ICON_GAP = 56;

export class GameScene extends Phaser.Scene {
  // Attention : `game` est déjà pris par Phaser, d'où le nom `tetris`.
  private tetris!: Game;
  private pseudo = '';
  private fallTimer = 0;
  private board!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private linesText!: Phaser.GameObjects.Text;
  private pauseButton!: IconButton;
  private soundButton!: IconButton;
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
        this.toggleSound();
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
    this.pauseButton.setIcon(this.tetris.status === 'paused' ? paintPlay : paintPause);
  }

  private resumeGame(): void {
    this.togglePause();
    this.fallTimer = 0;
  }

  // Le voile ne couvre que la grille : le panneau reste visible, avec le bouton lecture pour reprendre.
  private showPauseOverlay(): void {
    const shade = this.add
      .rectangle(GRID_X, GRID_Y, GRID_WIDTH, GRID_HEIGHT, PALETTE.overlay, 0.96)
      .setOrigin(0)
      .setInteractive();
    const title = this.add
      .text(OVERLAY_CENTER_X, 210, 'Pause', textStyle(52, PALETTE.text, 700))
      .setOrigin(0.5);
    const options = { width: OVERLAY_BUTTON_WIDTH };
    const resume = createButton(this, OVERLAY_CENTER_X, 316, 'Reprendre', () => this.resumeGame(), {
      ...options,
      variant: 'primary',
    });
    const restart = createButton(this, OVERLAY_CENTER_X, 380, 'Recommencer', () => this.scene.restart(), options);
    const menu = createButton(this, OVERLAY_CENTER_X, 444, 'Menu principal', () => this.scene.start(SCENES.menu), options);
    this.pauseObjects = [shade, title, resume, restart, menu];
  }

  private hidePauseOverlay(): void {
    this.pauseObjects.forEach((object) => object.destroy());
    this.pauseObjects = [];
  }

  private toggleSound(): void {
    sound.toggleMute();
    this.soundButton.setIcon(sound.isMuted ? paintSoundOff : paintSoundOn);
  }

  // ---------- Panneau de droite ----------

  private createPanel(): void {
    const label = (y: number, text: string) =>
      this.add.text(PANEL_X, y, text, textStyle(16, PALETTE.mutedText));
    const value = (y: number) => this.add.text(PANEL_X, y, '0', textStyle(32, PALETTE.text, 700));

    label(34, 'Suivante');
    label(206, 'Score');
    this.scoreText = value(226);
    label(276, 'Niveau');
    this.levelText = value(296);
    label(346, 'Lignes');
    this.linesText = value(366);

    label(416, 'Joueur');
    this.add.text(PANEL_X, 434, this.pseudo, textStyle(20, PALETTE.text, 600));

    this.createIconButtons();

    const help = ['← →  bouger', '↑  pivoter', '↓  descendre', 'Espace  chute'];
    help.forEach((line, index) => {
      this.add.text(PANEL_X, 560 + index * 20, line, textStyle(14, PALETTE.mutedText));
    });
  }

  // Pause et son : cliquables, avec la touche du clavier écrite dessous.
  private createIconButtons(): void {
    const half = ICON_BUTTON_SIZE / 2;
    const pauseX = PANEL_X + half;
    const soundX = pauseX + ICON_GAP;

    this.pauseButton = new IconButton(this, pauseX, ICON_ROW_Y, paintPause, () => this.togglePause());
    this.soundButton = new IconButton(
      this,
      soundX,
      ICON_ROW_Y,
      sound.isMuted ? paintSoundOff : paintSoundOn,
      () => this.toggleSound(),
    );

    const caption = (x: number, text: string) =>
      this.add.text(x, ICON_ROW_Y + half + 6, text, textStyle(14, PALETTE.mutedText)).setOrigin(0.5, 0);
    caption(pauseX, 'P');
    caption(soundX, 'M');
  }

  // ---------- Dessin ----------

  private render(): void {
    const g = this.board;
    g.clear();

    drawGridBackground(g, GRID_X, GRID_Y, CELL_SIZE);
    drawStack(g, this.tetris.grid, GRID_X, GRID_Y, CELL_SIZE);
    if (this.tetris.status !== 'gameOver') {
      const { current } = this.tetris;
      drawGhost(g, this.tetris.grid, current, GRID_X, GRID_Y, CELL_SIZE);
      const { x, y } = cellToPixel(current.row, current.col);
      drawShape(g, current.shape, x, y, CELL_SIZE, PIECE_COLORS[current.type]);
    }
    this.drawPreview();

    this.scoreText.setText(String(this.tetris.score));
    this.levelText.setText(String(this.tetris.level));
    this.linesText.setText(String(this.tetris.lines));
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
    drawShape(g, shape, origin.x, origin.y, PREVIEW_CELL, PIECE_COLORS[type]);
  }
}
