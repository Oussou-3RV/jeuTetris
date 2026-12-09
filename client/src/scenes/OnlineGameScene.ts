import Phaser from 'phaser';
import { Game } from '../game/game';
import { createSeededGenerator } from '../game/spawn';
import { getShape } from '../game/pieces';
import { ROWS } from '../game/grid';
import { VersusMatch } from '../net/versus';
import { drawGhost, drawGridBackground, drawShape, drawStack } from '../ui/boardView';
import { createButton } from '../ui/button';
import { PALETTE, PIECE_COLORS } from '../ui/colors';
import { actionForKey, isRepeatable, type GameAction } from '../ui/controls';
import { listenToKeys } from '../ui/keyboard';
import {
  CELL_SIZE,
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
import type { VersusStart } from './LobbyScene';

const MAX_FRAME_MS = 250;
const PREVIEW_Y = 64;
const MINI_CELL = 14;
const MINI_Y = 224;
const OVERLAY_CENTER_X = GRID_X + GRID_WIDTH / 2;

// La partie à deux : ma grille à gauche, la grille de l'adversaire en petit à droite.
// Les deux joueurs reçoivent la même graine : ils voient les mêmes pièces dans le même ordre.
export class OnlineGameScene extends Phaser.Scene {
  private tetris!: Game;
  private match!: VersusMatch;
  private start!: VersusStart;
  private fallTimer = 0;
  private resultShown = false;
  private board!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private linesText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private opponentScore!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.versus);
  }

  init(data: VersusStart): void {
    this.start = data;
  }

  create(): void {
    const { client, seed, opponent } = this.start;
    this.tetris = new Game(createSeededGenerator(seed));
    this.match = new VersusMatch(this.tetris, (message) => client.send(message), opponent);
    this.fallTimer = 0;
    this.resultShown = false;

    this.board = this.add.graphics();
    this.createPanel(opponent);
    listenToKeys(this, (event) => this.onKeyDown(event));

    client.subscribe((event) => {
      if (event.type === 'connectionLost') {
        // Le serveur ne répond plus : on termine la partie côté joueur.
        this.match.receive({ type: 'result', won: false, reason: 'disconnect' });
        return;
      }
      if (this.match.receive(event)) sound.garbageReceived();
    });
    this.events.once('shutdown', () => client.close());

    // Donne tout de suite l'état de départ à l'adversaire.
    this.match.perform(() => undefined);
  }

  update(_time: number, delta: number): void {
    if (!this.match.isOver && this.tetris.status === 'playing') {
      this.fallTimer += Math.min(delta, MAX_FRAME_MS);
      while (this.fallTimer >= this.tetris.dropIntervalMs && this.tetris.status === 'playing') {
        this.fallTimer -= this.tetris.dropIntervalMs;
        this.run(() => this.tetris.tick());
      }
    }
    if (this.match.isOver && !this.resultShown) this.showResult();
    this.render();
  }

  // ---------- Clavier ----------

  private onKeyDown(event: KeyboardEvent): void {
    const action = actionForKey(event.key);
    if (action === undefined || action === 'pause') return;

    event.preventDefault();
    if (event.repeat && !isRepeatable(action)) return;
    this.handleAction(action);
  }

  private handleAction(action: GameAction): void {
    if (this.match.isOver || this.tetris.status !== 'playing') {
      if (action === 'mute') sound.toggleMute();
      return;
    }

    switch (action) {
      case 'mute':
        sound.toggleMute();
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
      case 'pause':
        return;
    }
  }

  private run(action: () => void): void {
    const linesBefore = this.tetris.lines;
    this.match.perform(action);
    const cleared = this.tetris.lines - linesBefore;
    if (cleared > 0) sound.linesCleared(cleared);
  }

  // ---------- Fin de partie ----------

  private showResult(): void {
    const result = this.match.result;
    if (result === undefined) return;
    this.resultShown = true;

    if (result.won) sound.victory();
    else sound.gameOver();

    this.add
      .rectangle(GRID_X, GRID_Y, GRID_WIDTH, GRID_HEIGHT, PALETTE.overlay, 0.96)
      .setOrigin(0)
      .setInteractive();
    this.add
      .text(OVERLAY_CENTER_X, 200, result.won ? 'Victoire' : 'Défaite', textStyle(52, PALETTE.text, 700))
      .setOrigin(0.5);
    this.add
      .text(OVERLAY_CENTER_X, 262, this.reasonText(result.won, result.reason), {
        ...textStyle(18, PALETTE.mutedText),
        align: 'center',
        wordWrap: { width: GRID_WIDTH - 40 },
      })
      .setOrigin(0.5, 0);

    const options = { width: 240 };
    createButton(this, OVERLAY_CENTER_X, 380, 'Rejouer', () => this.scene.start(SCENES.lobby), {
      ...options,
      variant: 'primary',
    });
    createButton(this, OVERLAY_CENTER_X, 444, 'Menu principal', () => this.scene.start(SCENES.menu), options);
  }

  private reasonText(won: boolean, reason: 'gameOver' | 'disconnect'): string {
    if (reason === 'disconnect') {
      return won ? `${this.match.opponent.pseudo} a quitté la partie.` : 'La connexion avec le serveur est perdue.';
    }
    return won ? `${this.match.opponent.pseudo} n'a plus de place.` : 'Votre grille est pleine.';
  }

  // ---------- Panneau de droite ----------

  private createPanel(opponent: string): void {
    const label = (x: number, y: number, text: string) =>
      this.add.text(x, y, text, textStyle(14, PALETTE.mutedText));

    label(PANEL_X, 34, 'Suivante');
    this.add.text(PANEL_X, 198, opponent, textStyle(18, PALETTE.text, 600));
    this.opponentScore = this.add.text(PANEL_X, MINI_Y + ROWS * MINI_CELL + 8, 'Score 0', textStyle(14, PALETTE.mutedText));

    label(PANEL_X, 548, 'Votre score');
    this.scoreText = this.add.text(PANEL_X, 566, '0', textStyle(28, PALETTE.text, 700));
    label(PANEL_X, 606, 'Lignes');
    this.linesText = this.add.text(PANEL_X, 624, '0', textStyle(28, PALETTE.text, 700));
    label(PANEL_X + 80, 606, 'Niveau');
    this.levelText = this.add.text(PANEL_X + 80, 624, '1', textStyle(28, PALETTE.text, 700));

    this.add
      .text(GAME_WIDTH / 2, 654, '← → bouger   ↑ pivoter   ↓ descendre   Espace chute   M son', textStyle(13, PALETTE.mutedText))
      .setOrigin(0.5, 0);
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
    this.drawOpponent();

    this.scoreText.setText(String(this.tetris.score));
    this.linesText.setText(String(this.tetris.lines));
    this.levelText.setText(String(this.tetris.level));
    this.opponentScore.setText(`Score ${this.match.opponent.score}`);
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

  private drawOpponent(): void {
    const g = this.board;
    drawGridBackground(g, PANEL_X, MINI_Y, MINI_CELL, false);
    const grid = this.match.opponent.grid;
    if (grid !== undefined) drawStack(g, grid, PANEL_X, MINI_Y, MINI_CELL);
  }
}
