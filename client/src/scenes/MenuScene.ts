import Phaser from 'phaser';
import { createButton } from '../ui/button';
import { PALETTE } from '../ui/colors';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import {
  PSEUDO_MAX_LENGTH,
  appendChar,
  isValidPseudo,
  normalizePseudo,
  removeLastChar,
} from '../ui/pseudo';
import { SCENES } from '../ui/sceneKeys';
import { sound } from '../ui/sound';
import { textStyle } from '../ui/theme';

const CURSOR_BLINK_MS = 500;

export class MenuScene extends Phaser.Scene {
  private pseudo = '';
  private showError = false;
  private cursorVisible = true;
  private pseudoText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private playButton!: Phaser.GameObjects.Text;
  private soundButton!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.menu);
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;
    this.pseudo = (this.registry.get('pseudo') as string | undefined) ?? '';
    this.showError = false;
    this.cursorVisible = true;

    this.add.text(centerX, 110, 'TETRIS', textStyle(72)).setOrigin(0.5);
    this.add
      .text(centerX, 200, 'Entrez votre pseudo', textStyle(18, PALETTE.mutedText))
      .setOrigin(0.5);
    this.pseudoText = this.add.text(centerX, 245, '', textStyle(34)).setOrigin(0.5);
    this.hintText = this.add.text(centerX, 290, '', textStyle(14, PALETTE.mutedText)).setOrigin(0.5);

    this.playButton = createButton(this, centerX, 370, 'Jouer', () => this.startGame());
    createButton(this, centerX, 440, "Tableau d'honneur", () => this.scene.start(SCENES.leaderboard));
    createButton(this, centerX, 510, 'Quitter', () => this.scene.start(SCENES.goodbye));
    this.soundButton = createButton(this, centerX, 600, '', () => {
      sound.toggleMute();
      this.refresh();
    });

    listenToKeys(this, (event) => this.onKeyDown(event));
    this.time.addEvent({
      delay: CURSOR_BLINK_MS,
      loop: true,
      callback: () => {
        this.cursorVisible = !this.cursorVisible;
        this.refresh();
      },
    });

    this.refresh();
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === 'Enter') {
      this.startGame();
      return;
    }

    this.showError = false;
    if (event.key === 'Backspace') {
      event.preventDefault();
      this.pseudo = removeLastChar(this.pseudo);
    } else {
      if (event.key === ' ') event.preventDefault();
      this.pseudo = appendChar(this.pseudo, event.key);
    }
    this.refresh();
  }

  private startGame(): void {
    if (!isValidPseudo(this.pseudo)) {
      this.showError = true;
      this.refresh();
      return;
    }
    this.registry.set('pseudo', normalizePseudo(this.pseudo));
    this.scene.start(SCENES.game);
  }

  private refresh(): void {
    const valid = isValidPseudo(this.pseudo);
    // Le curseur occupe toujours une place (un espace quand il est caché) pour que le texte ne bouge pas.
    const cursor = this.cursorVisible && this.pseudo.length < PSEUDO_MAX_LENGTH ? '_' : ' ';
    this.pseudoText.setText(this.pseudo + cursor);
    this.playButton.setAlpha(valid ? 1 : 0.4);
    this.soundButton.setText(sound.isMuted ? 'Son : coupé' : 'Son : activé');

    if (this.showError) {
      this.hintText.setText(`Entrez un pseudo de 1 à ${PSEUDO_MAX_LENGTH} caractères`);
    } else if (valid) {
      this.hintText.setText('Appuyez sur Entrée pour jouer');
    } else {
      this.hintText.setText(`Lettres, chiffres, espace, - et _ (${PSEUDO_MAX_LENGTH} maximum)`);
    }
  }
}
