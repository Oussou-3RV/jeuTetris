import Phaser from 'phaser';
import { PALETTE, shade } from './colors';
import type { IconPainter } from './icons';

export const ICON_BUTTON_SIZE = 44;
const ICON_SIZE = 18;
const BORDER = 2;
const PRESSED_FILL = shade(PALETTE.text, -0.28);

type PointerState = 'idle' | 'hover' | 'down';

// Bouton carré qui ne contient qu'une icône (pause, son...). L'icône peut changer avec setIcon.
export class IconButton extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly icon: Phaser.GameObjects.Graphics;
  private paint: IconPainter;
  private pointerState: PointerState = 'idle';

  constructor(scene: Phaser.Scene, x: number, y: number, paint: IconPainter, onClick: () => void) {
    super(scene, x, y);
    this.paint = paint;

    this.background = scene.add.rectangle(0, 0, ICON_BUTTON_SIZE, ICON_BUTTON_SIZE);
    this.icon = scene.add.graphics();
    this.add([this.background, this.icon]);

    this.background.setInteractive({ useHandCursor: true });
    this.background.on('pointerover', () => this.setPointerState('hover'));
    this.background.on('pointerout', () => this.setPointerState('idle'));
    this.background.on('pointerdown', () => this.setPointerState('down'));
    this.background.on('pointerup', () => {
      const wasPressed = this.pointerState === 'down';
      this.setPointerState('hover');
      if (wasPressed) onClick();
    });

    this.redraw();
    scene.add.existing(this);
  }

  setIcon(paint: IconPainter): this {
    this.paint = paint;
    this.redraw();
    return this;
  }

  private setPointerState(next: PointerState): void {
    this.pointerState = next;
    this.redraw();
  }

  private redraw(): void {
    const filled = this.pointerState !== 'idle';
    const fill = this.pointerState === 'down' ? PRESSED_FILL : filled ? PALETTE.text : PALETTE.background;
    const stroke = filled ? fill : PALETTE.border;
    const iconColor = filled ? PALETTE.background : PALETTE.text;

    this.background.setFillStyle(fill, 1);
    this.background.setStrokeStyle(BORDER, stroke);
    this.icon.clear();
    this.paint(this.icon, ICON_SIZE, iconColor);
  }
}
