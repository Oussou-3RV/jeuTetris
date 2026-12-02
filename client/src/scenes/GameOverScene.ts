import Phaser from 'phaser';
import { createButton } from '../ui/button';
import { PALETTE } from '../ui/colors';
import type { GameResult } from '../ui/gameResult';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { SCENES } from '../ui/sceneKeys';
import { textStyle } from '../ui/theme';

const EMPTY_RESULT: GameResult = { pseudo: '', score: 0, level: 1, lines: 0 };

export class GameOverScene extends Phaser.Scene {
  private result: GameResult = EMPTY_RESULT;

  constructor() {
    super(SCENES.gameOver);
  }

  init(data: Partial<GameResult>): void {
    this.result = { ...EMPTY_RESULT, ...data };
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;
    const { pseudo, score, level, lines } = this.result;

    this.add.text(centerX, 120, 'FIN DE PARTIE', textStyle(48)).setOrigin(0.5);
    this.add.text(centerX, 210, pseudo, textStyle(22, PALETTE.mutedText)).setOrigin(0.5);
    this.add.text(centerX, 260, 'SCORE', textStyle(14, PALETTE.mutedText)).setOrigin(0.5);
    this.add.text(centerX, 305, String(score), textStyle(64)).setOrigin(0.5);
    this.add
      .text(centerX, 365, `Niveau ${level}  ·  ${lines} ligne${lines > 1 ? 's' : ''}`, textStyle(18))
      .setOrigin(0.5);

    createButton(this, centerX, 470, 'Rejouer', () => this.replay());
    createButton(this, centerX, 540, 'Menu principal', () => this.scene.start(SCENES.menu));
    this.add
      .text(centerX, 610, 'Entrée : rejouer   Échap : menu', textStyle(14, PALETTE.mutedText))
      .setOrigin(0.5);

    listenToKeys(this, (event) => {
      if (event.key === 'Enter') this.replay();
      if (event.key === 'Escape') this.scene.start(SCENES.menu);
    });
  }

  private replay(): void {
    this.scene.start(SCENES.game);
  }
}
