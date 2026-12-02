import Phaser from 'phaser';
import { createButton } from '../ui/button';
import { PALETTE } from '../ui/colors';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { SCENES } from '../ui/sceneKeys';
import { textStyle } from '../ui/theme';

export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super(SCENES.leaderboard);
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;

    this.add.text(centerX, 100, "TABLEAU D'HONNEUR", textStyle(40)).setOrigin(0.5);
    this.add
      .text(
        centerX,
        260,
        'Le classement des 10 meilleurs scores\nsera affiché ici une fois le serveur branché.',
        { ...textStyle(18, PALETTE.mutedText), align: 'center' },
      )
      .setOrigin(0.5);

    createButton(this, centerX, 560, 'Retour', () => this.scene.start(SCENES.menu));

    listenToKeys(this, (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') this.scene.start(SCENES.menu);
    });
  }
}
