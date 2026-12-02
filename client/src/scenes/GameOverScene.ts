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

    this.add.text(centerX, 120, 'Fin de partie', textStyle(52, PALETTE.text, 700)).setOrigin(0.5);
    this.add.text(centerX, 190, pseudo, textStyle(24, PALETTE.mutedText)).setOrigin(0.5);
    this.add.text(centerX, 262, 'Score', textStyle(18, PALETTE.mutedText)).setOrigin(0.5);
    this.add.text(centerX, 322, String(score), textStyle(80, PALETTE.text, 700)).setOrigin(0.5);
    this.add
      .text(
        centerX,
        392,
        `${lines} ligne${lines > 1 ? 's' : ''} au niveau ${level}`,
        textStyle(20, PALETTE.text),
      )
      .setOrigin(0.5);

    createButton(this, centerX, 490, 'Rejouer', () => this.replay(), { variant: 'primary' });
    createButton(this, centerX, 554, 'Menu principal', () => this.scene.start(SCENES.menu));
    this.add
      .text(centerX, 616, 'Entrée pour rejouer, Échap pour le menu', textStyle(15, PALETTE.mutedText))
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
