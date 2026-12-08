import Phaser from 'phaser';
import { createButton } from '../ui/button';
import { PALETTE } from '../ui/colors';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { SCENES } from '../ui/sceneKeys';
import { textStyle } from '../ui/theme';

// Un jeu web ne peut pas fermer lui-même l'onglet : on affiche un au revoir.
export class GoodbyeScene extends Phaser.Scene {
  constructor() {
    super(SCENES.goodbye);
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;

    this.add.text(centerX, 240, "Merci d'avoir joué !", textStyle(40, PALETTE.text, 700)).setOrigin(0.5);
    this.add
      .text(centerX, 306, 'Vous pouvez fermer cet onglet.', textStyle(20, PALETTE.mutedText))
      .setOrigin(0.5);

    createButton(this, centerX, 440, 'Retour au menu', () => this.scene.start(SCENES.menu), {
      variant: 'primary',
    });

    listenToKeys(this, (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') this.scene.start(SCENES.menu);
    });
  }
}
