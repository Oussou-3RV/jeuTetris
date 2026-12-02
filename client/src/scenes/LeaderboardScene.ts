import Phaser from 'phaser';
import { createButton } from '../ui/button';
import { PALETTE } from '../ui/colors';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { SCENES } from '../ui/sceneKeys';
import { textStyle } from '../ui/theme';

const RANKS = 10;
const TABLE_WIDTH = 380;
const FIRST_ROW_Y = 160;
const ROW_HEIGHT = 34;

export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super(SCENES.leaderboard);
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;

    this.add.text(centerX, 80, "Tableau d'honneur", textStyle(40, PALETTE.text, 700)).setOrigin(0.5);
    this.createRows(centerX);
    this.add
      .text(
        centerX,
        FIRST_ROW_Y + RANKS * ROW_HEIGHT + 22,
        'Les 10 meilleurs scores apparaîtront ici\nquand le serveur sera branché.',
        { ...textStyle(16, PALETTE.mutedText), align: 'center' },
      )
      .setOrigin(0.5, 0);

    createButton(this, centerX, 620, 'Retour', () => this.scene.start(SCENES.menu));

    listenToKeys(this, (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') this.scene.start(SCENES.menu);
    });
  }

  // Les dix places sont déjà là : le rang est une vraie suite. Les noms et scores viendront du serveur.
  private createRows(centerX: number): void {
    const left = centerX - TABLE_WIDTH / 2;
    const right = centerX + TABLE_WIDTH / 2;

    for (let rank = 1; rank <= RANKS; rank++) {
      const y = FIRST_ROW_Y + (rank - 1) * ROW_HEIGHT;
      const middle = y + ROW_HEIGHT / 2;

      this.add.rectangle(left, y + ROW_HEIGHT, TABLE_WIDTH, 1, PALETTE.gridLine).setOrigin(0, 0);
      this.add.text(left + 8, middle, String(rank), textStyle(18, PALETTE.mutedText)).setOrigin(0, 0.5);
      this.add.text(right - 8, middle, '-', textStyle(18, PALETTE.mutedText)).setOrigin(1, 0.5);
    }
  }
}
