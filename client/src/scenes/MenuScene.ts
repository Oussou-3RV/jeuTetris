import Phaser from 'phaser';
import { drawBlock } from '../ui/blocks';
import { createButton, type Button } from '../ui/button';
import { PALETTE, shade } from '../ui/colors';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { prefersReducedMotion } from '../ui/motion';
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
import { TITLE_HEIGHT_IN_CELLS, titleCells, titleWidthInCells } from '../ui/titleBlocks';

const CURSOR_BLINK_MS = 500;

const TITLE = 'TETRIS';
const TITLE_CELL = 14;
const TITLE_Y = 80;
// Le blanc des lettres s'assombrit un peu à chaque lettre, de gauche à droite.
const LETTER_FADE = 0.08;
const INTRO_KEY = 'introPlayed';
const LETTER_DELAY_MS = 140;
const DROP_MS = 700;

const FIELD_WIDTH = 320;
const FIELD_HEIGHT = 56;
const FIELD_Y = 250;
const FIELD_PADDING = 18;

export class MenuScene extends Phaser.Scene {
  private pseudo = '';
  private showError = false;
  private cursorVisible = true;
  private pseudoText!: Phaser.GameObjects.Text;
  private placeholder!: Phaser.GameObjects.Text;
  private caret!: Phaser.GameObjects.Rectangle;
  private hintText!: Phaser.GameObjects.Text;
  private playButton!: Button;
  private onlineButton!: Button;
  private soundButton!: Button;

  constructor() {
    super(SCENES.menu);
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;
    this.pseudo = (this.registry.get('pseudo') as string | undefined) ?? '';
    this.showError = false;
    this.cursorVisible = true;

    this.createTitle();
    this.createPseudoField(centerX);
    this.hintText = this.add.text(centerX, 298, '', textStyle(15, PALETTE.mutedText)).setOrigin(0.5);

    this.playButton = createButton(this, centerX, 372, 'Jouer', () => this.startGame(), {
      variant: 'primary',
    });
    this.onlineButton = createButton(this, centerX, 436, 'Deux joueurs en ligne', () => this.startOnline());
    createButton(this, centerX, 500, "Tableau d'honneur", () => this.scene.start(SCENES.leaderboard));
    createButton(this, centerX, 564, 'Quitter', () => this.scene.start(SCENES.goodbye));
    this.soundButton = createButton(this, centerX, 636, '', () => {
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

  // Le titre est fait de blocs. À la première visite, chaque lettre tombe en rebondissant, une à une.
  private createTitle(): void {
    const cells = titleCells(TITLE);
    const width = titleWidthInCells(TITLE) * TITLE_CELL;
    const left = (GAME_WIDTH - width) / 2;
    const animate = this.registry.get(INTRO_KEY) !== true && !prefersReducedMotion();
    this.registry.set(INTRO_KEY, true);

    [...TITLE].forEach((_char, letter) => {
      const color = shade(PALETTE.text, -LETTER_FADE * letter);
      const graphics = this.add.graphics();
      cells
        .filter((cell) => cell.letter === letter)
        .forEach((cell) => {
          drawBlock(graphics, left + cell.col * TITLE_CELL, cell.row * TITLE_CELL, TITLE_CELL, color);
        });

      if (!animate) {
        graphics.y = TITLE_Y;
        return;
      }

      graphics.y = -TITLE_CELL * TITLE_HEIGHT_IN_CELLS;
      this.tweens.add({
        targets: graphics,
        y: TITLE_Y,
        duration: DROP_MS,
        delay: letter * LETTER_DELAY_MS,
        ease: 'Bounce.easeOut',
      });
    });
  }

  private createPseudoField(centerX: number): void {
    const left = centerX - FIELD_WIDTH / 2;
    const textX = left + FIELD_PADDING;

    this.add
      .rectangle(centerX, FIELD_Y, FIELD_WIDTH, FIELD_HEIGHT, PALETTE.panel)
      .setStrokeStyle(2, PALETTE.text);
    // Le texte d'exemple est décalé pour ne pas passer sous le curseur, qui clignote au début du champ.
    this.placeholder = this.add
      .text(textX + 8, FIELD_Y, 'Votre pseudo', textStyle(26, PALETTE.mutedText, 400))
      .setOrigin(0, 0.5);
    this.pseudoText = this.add.text(textX, FIELD_Y, '', textStyle(26, PALETTE.text, 600)).setOrigin(0, 0.5);
    this.caret = this.add.rectangle(textX, FIELD_Y, 2, 30, PALETTE.text).setOrigin(0, 0.5);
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
    this.goTo(SCENES.game);
  }

  private startOnline(): void {
    this.goTo(SCENES.lobby);
  }

  // Les deux modes de jeu demandent un pseudo valide.
  private goTo(scene: string): void {
    if (!isValidPseudo(this.pseudo)) {
      this.showError = true;
      this.refresh();
      return;
    }
    this.registry.set('pseudo', normalizePseudo(this.pseudo));
    this.scene.start(scene);
  }

  private refresh(): void {
    const valid = isValidPseudo(this.pseudo);
    this.pseudoText.setText(this.pseudo);
    this.placeholder.setVisible(this.pseudo === '');
    this.caret.setX(this.pseudoText.x + this.pseudoText.width + 2);
    this.caret.setVisible(this.cursorVisible && this.pseudo.length < PSEUDO_MAX_LENGTH);

    this.playButton.setDimmed(!valid);
    this.onlineButton.setDimmed(!valid);
    this.soundButton.setLabel(sound.isMuted ? 'Son coupé' : 'Son activé');

    if (this.showError) {
      this.hintText.setText(`Entrez un pseudo de 1 à ${PSEUDO_MAX_LENGTH} caractères`);
      this.hintText.setColor('#f2f2f2');
    } else if (valid) {
      this.hintText.setText('Appuyez sur Entrée pour jouer');
      this.hintText.setColor('#8a8a8a');
    } else {
      this.hintText.setText(`Lettres, chiffres, espace, - et _ (${PSEUDO_MAX_LENGTH} maximum)`);
      this.hintText.setColor('#8a8a8a');
    }
  }
}
